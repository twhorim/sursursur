import React, { useState } from 'react';
import {
  BarChart2,
  BookOpen,
  Edit,
  ExternalLink,
  FileText,
  GitCompare,
  LogOut,
  Plus,
  QrCode,
  RefreshCw,
  Rocket,
  Settings,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { EvaluationForm, Submission } from '../../types';
import { formatKoreanDate } from '../../utils/analytics';
import { AnalyticsTab } from './AnalyticsTab';
import { ComparisonTab } from './ComparisonTab';
import { FormEditorModal } from './FormEditorModal';
import { QrCodeModal } from './QrCodeModal';
import { SettingsTab } from './SettingsTab';
import { DeployGuideTab } from './DeployGuideTab';

type AdminTabKey = 'analytics' | 'compare' | 'forms' | 'deploy' | 'settings';

interface AdminDashboardProps {
  forms: EvaluationForm[];
  submissions: Submission[];
  isDemoMode: boolean;
  loading: boolean;
  onRefresh: () => Promise<void>;
  onSaveForm: (form: EvaluationForm) => Promise<void>;
  onDeleteForm: (formId: string) => Promise<void>;
  onDeleteSubmission: (submissionId: string) => Promise<void>;
  onOpenStudentHome: () => void;
  onOpenStudentForm: (formId: string) => void;
  onLogout: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  forms,
  submissions,
  isDemoMode,
  loading,
  onRefresh,
  onSaveForm,
  onDeleteForm,
  onDeleteSubmission,
  onOpenStudentHome,
  onOpenStudentForm,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTabKey>('analytics');
  const [selectedFormId, setSelectedFormId] = useState<string>(
    forms[0]?.id || ''
  );
  const [editingForm, setEditingForm] = useState<EvaluationForm | null | undefined>(
    undefined
  );
  const [qrForm, setQrForm] = useState<EvaluationForm | null>(null);

  const effectiveFormId =
    forms.some((f) => f.id === selectedFormId) ? selectedFormId : forms[0]?.id || '';

  const tabs: { key: AdminTabKey; label: string; icon: React.ReactNode }[] = [
    {
      key: 'analytics',
      label: '분석 대시보드',
      icon: <BarChart2 className="h-4 w-4" />,
    },
    {
      key: 'compare',
      label: '시계열 변화 비교',
      icon: <GitCompare className="h-4 w-4" />,
    },
    {
      key: 'forms',
      label: `평가서 관리 (${forms.length})`,
      icon: <FileText className="h-4 w-4" />,
    },
    {
      key: 'deploy',
      label: '배포 가이드 & 코드',
      icon: <Rocket className="h-4 w-4" />,
    },
    {
      key: 'settings',
      label: '연동 및 설정',
      icon: <Settings className="h-4 w-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-200">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-900">
                  교사 관리 · 분석 대시보드
                </h1>
                {isDemoMode ? (
                  <span className="hidden items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200 sm:inline-flex">
                    <Sparkles className="h-3 w-3" />
                    가상 데이터 모드
                  </span>
                ) : (
                  <span className="hidden items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200 sm:inline-flex">
                    Google Sheets 연동
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                총 {forms.length}개 평가서 · {submissions.length}건 응답 수집됨
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onRefresh}
              disabled={loading}
              title="데이터 새로고침"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">새로고침</span>
            </button>
            <button
              onClick={onOpenStudentHome}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              학생 화면
            </button>
            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">로그아웃</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <nav className="-mb-px flex gap-1 overflow-x-auto">
            {tabs.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-4 py-3 text-sm font-semibold transition cursor-pointer ${
                    active
                      ? 'border-indigo-600 text-indigo-700'
                      : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        {activeTab === 'analytics' && (
          <AnalyticsTab
            forms={forms}
            selectedFormId={effectiveFormId}
            onSelectFormId={setSelectedFormId}
            submissions={submissions}
            onOpenQr={setQrForm}
            onDeleteSubmission={onDeleteSubmission}
          />
        )}

        {activeTab === 'compare' && (
          <ComparisonTab forms={forms} submissions={submissions} />
        )}

        {activeTab === 'forms' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  자기평가서 목록 관리
                </h2>
                <p className="text-xs text-slate-500">
                  기본 템플릿으로 새 평가서를 만들거나, 기존 평가서의 문항과 공개 상태를 수정할 수 있습니다.
                </p>
              </div>
              <button
                onClick={() => setEditingForm(null)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                새 평가서 만들기
              </button>
            </div>

            <div className="grid gap-4">
              {forms.map((form) => {
                const subCount = submissions.filter(
                  (s) => s.formId === form.id
                ).length;
                return (
                  <div
                    key={form.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                            form.isOpen
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {form.isOpen ? '제출 가능' : '제출 마감'}
                        </span>
                        {form.subject && (
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                            {form.subject}
                          </span>
                        )}
                        <span className="text-xs text-slate-400">
                          서술형 {form.questions.length}문항 · 응답 {subCount}건
                        </span>
                      </div>
                      <h3 className="mt-2 text-base font-bold text-slate-900">
                        {form.title}
                      </h3>
                      {form.subtitle && (
                        <p className="text-xs font-medium text-slate-500">
                          {form.subtitle}
                        </p>
                      )}
                      <p className="mt-1 text-[11px] text-slate-400">
                        최근 수정: {formatKoreanDate(form.updatedAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedFormId(form.id);
                          setActiveTab('analytics');
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700 cursor-pointer"
                      >
                        <BarChart2 className="h-3.5 w-3.5" />
                        분석 보기
                      </button>
                      <button
                        onClick={() => setQrForm(form)}
                        className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 cursor-pointer"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        QR / 링크
                      </button>
                      <button
                        onClick={() => setEditingForm(form)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                      >
                        <Edit className="h-3.5 w-3.5" />
                        수정
                      </button>
                      <button
                        onClick={() => {
                          if (
                            window.confirm(
                              `'${form.title}' 평가서와 연결된 모든 응답(${subCount}건)을 삭제할까요?`
                            )
                          ) {
                            onDeleteForm(form.id);
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        삭제
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'deploy' && (
          <DeployGuideTab onSettingsChanged={onRefresh} />
        )}

        {activeTab === 'settings' && (
          <SettingsTab onSettingsChanged={onRefresh} />
        )}
      </main>

      {/* Modals */}
      {editingForm !== undefined && (
        <FormEditorModal
          initialForm={editingForm}
          onSave={onSaveForm}
          onClose={() => setEditingForm(undefined)}
        />
      )}

      {qrForm && (
        <QrCodeModal
          form={qrForm}
          onClose={() => setQrForm(null)}
          onOpenStudentView={onOpenStudentForm}
        />
      )}
    </div>
  );
};
