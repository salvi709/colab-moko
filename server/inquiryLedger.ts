import fs from 'node:fs/promises';
import path from 'node:path';
import type { EmailErrorCode } from './emailService.ts';
import type { GoogleSheetsErrorCode } from './googleSheetsService.ts';

export type DestinationDeliveryStatus = 'pending' | 'succeeded' | 'failed';
export type OverallDeliveryStatus = 'pending' | 'partial' | 'completed';

export interface DestinationState {
  status: DestinationDeliveryStatus;
  attempts: number;
  lastAttemptAt?: string;
  completedAt?: string;
  provider?: string;
  externalRef?: string;
  errorCode?: EmailErrorCode | GoogleSheetsErrorCode;
  errorMessage?: string;
  retryable?: boolean;
}

export interface InquiryLedgerEntry {
  inquiryId: string;
  contentFingerprint: string;
  submittedAt: string;
  updatedAt: string;
  status: OverallDeliveryStatus;
  validation: {
    status: 'ACCEPT';
    category: string;
    confidence: number;
  };
  destinations: {
    sheets: DestinationState;
    email: DestinationState;
  };
}

interface SerializedLedger {
  version: 1 | 2;
  entries: InquiryLedgerEntry[];
}

const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DEFAULT_LEDGER_FILE = IS_SERVERLESS
  ? path.join('/tmp', 'moko-studio', 'inquiry-delivery-ledger.json')
  : path.resolve(process.cwd(), 'storage', 'inquiry-delivery-ledger.json');
const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const DEDUP_WINDOW_MS = 10 * 60 * 1000;

function normalizeLoadedEntry(raw: unknown): InquiryLedgerEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  if (typeof candidate.inquiryId !== 'string' || typeof candidate.submittedAt !== 'string') {
    return null;
  }

  const destinations = candidate.destinations as
    | { sheets?: DestinationState; email?: DestinationState; gmail?: DestinationState }
    | undefined;
  const emailState = destinations?.email ?? destinations?.gmail;
  if (!emailState || typeof emailState !== 'object') {
    return null;
  }

  const sheetsState: DestinationState =
    destinations?.sheets && typeof destinations.sheets === 'object'
      ? destinations.sheets
      : { status: 'pending', attempts: 0 };

  const status: OverallDeliveryStatus =
    candidate.status === 'completed' &&
    sheetsState.status === 'succeeded' &&
    emailState.status === 'succeeded'
      ? 'completed'
      : sheetsState.status === 'succeeded' || emailState.status === 'succeeded'
        ? 'partial'
        : 'pending';

  return {
    inquiryId: candidate.inquiryId,
    contentFingerprint:
      typeof candidate.contentFingerprint === 'string' ? candidate.contentFingerprint : '',
    submittedAt: candidate.submittedAt,
    updatedAt: typeof candidate.updatedAt === 'string' ? candidate.updatedAt : candidate.submittedAt,
    status,
    validation: candidate.validation as InquiryLedgerEntry['validation'],
    destinations: {
      sheets: sheetsState,
      email: emailState,
    },
  };
}

export class InquiryDeliveryLedger {
  private readonly filePath: string;
  private entries: Map<string, InquiryLedgerEntry> | null = null;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(filePath = DEFAULT_LEDGER_FILE) {
    this.filePath = path.resolve(filePath);
  }

  private async ensureLoaded(): Promise<Map<string, InquiryLedgerEntry>> {
    if (this.entries) return this.entries;

    const map = new Map<string, InquiryLedgerEntry>();
    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<SerializedLedger> | null;
      if (parsed && Array.isArray(parsed.entries)) {
        const cutoff = Date.now() - RETENTION_MS;
        for (const rawEntry of parsed.entries) {
          const normalized = normalizeLoadedEntry(rawEntry);
          if (normalized && Date.parse(normalized.submittedAt) >= cutoff) {
            map.set(normalized.inquiryId, normalized);
          }
        }
      }
    } catch (err) {
      const code = err && typeof err === 'object' && 'code' in err ? err.code : '';
      if (code !== 'ENOENT') {
        console.warn('[inquiry-ledger] Starting fresh ledger after read issue:', String(code));
      }
    }

    this.entries = map;
    return map;
  }

  private async persist(map: Map<string, InquiryLedgerEntry>): Promise<void> {
    const dir = path.dirname(this.filePath);
    const tempFile = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    const cutoff = Date.now() - RETENTION_MS;
    const activeEntries: InquiryLedgerEntry[] = [];

    for (const [id, entry] of map.entries()) {
      if (Date.parse(entry.submittedAt) >= cutoff) {
        activeEntries.push(entry);
      } else {
        map.delete(id);
      }
    }

    const payload: SerializedLedger = {
      version: 2,
      entries: activeEntries,
    };

    const nextWrite = this.writeQueue.then(async () => {
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(tempFile, JSON.stringify(payload, null, 2), 'utf8');
      await fs.rename(tempFile, this.filePath);
    });

    this.writeQueue = nextWrite.catch(() => {
      // Keep queue unblocked for subsequent writes
    });

    await nextWrite;
  }

  async getById(inquiryId: string): Promise<InquiryLedgerEntry | null> {
    const map = await this.ensureLoaded();
    const existing = map.get(inquiryId);
    return existing ? structuredClone(existing) : null;
  }

  async findRecentByFingerprint(
    contentFingerprint: string,
    windowMs = DEDUP_WINDOW_MS
  ): Promise<InquiryLedgerEntry | null> {
    const map = await this.ensureLoaded();
    const now = Date.now();
    let newest: InquiryLedgerEntry | null = null;
    let newestTs = -1;

    for (const entry of map.values()) {
      if (entry.contentFingerprint !== contentFingerprint) continue;
      const ts = Date.parse(entry.submittedAt);
      if (!Number.isFinite(ts) || now - ts > windowMs) continue;
      if (ts > newestTs) {
        newest = entry;
        newestTs = ts;
      }
    }

    return newest ? structuredClone(newest) : null;
  }

  async save(entry: InquiryLedgerEntry): Promise<void> {
    const map = await this.ensureLoaded();
    map.set(entry.inquiryId, structuredClone(entry));
    await this.persist(map);
  }
}

export const defaultInquiryLedger = new InquiryDeliveryLedger();
