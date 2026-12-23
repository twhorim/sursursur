import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Cloud,
  Edit3,
  Info,
  RotateCcw,
  Send,
  User,
} from 'lucide-react';
import { EvaluationForm, StudentIdentity } from '../types';
import {
  clearDraft,
  loadDraft,
  saveDraft,
  submitEvaluation,
} from '../services/storage';
import { formatKoreanDate } from '../utils/analytics';

interface StudentFormPageProps {
  form: EvaluationForm;
  onBack: () => void;
  onSubmitted?: () => void;
}

const EMPTY_STUDENT: StudentIdentity = {
  grade: '',
  classNum: '',
  number: '',
  name: '',
};

export const StudentFormPage: React.FC<StudentFormPageProps> = ({
  form,
  onBack,
  onSubmitted,
}) => {
  const [student, setStudent] = useState<StudentIdentity>(EMPTY_STUDENT);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [restoredDraft, setRestoredDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showValidation, setShowValidation] = useState(false);
  const [result, setResult] = useState<{
    isUpdated: boolean;
    totalChars: number;
    submittedAt: string;
  } | null>(null);

  // Load saved draft on mount
  useEffect(() => {
    const draft = loadDraft(form.id);
    if (draft) {
      setStudent(draft.student);
      setAnswers(draft.answers);
      setDraftSavedAt(draft.savedAt);
      const hasContent =
        Boolean(draft.student.name.trim()) ||
        Object.values(draft.answers).some((v) => v.trim().length > 0);
      if (hasContent) {
        setRestoredDraft(true);
      }
    } else {
      setStudent(EMPTY_STUDENT);
      setAnswers({});
      setDraftSavedAt(null);
      setRestoredDraft(false);
    }
    setResult(null);
    setShowValidation(false);
    setErrorMsg(null);
  }, [form.id]);

  // Auto-save draft whenever student or answers change
  useEffect(() => {
    if (result) return;
    const hasAny =
      Boolean(student.grade || student.classNum || student.number || student.name) ||
      Object.values(answers).some((v) => v.length > 0);
    if (!hasAny) return;

    const timer = window.setTimeout(() => {
      const now = new Date().toISOString();
      saveDraft(form.id, { student, answers, savedAt: now });
      setDraftSavedAt(now);
    }, 450);

    return () => window.clearTimeout(timer);
  }, [form.id, student, answers, result]);

  const totalChars = useMemo(
    () => Object.values(answers).reduce((sum, val) => sum + val.trim().length, 0),
    [answers]
  );

  const studentValid =
    student.grade.trim() !== '' &&
    student.classNum.trim() !== '' &&
    student.number.trim() !== '' &&
    student.name.trim() !== '';

  const questionErrors = useMemo(() => {
    const errs: Record<string, string> = {};
    for (const q of form.questions) {
      const len = (answers[q.id] || '').trim().length;
      if (q.required && len === 0) {
        errs[q.id] = '필수 문항입니다. 내용을 작성해 주세요.';
      } else if (q.minLength > 0 && len < q.minLength) {
        errs[q.id] = `최소 ${q.minLength}자 이상 작성해 주세요. (현재 ${len}자, ${q.minLength - len}자 부족)`;
      }
    }
    return errs;
  }, [form.questions, answers]);

  const completedCount = useMemo(() => {
    return form.questions.filter((q) => !questionErrors[q.id]).length;
  }, [form.questions, questionErrors]);

  const handleResetDraft = () => {
    if (!window.confirm('작성 중인 내용을 모두 지우고 처음부터 다시 쓸까요?')) return;
    clearDraft(form.id);
    setStudent(EMPTY_STUDENT);
    setAnswers({});
    setDraftSavedAt(null);
    setRestoredDraft(false);
    setShowValidation(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowValidation(true);
    setErrorMsg(null);

    if (!form.isOpen) {
      setErrorMsg('현재 제출이 마감된 평가서입니다.');
      return;
    }

    if (!studentValid) {
      setErrorMsg('학년, 반, 번호, 이름을 모두 입력해 주세요.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (Object.keys(questionErrors).length > 0) {
      setErrorMsg('최소 글자 수 기준을 충족하지 않은 문항이 있습니다. 빨간색 표시 문항을 확인해 주세요.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitEvaluation(form.id, student, answers);
      clearDraft(form.id);
      setResult({
        isUpdated: res.isUpdated,
        totalChars: res.submission.totalChars,
        submittedAt: res.submission.updatedAt,
      });
      onSubmitted?.();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '제출 중 오류가 발생했습니다.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-2xl font-bold text-slate-900">
            {result.isUpdated
              ? '자기평가서가 수정되었습니다!'
              : '자기평가서가 성공적으로 제출되었습니다!'}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            {student.grade}학년 {student.classNum}반 {student.number}번{' '}
            <strong className="text-slate-900">{student.name}</strong> 학생의 응답이
            안전하게 기록되었습니다.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-left">
            <div>
              <p className="text-xs text-slate-500">총 작성 글자 수</p>
              <p className="mt-0.5 text-lg font-bold text-indigo-600">
                {result.totalChars.toLocaleString()}자
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">기록 시각</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-800">
                {formatKoreanDate(result.submittedAt)}
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              onClick={() => setResult(null)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
            >
              <Edit3 className="h-4 w-4" />
              내용 다시 수정하기
            </button>
            <button
              onClick={onBack}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 cursor-pointer"
            >
              평가서 목록으로
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Sticky top bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            목록으로
          </button>

          <div className="flex items-center gap-3">
            {draftSavedAt && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <Cloud className="h-4 w-4" />
                임시저장됨
              </span>
            )}
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {completedCount} / {form.questions.length} 문항 완료
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-6 sm:px-6">
        {/* Form header card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            {form.subject && (
              <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                {form.subject}
              </span>
            )}
            <span
              className={`rounded-md px-2.5 py-0.5 text-xs font-semibold ${
                form.isOpen
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              {form.isOpen ? '제출 가능' : '제출 마감'}
            </span>
          </div>
          <h1 className="mt-3 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            {form.title}
          </h1>
          {form.subtitle && (
            <p className="mt-1 text-sm font-medium text-slate-500">{form.subtitle}</p>
          )}
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            {form.description}
          </p>

          {restoredDraft && (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-2.5 text-xs text-indigo-800">
              <span>이전에 작성하던 임시저장 내용을 자동으로 불러왔습니다.</span>
              <button
                type="button"
                onClick={handleResetDraft}
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-indigo-700 underline hover:text-indigo-900 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                초기화
              </button>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Student Identity Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">학생 정보 입력</h2>
            </div>
            <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-500">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              동일한 학년·반·번호·이름으로 다시 제출하면 기존 응답이 최신 내용으로 수정됩니다.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  학년 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={6}
                  placeholder="예: 2"
                  value={student.grade}
                  onChange={(e) =>
                    setStudent((s) => ({ ...s, grade: e.target.value }))
                  }
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 ${
                    showValidation && !student.grade.trim()
                      ? 'border-rose-300 bg-rose-50/40 focus:ring-rose-200'
                      : 'border-slate-200 bg-slate-50/50 focus:border-indigo-400 focus:bg-white focus:ring-indigo-100'
                  }`}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  반 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  placeholder="예: 1"
                  value={student.classNum}
                  onChange={(e) =>
                    setStudent((s) => ({ ...s, classNum: e.target.value }))
                  }
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 ${
                    showValidation && !student.classNum.trim()
                      ? 'border-rose-300 bg-rose-50/40 focus:ring-rose-200'
                      : 'border-slate-200 bg-slate-50/50 focus:border-indigo-400 focus:bg-white focus:ring-indigo-100'
                  }`}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  번호 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  placeholder="예: 7"
                  value={student.number}
                  onChange={(e) =>
                    setStudent((s) => ({ ...s, number: e.target.value }))
                  }
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 ${
                    showValidation && !student.number.trim()
                      ? 'border-rose-300 bg-rose-50/40 focus:ring-rose-200'
                      : 'border-slate-200 bg-slate-50/50 focus:border-indigo-400 focus:bg-white focus:ring-indigo-100'
                  }`}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  이름 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="예: 김민준"
                  value={student.name}
                  onChange={(e) =>
                    setStudent((s) => ({ ...s, name: e.target.value }))
                  }
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 ${
                    showValidation && !student.name.trim()
                      ? 'border-rose-300 bg-rose-50/40 focus:ring-rose-200'
                      : 'border-slate-200 bg-slate-50/50 focus:border-indigo-400 focus:bg-white focus:ring-indigo-100'
                  }`}
                />
              </div>
            </div>
          </section>

          {/* Descriptive Questions */}
          {form.questions.map((q) => {
            const val = answers[q.id] || '';
            const trimmedLen = val.trim().length;
            const err = showValidation ? questionErrors[q.id] : undefined;
            const metMin = q.minLength <= 0 || trimmedLen >= q.minLength;
            const progressPct =
              q.minLength > 0
                ? Math.min(100, Math.round((trimmedLen / q.minLength) * 100))
                : 100;

            return (
              <section
                key={q.id}
                className={`rounded-2xl border bg-white p-6 shadow-xs transition ${
                  err ? 'border-rose-300 ring-1 ring-rose-100' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <label
                      htmlFor={`q-${q.id}`}
                      className="block text-base font-bold leading-snug text-slate-900"
                    >
                      {q.title}
                      {q.required && <span className="ml-1 text-rose-500">*</span>}
                    </label>
                    {q.description && (
                      <p className="mt-1 text-xs text-slate-500">{q.description}</p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                    {q.inputType === 'long' ? '장문 서술' : '단답 서술'}
                  </span>
                </div>

                <textarea
                  id={`q-${q.id}`}
                  rows={q.inputType === 'long' ? 5 : 3}
                  value={val}
                  disabled={!form.isOpen}
                  placeholder={q.placeholder || '여기에 자신의 생각을 구체적으로 작성해 주세요.'}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                  }
                  className="mt-3.5 w-full resize-y rounded-xl border border-slate-200 bg-slate-50/40 p-3.5 text-sm leading-relaxed text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                />

                {/* Character progress bar */}
                <div className="mt-2.5 flex items-center justify-between gap-4">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        metMin
                          ? 'bg-emerald-500'
                          : trimmedLen > 0
                            ? 'bg-amber-400'
                            : 'bg-slate-200'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>

                  <div className="shrink-0 text-xs font-medium">
                    <span className={metMin ? 'text-emerald-600' : 'text-slate-600'}>
                      {trimmedLen}자
                    </span>
                    {q.minLength > 0 && (
                      <span className="text-slate-400"> / 최소 {q.minLength}자</span>
                    )}
                  </div>
                </div>

                {err && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {err}
                  </p>
                )}
              </section>
            );
          })}

          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Submit bar */}
          <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row">
            <div className="text-sm text-slate-600">
              총 작성 분량:{' '}
              <strong className="text-indigo-700">{totalChars.toLocaleString()}자</strong>
            </div>

            <div className="flex w-full items-center gap-2.5 sm:w-auto">
              <button
                type="button"
                onClick={handleResetDraft}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 sm:flex-none cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                지우기
              </button>
              <button
                type="submit"
                disabled={submitting || !form.isOpen}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none cursor-pointer"
              >
                <Send className="h-4 w-4" />
                {submitting ? '제출 중...' : '자기평가서 제출하기'}
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
};
