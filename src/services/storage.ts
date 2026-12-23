import {
  AppSettings,
  EvaluationForm,
  StudentIdentity,
  Submission,
} from '../types';
import {
  INITIAL_FORMS,
  INITIAL_SUBMISSIONS,
  calcTotalChars,
  makeStudentKey,
} from '../data/mockData';

const KEYS = {
  FORMS: 'self_eval_forms_v1',
  SUBMISSIONS: 'self_eval_submissions_v1',
  SETTINGS: 'self_eval_settings_v1',
  DRAFT_PREFIX: 'self_eval_draft_v1_',
  ADMIN_TOKEN: 'self_eval_admin_session_v1',
};

const ENV_SCRIPT_URL = (import.meta.env.VITE_APPS_SCRIPT_URL || '').trim();

const DEFAULT_SETTINGS: AppSettings = {
  mode: ENV_SCRIPT_URL ? 'sheets' : 'demo',
  appsScriptUrl: ENV_SCRIPT_URL,
  demoPassword: import.meta.env.VITE_ADMIN_PASSWORD || '1234',
};

export function getSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

export function getAdminSession(): string | null {
  return sessionStorage.getItem(KEYS.ADMIN_TOKEN);
}

export function setAdminSession(password: string | null): void {
  if (password) {
    sessionStorage.setItem(KEYS.ADMIN_TOKEN, password);
  } else {
    sessionStorage.removeItem(KEYS.ADMIN_TOKEN);
  }
}

function ensureDemoSeeded(): void {
  if (!localStorage.getItem(KEYS.FORMS)) {
    localStorage.setItem(KEYS.FORMS, JSON.stringify(INITIAL_FORMS));
  }
  if (!localStorage.getItem(KEYS.SUBMISSIONS)) {
    localStorage.setItem(KEYS.SUBMISSIONS, JSON.stringify(INITIAL_SUBMISSIONS));
  }
}

export function resetDemoData(): void {
  localStorage.setItem(KEYS.FORMS, JSON.stringify(INITIAL_FORMS));
  localStorage.setItem(KEYS.SUBMISSIONS, JSON.stringify(INITIAL_SUBMISSIONS));
}

function readLocalForms(): EvaluationForm[] {
  ensureDemoSeeded();
  try {
    return JSON.parse(localStorage.getItem(KEYS.FORMS) || '[]');
  } catch {
    return INITIAL_FORMS;
  }
}

function writeLocalForms(forms: EvaluationForm[]): void {
  localStorage.setItem(KEYS.FORMS, JSON.stringify(forms));
}

function readLocalSubmissions(): Submission[] {
  ensureDemoSeeded();
  try {
    return JSON.parse(localStorage.getItem(KEYS.SUBMISSIONS) || '[]');
  } catch {
    return INITIAL_SUBMISSIONS;
  }
}

function writeLocalSubmissions(submissions: Submission[]): void {
  localStorage.setItem(KEYS.SUBMISSIONS, JSON.stringify(submissions));
}

async function callAppsScript<T>(
  action: string,
  payload: Record<string, unknown> = {},
  adminPassword?: string
): Promise<T> {
  const settings = getSettings();
  if (!settings.appsScriptUrl) {
    throw new Error('Google Apps Script 웹 앱 URL이 설정되지 않았습니다.');
  }

  const res = await fetch(settings.appsScriptUrl, {
    method: 'POST',
    headers: {
      // text/plain avoids CORS preflight OPTIONS in Google Apps Script Web Apps
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action,
      adminPassword: adminPassword || getAdminSession() || undefined,
      payload,
    }),
  });

  if (!res.ok) {
    throw new Error(`서버 응답 오류 (HTTP ${res.status})`);
  }

  const data = await res.json();
  if (!data.ok) {
    throw new Error(data.error || '요청 처리 중 오류가 발생했습니다.');
  }
  return data.data as T;
}

// ===== Public Student & Admin API =====

export async function testAppsScriptConnection(
  url: string
): Promise<{ ok: boolean; message: string }> {
  const trimmed = url.trim();
  if (!trimmed) {
    return { ok: false, message: 'Apps Script 웹 앱 URL을 입력해 주세요.' };
  }
  try {
    const res = await fetch(trimmed, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'listForms', payload: {} }),
    });
    if (!res.ok) {
      return { ok: false, message: `HTTP 오류 (${res.status}) — 배포 권한을 '모든 사용자'로 설정했는지 확인해 주세요.` };
    }
    const data = await res.json();
    if (data && data.ok) {
      const count = Array.isArray(data.data) ? data.data.length : 0;
      return {
        ok: true,
        message: `연결 성공! 현재 구글 시트에 등록된 평가서 ${count}개를 확인했습니다.`,
      };
    }
    return {
      ok: false,
      message: data?.error || '응답 형식이 올바르지 않습니다.',
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? `연결 실패: ${err.message} (URL이 /exec로 끝나는지, '모든 사용자' 공개인지 확인해 주세요.)`
          : '네트워크 연결에 실패했습니다.',
    };
  }
}

