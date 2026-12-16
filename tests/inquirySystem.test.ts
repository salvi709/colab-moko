import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import {
  clearGeminiInquiryCooldown,
  enhanceInquiryWithGemini,
  InquiryValidatorServiceError,
  validateInquiryFormFields,
} from '../server/inquiryValidator.ts';
import {
  buildAppsScriptRowPayload,
  GoogleSheetsDeliveryError,
  isValidAppsScriptExecUrl,
  probeGoogleSheetsHealth,
  sendInquiryToGoogleSheets,
} from '../server/googleSheetsService.ts';
import {
  buildInquiryEmailBodies,
  EmailDeliveryError,
  sendInquiryEmail,
} from '../server/emailService.ts';
import { InquiryDeliveryLedger } from '../server/inquiryLedger.ts';
import { orchestrateInquirySubmission } from '../server/inquiryOrchestrator.ts';

async function createTempLedger(): Promise<{ ledger: InquiryDeliveryLedger; cleanup: () => Promise<void> }> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'moko-test-'));
  const ledger = new InquiryDeliveryLedger(path.join(dir, 'ledger.json'));
  return {
    ledger,
    cleanup: () => fs.rm(dir, { recursive: true, force: true }),
  };
}

const VALID_SUBMISSION = {
  inquiryId: 'moko_test_id_001',
  fullName: 'Aarav Mehta',
  email: 'aarav@example.com',
  phone: '+91 98765 43210',
  inquiryType: 'Website Development, UI/UX Design',
  selectedServices: ['Website Development', 'UI/UX Design'],
  budget: '₹1,50,000',
  timeline: '6 weeks',
  message: 'We want to redesign our studio website and product onboarding flow.',
};

const ACCEPT_VALIDATION = {
  status: 'ACCEPT' as const,
  category: 'Website Development, UI/UX Design',
  confidence: 0.96,
  reason: 'Passed safety validation.',
  suggested_message: 'Inquiry details accepted.',
};

// ---------------------------------------------------------------------------
// 1. AI Enhancement Tests
// ---------------------------------------------------------------------------

test('AI enhancement refines short description for selected services', async () => {
  clearGeminiInquiryCooldown();
  const res = await enhanceInquiryWithGemini(
    {
      selectedServices: ['Website Development', 'Branding & Graphic Design'],
      message: 'gym website and logo',
    },
    {
      generateEnhancementJson: async (prompt) => {
        assert.match(prompt, /Website Development, Branding & Graphic Design/);
        return JSON.stringify({
          outcome: 'ENHANCED',
          enhanced_description:
            "I'm looking for website development and brand identity design for my gym to showcase our programs and membership plans clearly.",
          clarification_message: '',
          category: 'Website Development, Branding & Graphic Design',
          reason: 'Refined short gym website and logo request.',
        });
      },
    }
  );

  assert.equal(res.outcome, 'ENHANCED');
  assert.match(res.enhancedDescription, /website development/i);
});

test('AI enhancement generates useful starting brief for vague input and empty input with service', async () => {
  clearGeminiInquiryCooldown();

  const vagueRes = await enhanceInquiryWithGemini(
    { selectedServices: ['UI/UX Design'], message: 'need help with my app' },
    {
      generateEnhancementJson: async () =>
        JSON.stringify({
          outcome: 'ENHANCED',
          enhanced_description:
            "I'm looking for UI/UX design support for my app to create an intuitive, user-friendly interface.",
          clarification_message: '',
          category: 'UI/UX Design',
          reason: 'Generated helpful brief from vague input.',
        }),
    }
  );
  assert.equal(vagueRes.outcome, 'ENHANCED');
  assert.ok(vagueRes.enhancedDescription.length > 20);

  const emptyRes = await enhanceInquiryWithGemini(
    { selectedServices: ['Video Editing & Motion Graphics'], message: '' },
    {
      generateEnhancementJson: async (prompt) => {
        assert.match(prompt, /Description: \(empty\)/);
        return JSON.stringify({
          outcome: 'ENHANCED',
          enhanced_description:
            "I'm interested in video editing and motion graphics to create engaging visual content for an upcoming project. I'd love to discuss scope, pacing, and deliverables with your team.",
          clarification_message: '',
          category: 'Video Editing & Motion Graphics',
          reason: 'Generated starter brief from selected service.',
        });
      },
    }
  );
  assert.equal(emptyRes.outcome, 'ENHANCED');
  assert.ok(emptyRes.enhancedDescription.length > 20);
});

