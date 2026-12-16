"use strict";
import fs from 'node:fs/promises';
import path from 'node:path';
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DEFAULT_LEDGER_FILE = IS_SERVERLESS
    ? path.join('/tmp', 'moko-studio', 'inquiry-delivery-ledger.json')
    : path.resolve(process.cwd(), 'storage', 'inquiry-delivery-ledger.json');
const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const DEDUP_WINDOW_MS = 10 * 60 * 1000;
function normalizeLoadedEntry(raw) {
    if (!raw || typeof raw !== 'object')
        return null;
    const candidate = raw;
    if (typeof candidate.inquiryId !== 'string' || typeof candidate.submittedAt !== 'string') {
        return null;
    }
    const destinations = candidate.destinations;
    const emailState = destinations?.email ?? destinations?.gmail;
    if (!emailState || typeof emailState !== 'object') {
        return null;
    }
    const sheetsState = destinations?.sheets && typeof destinations.sheets === 'object'
        ? destinations.sheets
        : { status: 'pending', attempts: 0 };
    const status = candidate.status === 'completed' &&
        sheetsState.status === 'succeeded' &&
        emailState.status === 'succeeded'
        ? 'completed'
        : sheetsState.status === 'succeeded' || emailState.status === 'succeeded'
            ? 'partial'
            : 'pending';
    return {
        inquiryId: candidate.inquiryId,
        contentFingerprint: typeof candidate.contentFingerprint === 'string' ? candidate.contentFingerprint : '',
        submittedAt: candidate.submittedAt,
        updatedAt: typeof candidate.updatedAt === 'string' ? candidate.updatedAt : candidate.submittedAt,
        status,
        validation: candidate.validation,
        destinations: {
            sheets: sheetsState,
            email: emailState,
        },
    };
}
export class InquiryDeliveryLedger {
    constructor(filePath = DEFAULT_LEDGER_FILE) {
        this.entries = null;
        this.writeQueue = Promise.resolve();
        this.filePath = path.resolve(filePath);
    }
    async ensureLoaded() {
        if (this.entries)
            return this.entries;
        const map = new Map();
        try {
            const raw = await fs.readFile(this.filePath, 'utf8');
            const parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.entries)) {
                const cutoff = Date.now() - RETENTION_MS;
                for (const rawEntry of parsed.entries) {
                    const normalized = normalizeLoadedEntry(rawEntry);
                    if (normalized && Date.parse(normalized.submittedAt) >= cutoff) {
                        map.set(normalized.inquiryId, normalized);
                    }
                }
            }
        }
        catch (err) {
            const code = err && typeof err === 'object' && 'code' in err ? err.code : '';
            if (code !== 'ENOENT') {
                console.warn('[inquiry-ledger] Starting fresh ledger after read issue:', String(code));
            }
        }
        this.entries = map;
        return map;
    }
    async persist(map) {
        const dir = path.dirname(this.filePath);
        const tempFile = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
        const cutoff = Date.now() - RETENTION_MS;
        const activeEntries = [];
        for (const [id, entry] of map.entries()) {
            if (Date.parse(entry.submittedAt) >= cutoff) {
                activeEntries.push(entry);
            }
            else {
                map.delete(id);
            }
        }
        const payload = {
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
    async getById(inquiryId) {
        const map = await this.ensureLoaded();
        const existing = map.get(inquiryId);
        return existing ? structuredClone(existing) : null;
    }
    async findRecentByFingerprint(contentFingerprint, windowMs = DEDUP_WINDOW_MS) {
        const map = await this.ensureLoaded();
        const now = Date.now();
        let newest = null;
        let newestTs = -1;
        for (const entry of map.values()) {
            if (entry.contentFingerprint !== contentFingerprint)
                continue;
            const ts = Date.parse(entry.submittedAt);
            if (!Number.isFinite(ts) || now - ts > windowMs)
                continue;
            if (ts > newestTs) {
                newest = entry;
                newestTs = ts;
            }
        }
        return newest ? structuredClone(newest) : null;
    }
    async save(entry) {
        const map = await this.ensureLoaded();
        map.set(entry.inquiryId, structuredClone(entry));
        await this.persist(map);
    }
}
export const defaultInquiryLedger = new InquiryDeliveryLedger();