export async function verifyAdminPassword(password: string): Promise<boolean> {
  const settings = getSettings();
  if (settings.mode === 'sheets' && settings.appsScriptUrl) {
    try {
      const result = await callAppsScript<{ valid: boolean }>(
        'verifyAdmin',
        {},
        password
      );
      return Boolean(result.valid);
    } catch {
      return false;
    }
  }
  return password === settings.demoPassword;
}

export async function listForms(): Promise<EvaluationForm[]> {
  const settings = getSettings();
  if (settings.mode === 'sheets' && settings.appsScriptUrl) {
    return callAppsScript<EvaluationForm[]>('listForms');
  }
  return readLocalForms();
}

export async function getFormById(formId: string): Promise<EvaluationForm | null> {
  const forms = await listForms();
  return forms.find((f) => f.id === formId) || null;
}

export async function saveForm(form: EvaluationForm): Promise<EvaluationForm> {
  const settings = getSettings();
  const now = new Date().toISOString();
  const updated: EvaluationForm = {
    ...form,
    createdAt: form.createdAt || now,
    updatedAt: now,
  };

  if (settings.mode === 'sheets' && settings.appsScriptUrl) {
    return callAppsScript<EvaluationForm>('saveForm', { form: updated });
  }

  const forms = readLocalForms();
  const idx = forms.findIndex((f) => f.id === updated.id);
  if (idx >= 0) {
    forms[idx] = updated;
  } else {
    forms.unshift(updated);
  }
  writeLocalForms(forms);
  return updated;
}

export async function deleteForm(formId: string): Promise<void> {
  const settings = getSettings();
  if (settings.mode === 'sheets' && settings.appsScriptUrl) {
    await callAppsScript<{ deleted: boolean }>('deleteForm', { formId });
    return;
  }

  const forms = readLocalForms().filter((f) => f.id !== formId);
  writeLocalForms(forms);
  const subs = readLocalSubmissions().filter((s) => s.formId !== formId);
  writeLocalSubmissions(subs);
}

export async function listSubmissions(formId?: string): Promise<Submission[]> {
  const settings = getSettings();
  if (settings.mode === 'sheets' && settings.appsScriptUrl) {
    return callAppsScript<Submission[]>('listSubmissions', { formId });
  }
  const all = readLocalSubmissions();
  return formId ? all.filter((s) => s.formId === formId) : all;
}

export async function submitEvaluation(
  formId: string,
  student: StudentIdentity,
  answers: Record<string, string>
): Promise<{ submission: Submission; isUpdated: boolean }> {
  const settings = getSettings();
  const studentKey = makeStudentKey(student);
  const totalChars = calcTotalChars(answers);
  const now = new Date().toISOString();

  if (settings.mode === 'sheets' && settings.appsScriptUrl) {
    return callAppsScript<{ submission: Submission; isUpdated: boolean }>(
      'submitEvaluation',
      {
        formId,
        studentKey,
        student,
        answers,
        totalChars,
      }
    );
  }

  const all = readLocalSubmissions();
  const existingIdx = all.findIndex(
    (s) => s.formId === formId && s.studentKey === studentKey
  );

  if (existingIdx >= 0) {
    const prev = all[existingIdx];
    const updated: Submission = {
      ...prev,
      student,
      answers,
      totalChars,
      updatedAt: now,
      revisionCount: (prev.revisionCount || 1) + 1,
    };
    all[existingIdx] = updated;
    writeLocalSubmissions(all);
    return { submission: updated, isUpdated: true };
  }

  const created: Submission = {
    id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    formId,
    studentKey,
    student,
    answers,
    totalChars,
    submittedAt: now,
    updatedAt: now,
    revisionCount: 1,
  };
  all.unshift(created);
  writeLocalSubmissions(all);
  return { submission: created, isUpdated: false };
}

export async function deleteSubmission(submissionId: string): Promise<void> {
  const settings = getSettings();
  if (settings.mode === 'sheets' && settings.appsScriptUrl) {
    await callAppsScript<{ deleted: boolean }>('deleteSubmission', {
      submissionId,
    });
    return;
  }
  const all = readLocalSubmissions().filter((s) => s.id !== submissionId);
  writeLocalSubmissions(all);
}

// ===== Browser Auto-Draft Storage (Student Side) =====

export interface StudentDraft {
  student: StudentIdentity;
  answers: Record<string, string>;
  savedAt: string;
}

export function loadDraft(formId: string): StudentDraft | null {
  try {
    const raw = localStorage.getItem(KEYS.DRAFT_PREFIX + formId);
    return raw ? (JSON.parse(raw) as StudentDraft) : null;
  } catch {
    return null;
  }
}

export function saveDraft(formId: string, draft: StudentDraft): void {
  try {
    localStorage.setItem(KEYS.DRAFT_PREFIX + formId, JSON.stringify(draft));
  } catch {
    // Ignore quota errors
  }
}

export function clearDraft(formId: string): void {
  localStorage.removeItem(KEYS.DRAFT_PREFIX + formId);
}