test('AI enhancement maps provider quota exhaustion (429) and timeout (504) cleanly without crashing', async () => {
  clearGeminiInquiryCooldown();

  await assert.rejects(
    () =>
      enhanceInquiryWithGemini(
        { selectedServices: ['Website Development'], message: 'cafe site' },
        {
          generateEnhancementJson: async () => {
            const err = new Error('429 Rate limit exceeded');
            (err as Error & { status: number }).status = 429;
            throw err;
          },
        }
      ),
    (err: unknown) => {
      assert.ok(err instanceof InquiryValidatorServiceError);
      assert.equal(err.statusCode, 429);
      assert.equal(err.quotaExhausted, true);
      return true;
    }
  );

  clearGeminiInquiryCooldown();

  await assert.rejects(
    () =>
      enhanceInquiryWithGemini(
        { selectedServices: ['Website Development'], message: 'cafe site' },
        {
          generateEnhancementJson: async () => {
            const err = new Error('Request timed out');
            (err as Error & { status: number }).status = 504;
            throw err;
          },
        }
      ),
    (err: unknown) => {
      assert.ok(err instanceof InquiryValidatorServiceError);
      assert.equal(err.statusCode, 504);
      assert.equal(err.retryable, true);
      return true;
    }
  );
});

// ---------------------------------------------------------------------------
// 2. Validation & Google Sheets Tests
// ---------------------------------------------------------------------------

