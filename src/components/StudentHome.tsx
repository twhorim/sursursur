import React from 'react';
import {
  BookOpen,
  ChevronRight,
  Clock,
  FileText,
  Lock,
  Sparkles,
} from 'lucide-react';
import { EvaluationForm } from '../types';
import { formatKoreanDate } from '../utils/analytics';

interface StudentHomeProps {
  forms: EvaluationForm[];
  loading: boolean;
  isDemoMode: boolean;
  onSelectForm: (formId: string) => void;
  onOpenAdmin: () => void;
}

export const StudentHome: React.FC<StudentHomeProps> = ({
  forms,
  loading,
  isDemoMode,
  onSelectForm,
  onOpenAdmin,
}) => {
  const openForms = forms.filter((f) => f.isOpen);
  const closedForms = forms.filter((f) => !f.isOpen);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-indigo-50/40">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-200">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                학생 자기평가서
              </h1>
              <p className="text-xs text-slate-500">서술형 성찰 · 자동 분석 플랫폼</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {isDemoMode && (
              <span className="hidden items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 sm:inline-flex">
                <Sparkles className="h-3.5 w-3.5" />
                가상 데이터 체험 모드
              </span>
            )}
            <button
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 cursor-pointer"
            >
              <Lock className="h-4 w-4" />
              교사 관리자
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        {/* Hero */}
        <section className="mb-10 rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            <FileText className="h-3.5 w-3.5" />
            자기평가서 작성 안내
          </div>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            진행 중인 자기평가서를 선택해 작성해 주세요
          </h2>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            작성 중인 내용은 브라우저에 자동으로 임시저장되므로 실수로 창을 닫아도 안심할 수 있습니다.
            제출 후 수정이 필요하면 같은 학년·반·번호·이름으로 다시 제출해 주세요.
          </p>
        </section>

        {/* Open Forms */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">
              작성 가능한 평가서{' '}
              <span className="ml-1 text-indigo-600">{openForms.length}</span>
            </h3>
          </div>

          {loading ? (
            <div className="grid gap-4">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
                />
              ))}
            </div>
          ) : openForms.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <FileText className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm font-medium text-slate-600">
                현재 열려 있는 자기평가서가 없습니다.
              </p>
              <p className="mt-1 text-xs text-slate-400">
                선생님이 평가서를 공개하면 이 목록에 표시됩니다.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {openForms.map((form) => {
                const totalMin = form.questions.reduce((s, q) => s + q.minLength, 0);
                return (
                  <button
                    key={form.id}
                    onClick={() => onSelectForm(form.id)}
                    className="group w-full rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center rounded-md bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
                            제출 가능
                          </span>
                          {form.subject && (
                            <span className="inline-flex items-center rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                              {form.subject}
                            </span>
                          )}
                          <span className="text-xs text-slate-400">
                            서술형 {form.questions.length}문항 · 권장 최소 {totalMin}자
                          </span>
                        </div>
                        <h4 className="mt-2.5 text-lg font-bold text-slate-900 group-hover:text-indigo-700">
                          {form.title}
                        </h4>
                        {form.subtitle && (
                          <p className="mt-0.5 text-sm font-medium text-slate-500">
                            {form.subtitle}
                          </p>
                        )}
                        <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                          {form.description}
                        </p>
                      </div>
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition group-hover:bg-indigo-600 group-hover:text-white">
                        <ChevronRight className="h-5 w-5" />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Closed Forms */}
        {closedForms.length > 0 && (
          <section className="mt-10">
            <h3 className="mb-3 text-sm font-semibold text-slate-500">
              마감된 평가서 ({closedForms.length})
            </h3>
            <div className="grid gap-3">
              {closedForms.map((form) => (
                <div
                  key={form.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/80 px-5 py-4 text-slate-500"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-600">{form.title}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                      <Clock className="h-3.5 w-3.5" />
                      최근 수정 {formatKoreanDate(form.updatedAt)}
                    </p>
                  </div>
                  <span className="rounded-md bg-slate-200/80 px-2.5 py-1 text-xs font-medium text-slate-600">
                    제출 마감
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