test('validateInquiryFormFields supports multi-service selection and rejects invalid inputs', () => {
  const valid = validateInquiryFormFields({
    fullName: 'Riya Sharma',
    email: 'riya@studio.in',
    phone: '+91 98765 43210',
    selectedServices: ['Website Development', 'Creative Direction'],
    message: 'Need a site and creative direction for our launch.',
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.deepEqual(valid.data.selectedServices, ['Website Development', 'Creative Direction']);
    assert.equal(valid.data.inquiryType, 'Website Development, Creative Direction');
  }

  const invalidEmail = validateInquiryFormFields({
    fullName: 'Riya Sharma',
    email: 'not-an-email',
    selectedServices: ['Website Development'],
    message: 'Need a website.',
  });
  assert.equal(invalidEmail.ok, false);

  const missingServices = validateInquiryFormFields({
    fullName: 'Riya Sharma',
    email: 'riya@studio.in',
    selectedServices: [],
    message: 'Need a website.',
  });
  assert.equal(missingServices.ok, false);
});

test('Google Sheets service validates Apps Script /exec URL and maps all 11 fields', async () => {
  assert.equal(
    isValidAppsScriptExecUrl('https://script.google.com/macros/s/AKfycb123/exec'),
    true
  );
  assert.equal(isValidAppsScriptExecUrl('http://script.google.com/macros/s/abc/exec'), false);
  assert.equal(isValidAppsScriptExecUrl('https://evil.example.com/exec'), false);
  assert.equal(isValidAppsScriptExecUrl('https://script.google.com/macros/s/abc/dev'), false);

  const record = {
    inquiryId: 'moko_sheet_1234',
    submittedAt: '2026-12-16T15:00:00.000Z',
    fullName: VALID_SUBMISSION.fullName,
    email: VALID_SUBMISSION.email,
    phone: VALID_SUBMISSION.phone,
    inquiryType: VALID_SUBMISSION.inquiryType,
    budget: VALID_SUBMISSION.budget,
    timeline: VALID_SUBMISSION.timeline,
    message: VALID_SUBMISSION.message,
    inquiryStatus: 'New — Verified',
    aiStatus: 'ACCEPT' as const,
    aiCategory: VALID_SUBMISSION.inquiryType,
    aiConfidence: 0.95,
  };

  const payload = buildAppsScriptRowPayload(record, 'secret-token');
  assert.equal(payload.submissionId, 'moko_sheet_1234');
  assert.equal(payload.submittedAt, '2026-12-16T15:00:00.000Z');
  assert.equal(payload.fullName, VALID_SUBMISSION.fullName);
  assert.equal(payload.email, VALID_SUBMISSION.email);
  assert.equal(payload.phone, VALID_SUBMISSION.phone);
  assert.equal(payload.services, 'Website Development, UI/UX Design');
  assert.equal(payload.selectedServices, 'Website Development, UI/UX Design');
  assert.equal(payload.projectDescription, VALID_SUBMISSION.message);
  assert.equal(payload.budget, VALID_SUBMISSION.budget);
  assert.equal(payload.additionalDetails, '6 weeks');
  assert.equal(payload.submissionStatus, 'New — Verified');
  assert.equal(payload.secret, 'secret-token');

  const sheetRes = await sendInquiryToGoogleSheets(record, {
    configOverride: {
      configured: true,
      provider: 'google-apps-script',
      scriptUrl: 'https://script.google.com/macros/s/AKfycb_test/exec',
      secret: 'secret-token',
    },
    fetchFn: async (_url, init) => {
      const parsed = JSON.parse(String(init?.body)) as Record<string, unknown>;
      assert.equal(parsed.submissionId, 'moko_sheet_1234');
      assert.equal(parsed.services, 'Website Development, UI/UX Design');
      assert.equal(parsed.secret, 'secret-token');
      return new Response(
        JSON.stringify({
          ok: true,
          deduplicated: false,
          inquiryId: 'moko_sheet_1234',
          submissionId: 'moko_sheet_1234',
          rowNumber: 2,
          status: 'CREATED',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    },
  });

  assert.equal(sheetRes.provider, 'google-apps-script');
  assert.equal(sheetRes.rowNumber, 2);
  assert.equal(sheetRes.deduplicated, false);

  // HTTP 200 with HTML login redirect must fail with AUTH_FAILED
  await assert.rejects(
    () =>
      sendInquiryToGoogleSheets(record, {
        configOverride: {
          configured: true,
          provider: 'google-apps-script',
          scriptUrl: 'https://script.google.com/macros/s/AKfycb_test/exec',
        },
        fetchFn: async () =>
          new Response('<!DOCTYPE html><html>Sign in</html>', {
            status: 200,
            headers: { 'Content-Type': 'text/html' },
          }),
      }),
    (err: unknown) => {
      assert.ok(err instanceof GoogleSheetsDeliveryError);
      assert.equal(err.code, 'AUTH_FAILED');
      return true;
    }
  );

  // HTTP 200 with { ok: false } MUST NEVER be treated as saved
  await assert.rejects(
    () =>
      sendInquiryToGoogleSheets(record, {
        configOverride: {
          configured: true,
          provider: 'google-apps-script',
          scriptUrl: 'https://script.google.com/macros/s/AKfycb_test/exec',
        },
        fetchFn: async () =>
          new Response(
            JSON.stringify({
              ok: false,
              code: 'LOCK_TIMEOUT',
              error: 'Spreadsheet is busy processing another inquiry.',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          ),
      }),
    (err: unknown) => {
      assert.ok(err instanceof GoogleSheetsDeliveryError);
      assert.equal(err.code, 'UPSTREAM_ERROR');
      assert.equal(err.retryable, true);
      return true;
    }
  );

  // HTTP 200 without ok === true MUST NEVER be treated as saved
  await assert.rejects(
    () =>
      sendInquiryToGoogleSheets(record, {
        configOverride: {
          configured: true,
          provider: 'google-apps-script',
          scriptUrl: 'https://script.google.com/macros/s/AKfycb_test/exec',
        },
        fetchFn: async () =>
          new Response(JSON.stringify({ status: 'CREATED', rowNumber: 2 }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
      }),
    (err: unknown) => {
      assert.ok(err instanceof GoogleSheetsDeliveryError);
      return true;
    }
  );

  // UNAUTHORIZED from Apps Script identifies secret mismatch cleanly
  await assert.rejects(
    () =>
      sendInquiryToGoogleSheets(record, {
        configOverride: {
          configured: true,
          provider: 'google-apps-script',
          scriptUrl: 'https://script.google.com/macros/s/AKfycb_test/exec',
          secret: 'wrong_secret',
        },
        fetchFn: async () =>
          new Response(JSON.stringify({ ok: false, code: 'UNAUTHORIZED', error: 'Unauthorized' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
      }),
    (err: unknown) => {
      assert.ok(err instanceof GoogleSheetsDeliveryError);
      assert.equal(err.code, 'AUTH_FAILED');
      assert.match(err.message, /GOOGLE_APPS_SCRIPT_SECRET does not match MOKO_WEBHOOK_SECRET/);
      return true;
    }
  );

  const probeReady = await probeGoogleSheetsHealth({
    configOverride: {
      configured: true,
      provider: 'google-apps-script',
      scriptUrl: 'https://script.google.com/macros/s/AKfycb_test/exec',
      secret: 'secret-token',
    },
    fetchFn: async (_url, init) => {
      if ((init?.method ?? 'GET') === 'POST') {
        return new Response(
          JSON.stringify({
            ok: false,
            code: 'INVALID_SUBMISSION_ID',
            error: 'submissionId must be 8-80 alphanumeric, underscore, or hyphen characters.',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({
          ok: true,
          status: 'ready',
          checks: { spreadsheetIdConfigured: true, webhookSecretConfigured: true },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    },
  });
  assert.equal(probeReady.ok, true);
  assert.equal(probeReady.status, 'ready');
  assert.equal(probeReady.postAuthProbe?.secretMatched, true);
});

test('Google Apps Script Code.gs validates submissionId, doGet health, security, and full backend payload', async () => {
  const vm = await import('node:vm');
  const codePath = path.resolve(process.cwd(), 'google-apps-script/Code.gs');
  const scriptSource = await fs.readFile(codePath, 'utf8');

  const scriptProps: Record<string, string> = {};
  const sheetsMap = new Map<
    string,
    {
      name: string;
      rows: string[][];
      frozenRows: number;
      getName: () => string;
      getLastRow: () => number;
      setFrozenRows: (n: number) => void;
      getRange: (row: number, col: number, numRows: number, numCols: number) => {
        getValues: () => string[][];
        setValues: (vals: string[][]) => void;
        setNumberFormat: (fmt: string) => void;
        setFontWeight: (w: string) => void;
        setBackground: (c: string) => void;
        setFontColor: (c: string) => void;
      };
    }
  >();

  function makeSheet(name: string) {
    const rows: string[][] = [];
    return {
      name,
      rows,
      frozenRows: 0,
      getName: () => name,
      getLastRow: () => rows.length,
      setFrozenRows: function (n: number) {
        this.frozenRows = n;
      },
      getRange: (row: number, col: number, numRows: number, numCols: number) => ({
        getValues: () => {
          const out: string[][] = [];
          for (let r = 0; r < numRows; r++) {
            const srcRow = rows[row - 1 + r] ?? [];
            out.push(srcRow.slice(col - 1, col - 1 + numCols));
          }
          return out;
        },
        setValues: (vals: string[][]) => {
          for (let r = 0; r < vals.length; r++) {
            const targetIdx = row - 1 + r;
            if (!rows[targetIdx]) rows[targetIdx] = [];
            for (let c = 0; c < vals[r].length; c++) {
              rows[targetIdx][col - 1 + c] = vals[r][c];
            }
          }
        },
        setNumberFormat: () => undefined,
        setFontWeight: () => undefined,
        setBackground: () => undefined,
        setFontColor: () => undefined,
      }),
    };
  }

  let lockHeld = false;
  const mockSpreadsheet = {
    getSheetByName: (name: string) => sheetsMap.get(name) ?? null,
    insertSheet: (name: string) => {
      const sheet = makeSheet(name);
      sheetsMap.set(name, sheet);
      return sheet;
    },
  };

  const sandbox: Record<string, unknown> = {
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (text: string) => ({
        _text: text,
        setMimeType: function () {
          return this;
        },
        getContent: function () {
          return this._text;
        },
      }),
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k: string) => (k in scriptProps ? scriptProps[k] : null),
      }),
    },
    SpreadsheetApp: {
      openById: (id: string) => {
        if (id !== 'sheet_id_secret_123') throw new Error('Not found');
        return mockSpreadsheet;
      },
    },
    LockService: {
      getScriptLock: () => ({
        waitLock: () => {
          assert.equal(lockHeld, false);
          lockHeld = true;
        },
        releaseLock: () => {
          lockHeld = false;
        },
      }),
    },
    Utilities: {
      formatDate: (d: Date) => d.toISOString().slice(0, 19).replace('T', ' '),
    },
  };

  vm.createContext(sandbox);
  vm.runInContext(scriptSource, sandbox);

  const callDoGet = () => {
    const out = (sandbox.doGet as () => { getContent: () => string })();
    return JSON.parse(out.getContent()) as Record<string, unknown>;
  };
  const callDoPost = (payload: unknown) => {
    const out = (sandbox.doPost as (e: unknown) => { getContent: () => string })({
      postData: { contents: JSON.stringify(payload) },
    });
    return JSON.parse(out.getContent()) as Record<string, unknown>;
  };

  // 1. Missing properties should report misconfigured without leaking anything
  const unconfiguredHealth = callDoGet();
  assert.equal(unconfiguredHealth.ok, false);
  assert.equal(unconfiguredHealth.code, 'MISSING_SPREADSHEET_ID');
  assert.equal(lockHeld, false);

  // 2. Configure SPREADSHEET_ID + MOKO_WEBHOOK_SECRET and verify doGet initializes Inquiries
  scriptProps.SPREADSHEET_ID = 'sheet_id_secret_123';
  scriptProps.MOKO_WEBHOOK_SECRET = 'super_secret_webhook_token';

  const readyHealth = callDoGet();
  assert.equal(readyHealth.ok, true);
  assert.equal(readyHealth.status, 'ready');
  assert.equal(readyHealth.worksheet, 'Inquiries');
  assert.deepEqual(readyHealth.checks, {
    spreadsheetIdConfigured: true,
    spreadsheetAccessible: true,
    worksheetReady: true,
    webhookSecretConfigured: true,
  });
  assert.equal(JSON.stringify(readyHealth).includes('sheet_id_secret_123'), false);
  assert.equal(JSON.stringify(readyHealth).includes('super_secret_webhook_token'), false);

  // 3. Reject unauthorized request
  const unauthorizedRes = callDoPost({ submissionId: 'moko_test_01', secret: 'wrong' });
  assert.equal(unauthorizedRes.ok, false);
  assert.equal(unauthorizedRes.code, 'UNAUTHORIZED');

  // 4. Reject missing submissionId (must NOT auto-generate a UUID)
  const missingIdRes = callDoPost({
    secret: 'super_secret_webhook_token',
    fullName: 'Aarav Mehta',
    email: 'aarav@example.com',
    services: 'Website Development',
    projectDescription: 'Need a website.',
  });
  assert.equal(missingIdRes.ok, false);
  assert.equal(missingIdRes.code, 'MISSING_SUBMISSION_ID');

  // 5. Accept exact payload from buildAppsScriptRowPayload (including formula-injection protection)
  const record = {
    inquiryId: 'moko_vm_test_001',
    submittedAt: '2026-12-16T15:00:00.000Z',
    fullName: '=cmd|"/C calc"!A0',
    email: 'aarav@example.com',
    phone: '+91 98765 43210',
    inquiryType: 'Website Development, UI/UX Design',
    budget: '₹1,50,000',
    timeline: '6 weeks',
    message: 'We need a clean studio website.',
    inquiryStatus: 'New — Verified',
    aiStatus: 'ACCEPT' as const,
    aiCategory: 'Website Development, UI/UX Design',
    aiConfidence: 0.96,
  };
  const backendPayload = buildAppsScriptRowPayload(record, 'super_secret_webhook_token');
  const createdRes = callDoPost(backendPayload);
  assert.equal(createdRes.ok, true);
  assert.equal(createdRes.deduplicated, false);
  assert.equal(createdRes.submissionId, 'moko_vm_test_001');
  assert.equal(createdRes.inquiryId, 'moko_vm_test_001');
  assert.equal(createdRes.rowNumber, 2);
  assert.equal(createdRes.status, 'CREATED');

  const storedSheet = sheetsMap.get('Inquiries');
  assert.ok(storedSheet);
  assert.equal(storedSheet.rows.length, 2);
  assert.equal(storedSheet.rows[1][0], 'moko_vm_test_001');
  assert.equal(storedSheet.rows[1][2], "'=cmd|\"/C calc\"!A0"); // Formula neutralized
  assert.equal(storedSheet.rows[1][5], 'Website Development, UI/UX Design');

  // 6. Retry with same submissionId deduplicates cleanly
  const retryRes = callDoPost(backendPayload);
  assert.equal(retryRes.ok, true);
  assert.equal(retryRes.deduplicated, true);
  assert.equal(retryRes.rowNumber, 2);
  assert.equal(retryRes.status, 'ALREADY_EXISTS');
  assert.equal(storedSheet.rows.length, 2);
});

// ---------------------------------------------------------------------------
// 3. Email & Combined Orchestration Tests (Idempotency & Partial Failure)
// ---------------------------------------------------------------------------

test('Email service formats all fields cleanly and delivers to mokostudio123@gmail.com', async () => {
  const record = {
    inquiryId: 'moko_email_1234',
    submittedAt: '2026-12-16T15:00:00.000Z',
    fullName: VALID_SUBMISSION.fullName,
    email: VALID_SUBMISSION.email,
    phone: VALID_SUBMISSION.phone,
    inquiryType: VALID_SUBMISSION.inquiryType,
    budget: VALID_SUBMISSION.budget,
    timeline: VALID_SUBMISSION.timeline,
    message: VALID_SUBMISSION.message,
    inquiryStatus: 'New — Verified',
    aiStatus: 'ACCEPT' as const,
    aiCategory: VALID_SUBMISSION.inquiryType,
    aiConfidence: 0.95,
  };

  const bodies = buildInquiryEmailBodies(record);
  assert.equal(bodies.subject, 'New Project Inquiry | Moko Studio');
  assert.match(bodies.text, /Aarav Mehta/);
  assert.match(bodies.text, /Website Development, UI\/UX Design/);
  assert.match(bodies.html, /New Project Inquiry/);

  const emailRes = await sendInquiryEmail(record, {
    configOverride: {
      configured: true,
      provider: 'resend',
      recipientEmail: 'mokostudio123@gmail.com',
      fromHeader: 'Moko Studio <onboarding@resend.dev>',
      apiKey: 're_test_key_value',
    },
    fetchFn: async (_url, init) => {
      const sent = JSON.parse(String(init?.body)) as { to: string[]; reply_to: string };
      assert.deepEqual(sent.to, ['mokostudio123@gmail.com']);
      assert.equal(sent.reply_to, 'aarav@example.com');
      return new Response(JSON.stringify({ id: 'msg_123' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });

  assert.equal(emailRes.provider, 'resend');
  assert.equal(emailRes.messageId, 'msg_123');
});

test('Combined orchestration saves to Sheets and sends Email in one click and deduplicates retries', async () => {
  const { ledger, cleanup } = await createTempLedger();
  try {
    let sheetsCalls = 0;
    let emailCalls = 0;

    const first = await orchestrateInquirySubmission(VALID_SUBMISSION, ACCEPT_VALIDATION, {
      ledger,
      retryDelayMs: 0,
      deliverSheets: async (rec) => {
        sheetsCalls += 1;
        return {
          provider: 'google-apps-script',
          rowNumber: 2,
          deduplicated: false,
          externalRef: `${rec.inquiryId}#row-2`,
        };
      },
      deliverEmail: async () => {
        emailCalls += 1;
        return { provider: 'resend', messageId: 'email_1' };
      },
    });

    assert.equal(first.ok, true);
    assert.equal(first.saved, true);
    assert.equal(first.delivered, true);
    assert.equal(first.partialSuccess, false);
    assert.equal(first.statusCode, 201);
    assert.deepEqual(first.delivery, { sheets: 'succeeded', email: 'succeeded' });
    assert.equal(sheetsCalls, 1);
    assert.equal(emailCalls, 1);

    // Duplicate retry must NOT create duplicate sheet row or resend email
    const duplicate = await orchestrateInquirySubmission(VALID_SUBMISSION, ACCEPT_VALIDATION, {
      ledger,
      retryDelayMs: 0,
      deliverSheets: async () => {
        sheetsCalls += 1;
        throw new Error('Should not be called again');
      },
      deliverEmail: async () => {
        emailCalls += 1;
        throw new Error('Should not be called again');
      },
    });

    assert.equal(duplicate.ok, true);
    assert.equal(duplicate.deduplicated, true);
    assert.equal(duplicate.statusCode, 200);
    assert.equal(sheetsCalls, 1);
    assert.equal(emailCalls, 1);
  } finally {
    await cleanup();
  }
});

test('Partial failure: Sheets succeeds + Email fails does NOT report success and retry skips Sheets', async () => {
  const { ledger, cleanup } = await createTempLedger();
  try {
    let sheetsCalls = 0;
    let emailCalls = 0;

    const partial = await orchestrateInquirySubmission(
      { ...VALID_SUBMISSION, inquiryId: 'moko_partial_01' },
      ACCEPT_VALIDATION,
      {
        ledger,
        retryDelayMs: 0,
        deliverSheets: async (rec) => {
          sheetsCalls += 1;
          return {
            provider: 'google-apps-script',
            rowNumber: 3,
            deduplicated: false,
            externalRef: `${rec.inquiryId}#row-3`,
          };
        },
        deliverEmail: async () => {
          emailCalls += 1;
          throw new EmailDeliveryError('TIMEOUT', 'Email timed out', {
            retryable: true,
            statusCode: 504,
          });
        },
      }
    );

    assert.equal(partial.ok, false);
    assert.equal(partial.saved, false);
    assert.equal(partial.delivered, false);
    assert.equal(partial.partialSuccess, true);
    assert.equal(partial.retryable, true);
    assert.deepEqual(partial.delivery, { sheets: 'succeeded', email: 'failed' });
    assert.equal(sheetsCalls, 1);
    assert.equal(emailCalls, 2); // 1 initial + 1 single retry

    // Retry completes email ONLY, leaving sheetsCalls === 1 (no duplicate row)
    const retried = await orchestrateInquirySubmission(
      { ...VALID_SUBMISSION, inquiryId: 'moko_partial_01' },
      ACCEPT_VALIDATION,
      {
        ledger,
        retryDelayMs: 0,
        deliverSheets: async () => {
          sheetsCalls += 1;
          throw new Error('Sheets already succeeded and must not be called again');
        },
        deliverEmail: async () => {
          emailCalls += 1;
          return { provider: 'resend', messageId: 'email_recovered' };
        },
      }
    );

    assert.equal(retried.ok, true);
    assert.equal(retried.saved, true);
    assert.equal(retried.delivered, true);
    assert.deepEqual(retried.delivery, { sheets: 'succeeded', email: 'succeeded' });
    assert.equal(sheetsCalls, 1);
    assert.equal(emailCalls, 3);
  } finally {
    await cleanup();
  }
});

test('Partial failure: Email succeeds + Sheets fails does NOT report success and retry skips Email', async () => {
  const { ledger, cleanup } = await createTempLedger();
  try {
    let sheetsCalls = 0;
    let emailCalls = 0;

    const partial = await orchestrateInquirySubmission(
      { ...VALID_SUBMISSION, inquiryId: 'moko_partial_02' },
      ACCEPT_VALIDATION,
      {
        ledger,
        retryDelayMs: 0,
        deliverSheets: async () => {
          sheetsCalls += 1;
          throw new GoogleSheetsDeliveryError('TIMEOUT', 'Apps Script timed out', {
            retryable: true,
            statusCode: 504,
          });
        },
        deliverEmail: async () => {
          emailCalls += 1;
          return { provider: 'resend', messageId: 'email_sent_once' };
        },
      }
    );

    assert.equal(partial.ok, false);
    assert.equal(partial.partialSuccess, true);
    assert.equal(partial.retryable, true);
    assert.deepEqual(partial.delivery, { sheets: 'failed', email: 'succeeded' });
    assert.equal(sheetsCalls, 2);
    assert.equal(emailCalls, 1);

    // Retry saves to Sheets ONLY, leaving emailCalls === 1 (no duplicate email)
    const retried = await orchestrateInquirySubmission(
      { ...VALID_SUBMISSION, inquiryId: 'moko_partial_02' },
      ACCEPT_VALIDATION,
      {
        ledger,
        retryDelayMs: 0,
        deliverSheets: async (rec) => {
          sheetsCalls += 1;
          return {
            provider: 'google-apps-script',
            rowNumber: 4,
            deduplicated: false,
            externalRef: `${rec.inquiryId}#row-4`,
          };
        },
        deliverEmail: async () => {
          emailCalls += 1;
          throw new Error('Email already succeeded and must not be resent');
        },
      }
    );

    assert.equal(retried.ok, true);
    assert.deepEqual(retried.delivery, { sheets: 'succeeded', email: 'succeeded' });
    assert.equal(sheetsCalls, 3);
    assert.equal(emailCalls, 1);
  } finally {
    await cleanup();
  }
});
