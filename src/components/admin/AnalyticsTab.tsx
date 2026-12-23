import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Download,
  FileSpreadsheet,
  Filter,
  Hash,
  LayoutGrid,
  List,
  QrCode,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EvaluationForm, Submission } from '../../types';
import {
  analyzeClasses,
  analyzeKeywords,
  analyzeQuestions,
  formatKoreanDate,
  getShortQuestionsForSubmission,
  isShortSubmission,
} from '../../utils/analytics';
import { exportToCsv, exportToExcel } from '../../utils/exportData';

interface AnalyticsTabProps {
  forms: EvaluationForm[];
  selectedFormId: string;
  onSelectFormId: (id: string) => void;
  submissions: Submission[];
  onOpenQr: (form: EvaluationForm) => void;
  onDeleteSubmission: (submissionId: string) => Promise<void>;
}

const CLOUD_COLORS = [
  'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100',
  'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100',
  'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100',
  'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100',
  'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100',
];

function highlightKeyword(text: string, keyword: string | null): React.ReactNode {
  if (!keyword) return text;
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, i) =>
    part.toLowerCase() === keyword.toLowerCase() ? (
      <mark
        key={i}
        className="rounded bg-amber-200/90 px-0.5 font-semibold text-slate-900"
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({
  forms,
  selectedFormId,
  onSelectFormId,
  submissions,
  onOpenQr,
  onDeleteSubmission,
}) => {
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [keywordQuestionScope, setKeywordQuestionScope] = useState<string>('ALL');
  const [activeKeyword, setActiveKeyword] = useState<string | null>(null);
  const [onlyShort, setOnlyShort] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'student' | 'question'>('student');
  const [selectedQuestionForView, setSelectedQuestionForView] = useState<string>('ALL');

  const form = forms.find((f) => f.id === selectedFormId) || forms[0];

  const formSubs = useMemo(
    () => (form ? submissions.filter((s) => s.formId === form.id) : []),
    [form, submissions]
  );

  const classStats = useMemo(
    () => (form ? analyzeClasses(formSubs, form) : []),
    [formSubs, form]
  );

  const questionStats = useMemo(
    () => (form ? analyzeQuestions(formSubs, form) : []),
    [formSubs, form]
  );

  const keywords = useMemo(
    () =>
      analyzeKeywords(
        formSubs,
        keywordQuestionScope === 'ALL' ? undefined : keywordQuestionScope,
        36
      ),
    [formSubs, keywordQuestionScope]
  );

  const shortSubsCount = useMemo(
    () => (form ? formSubs.filter((s) => isShortSubmission(s, form)).length : 0),
    [formSubs, form]
  );

  const avgTotalChars = useMemo(() => {
    if (!formSubs.length) return 0;
    return Math.round(
      formSubs.reduce((sum, s) => sum + s.totalChars, 0) / formSubs.length
    );
  }, [formSubs]);

  const activeKeywordObj = useMemo(
    () => keywords.find((k) => k.word === activeKeyword) || null,
    [keywords, activeKeyword]
  );

  const filteredSubs = useMemo(() => {
    if (!form) return [];
    return formSubs
      .filter((s) => {
        if (
          selectedClass !== 'ALL' &&
          `${s.student.grade}-${s.student.classNum}` !== selectedClass
        ) {
          return false;
        }
        if (onlyShort && !isShortSubmission(s, form)) {
          return false;
        }
        if (activeKeywordObj) {
          if (!activeKeywordObj.studentKeys.includes(s.studentKey)) {
            return false;
          }
        }
        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          const studentStr = `${s.student.grade}학년 ${s.student.classNum}반 ${s.student.number}번 ${s.student.name}`.toLowerCase();
          const answerStr = Object.values(s.answers).join(' ').toLowerCase();
          if (!studentStr.includes(q) && !answerStr.includes(q)) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        const g = Number(a.student.grade) - Number(b.student.grade);
        if (g !== 0) return g;
        const c = Number(a.student.classNum) - Number(b.student.classNum);
        if (c !== 0) return c;
        return Number(a.student.number) - Number(b.student.number);
      });
  }, [form, formSubs, selectedClass, onlyShort, activeKeywordObj, searchQuery]);

  if (!form) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
        등록된 자기평가서가 없습니다. '평가서 관리' 탭에서 새 평가서를 만들어 보세요.
      </div>
    );
  }

  const maxKwCount = keywords[0]?.count || 1;
  const minKwCount = keywords[keywords.length - 1]?.count || 1;

  const questionChartData = questionStats.map((q, idx) => ({
    name: `문항 ${idx + 1}`,
    fullTitle: q.title,
    평균글자수: q.avgChars,
    최소기준: q.minLength,
  }));

  return (
    <div className="space-y-6">
      {/* Top Controls Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <label className="text-xs font-bold text-slate-500">분석 대상 평가서</label>
          <select
            value={form.id}
            onChange={(e) => {
              onSelectFormId(e.target.value);
              setActiveKeyword(null);
              setSelectedClass('ALL');
              setSelectedQuestionForView('ALL');
              setKeywordQuestionScope('ALL');
            }}
            className="min-w-[260px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-800 outline-none focus:border-indigo-400 focus:bg-white sm:flex-none"
          >
            {forms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.title} ({submissions.filter((s) => s.formId === f.id).length}건)
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onOpenQr(form)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 cursor-pointer"
          >
            <QrCode className="h-4 w-4" />
            링크 / QR코드
          </button>
          <button
            onClick={() => exportToExcel(form, filteredSubs)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4" />
            엑셀 (.xlsx)
          </button>
          <button
            onClick={() => exportToCsv(form, filteredSubs)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            CSV
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">총 제출 인원</span>
            <Users className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formSubs.length}
            <span className="ml-1 text-sm font-medium text-slate-500">명</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            참여 학반 {classStats.length}개 반
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">평균 총 글자 수</span>
            <BarChart3 className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {avgTotalChars.toLocaleString()}
            <span className="ml-1 text-sm font-medium text-slate-500">자</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            문항당 평균 {form.questions.length ? Math.round(avgTotalChars / form.questions.length) : 0}자
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOnlyShort((v) => !v)}
          className={`rounded-2xl border p-5 text-left shadow-xs transition cursor-pointer ${
            onlyShort
              ? 'border-amber-400 bg-amber-50/70 ring-2 ring-amber-200'
              : 'border-slate-200 bg-white hover:border-amber-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">짧은 응답 (기준 미달)</span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-700">
            {shortSubsCount}
            <span className="ml-1 text-sm font-medium text-amber-600/80">명</span>
          </p>
          <p className="mt-1 text-xs text-amber-700/80">
            {onlyShort ? '필터 적용 중 (클릭해 해제)' : '클릭해 짧은 응답만 보기'}
          </p>
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">최다 빈출 키워드</span>
            <Hash className="h-4 w-4 text-violet-500" />
          </div>
          <p className="mt-2 truncate text-2xl font-bold text-violet-700">
            {keywords[0] ? `#${keywords[0].word}` : '-'}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {keywords[0]
              ? `${keywords[0].count}회 언급 (${keywords[0].studentCount}명)`
              : '데이터 없음'}
          </p>
        </div>
      </div>

      {/* Charts Row: Class Stats + Question Char Stats */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900">학반별 제출 현황 & 평균 분량</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            학반별 제출 인원과 학생 1인당 평균 작성 글자 수입니다.
          </p>
          <div className="mt-4 h-60">
            {classStats.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={classStats} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="classLabel" tick={{ fontSize: 12 }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    yAxisId="left"
                    dataKey="count"
                    name="제출 인원(명)"
                    fill="#4f46e5"
                    radius={[6, 6, 0, 0]}
                    barSize={32}
                  />
                  <Bar
                    yAxisId="right"
                    dataKey="avgChars"
                    name="평균 글자수(자)"
                    fill="#0ea5e9"
                    radius={[6, 6, 0, 0]}
                    barSize={32}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                제출된 데이터가 없습니다.
              </div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900">문항별 평균 글자 수 vs 최소 기준</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            각 문항의 실제 평균 작성 분량과 설정된 최소 글자 수 기준을 비교합니다.
          </p>
          <div className="mt-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={questionChartData}
                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="평균글자수"
                  fill="#6366f1"
                  radius={[6, 6, 0, 0]}
                  barSize={26}
                />
                <Bar
                  dataKey="최소기준"
                  fill="#cbd5e1"
                  radius={[6, 6, 0, 0]}
                  barSize={26}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Korean Keyword Analysis & Interactive Word Cloud */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              한국어 키워드 빈도 분석 & 인터랙티브 워드클라우드
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              키워드를 클릭하면 아래 응답 목록에서 해당 단어를 작성한 학생만 즉시 필터링됩니다.
            </p>
          </div>
          <select
            value={keywordQuestionScope}
            onChange={(e) => {
              setKeywordQuestionScope(e.target.value);
              setActiveKeyword(null);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 outline-none"
          >
            <option value="ALL">전체 문항 통합 분석</option>
            {form.questions.map((q, idx) => (
              <option key={q.id} value={q.id}>
                문항 {idx + 1}만 분석
              </option>
            ))}
          </select>
        </div>

        {keywords.length === 0 ? (
          <div className="mt-6 rounded-xl bg-slate-50 py-10 text-center text-xs text-slate-400">
            분석할 키워드가 충분하지 않습니다.
          </div>
        ) : (
          <div className="mt-5 grid gap-6 lg:grid-cols-12">
            {/* Word Cloud */}
            <div className="flex flex-wrap content-center items-center justify-center gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-6 lg:col-span-7">
              {keywords.map((kw, idx) => {
                const ratio =
                  maxKwCount === minKwCount
                    ? 0.5
                    : (kw.count - minKwCount) / (maxKwCount - minKwCount);
                const fontSize = Math.round(12 + ratio * 15);
                const isSelected = activeKeyword === kw.word;
                const colorClass = CLOUD_COLORS[idx % CLOUD_COLORS.length];

                return (
                  <button
                    key={kw.word}
                    type="button"
                    onClick={() =>
                      setActiveKeyword((prev) => (prev === kw.word ? null : kw.word))
                    }
                    style={{ fontSize: `${fontSize}px` }}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 font-bold leading-tight transition cursor-pointer ${
                      isSelected
                        ? 'scale-105 border-indigo-600 bg-indigo-600 text-white shadow-sm'
                        : colorClass
                    }`}
                    title={`${kw.word}: ${kw.count}회 언급 (${kw.studentCount}명)`}
                  >
                    <span>{kw.word}</span>
                    <span
                      className={`text-[11px] font-medium ${
                        isSelected ? 'text-indigo-100' : 'opacity-70'
                      }`}
                    >
                      {kw.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Top 10 Bar Chart */}
            <div className="h-72 lg:col-span-5">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={keywords.slice(0, 10)}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="word"
                    width={68}
                    tick={{ fontSize: 12, fontWeight: 600 }}
                  />
                  <Tooltip
                    formatter={(val: number, _name, props) => [
                      `${val}회 (${props.payload.studentCount}명)`,
                      '언급 빈도',
                    ]}
                  />
                  <Bar
                    dataKey="count"
                    radius={[0, 6, 6, 0]}
                    barSize={18}
                    onClick={(data) => {
                      if (data?.word) {
                        setActiveKeyword((prev) =>
                          prev === data.word ? null : data.word
                        );
                      }
                    }}
                    className="cursor-pointer"
                  >
                    {keywords.slice(0, 10).map((entry) => (
                      <Cell
                        key={entry.word}
                        fill={
                          activeKeyword === entry.word ? '#4338ca' : '#818cf8'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </section>

      {/* Response Explorer */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              응답 모아보기{' '}
              <span className="ml-1 text-indigo-600">{filteredSubs.length}건</span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              학생별 카드 보기와 문항별 비교 보기를 전환하며 세부 응답을 확인하세요.
            </p>
          </div>

          <div className="inline-flex self-start rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setViewMode('student')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                viewMode === 'student'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              학생별 카드
            </button>
            <button
              type="button"
              onClick={() => setViewMode('question')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                viewMode === 'question'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              문항별 비교
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="이름, 학반, 응답 내용 검색..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-xs outline-none focus:border-indigo-400 focus:bg-white"
            />
          </div>

          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 outline-none"
          >
            <option value="ALL">전체 학반</option>
            {classStats.map((c) => (
              <option key={c.classLabel} value={`${c.grade}-${c.classNum}`}>
                {c.classLabel} ({c.count}명)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyShort((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
              onlyShort
                ? 'border-amber-300 bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            짧은 응답만 ({shortSubsCount})
          </button>

          {activeKeyword && (
            <button
              type="button"
              onClick={() => setActiveKeyword(null)}
              className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 cursor-pointer"
            >
              키워드: #{activeKeyword}
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Content: Student Card View vs Question Comparison View */}
        {filteredSubs.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-200 py-12 text-center text-xs text-slate-400">
            조건에 해당하는 응답이 없습니다.
          </div>
        ) : viewMode === 'student' ? (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {filteredSubs.map((sub) => {
              const shortQIds = getShortQuestionsForSubmission(sub, form);
              const isShort = shortQIds.length > 0;

              return (
                <article
                  key={sub.id}
                  className={`flex flex-col rounded-2xl border p-5 transition ${
                    isShort
                      ? 'border-amber-200 bg-amber-50/25'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                          {sub.student.grade}학년 {sub.student.classNum}반{' '}
                          {sub.student.number}번
                        </span>
                        <h4 className="text-base font-bold text-slate-900">
                          {sub.student.name}
                        </h4>
                        {isShort && (
                          <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            짧은 응답
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {formatKoreanDate(sub.updatedAt)} · 총{' '}
                        <strong className="text-slate-600">{sub.totalChars}자</strong>
                        {sub.revisionCount > 1 && ` · 수정 ${sub.revisionCount - 1}회`}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            `${sub.student.name} 학생의 응답을 삭제할까요?`
                          )
                        ) {
                          onDeleteSubmission(sub.id);
                        }
                      }}
                      title="응답 삭제"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3.5 space-y-3">
                    {form.questions.map((q, idx) => {
                      const ans = (sub.answers[q.id] || '').trim();
                      const qShort = shortQIds.includes(q.id);
                      return (
                        <div key={q.id}>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-500">
                              Q{idx + 1}. {q.title.replace(/^\d+\.\s*/, '')}
                            </p>
                            <span
                              className={`shrink-0 text-[11px] font-medium ${
                                qShort ? 'text-amber-600' : 'text-slate-400'
                              }`}
                            >
                              {ans.length}자
                            </span>
                          </div>
                          <p className="mt-1 rounded-xl bg-slate-50/90 px-3 py-2 text-xs leading-relaxed text-slate-800">
                            {ans
                              ? highlightKeyword(ans, activeKeyword)
                              : '(미작성)'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedQuestionForView('ALL')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  selectedQuestionForView === 'ALL'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                전체 문항
              </button>
              {form.questions.map((q, idx) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setSelectedQuestionForView(q.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    selectedQuestionForView === q.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  문항 {idx + 1}
                </button>
              ))}
            </div>

            {form.questions
              .filter(
                (q) =>
                  selectedQuestionForView === 'ALL' ||
                  q.id === selectedQuestionForView
              )
              .map((q, idx) => (
                <div
                  key={q.id}
                  className="overflow-hidden rounded-2xl border border-slate-200"
                >
                  <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-sm font-bold text-slate-900">
                      {q.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      최소 기준 {q.minLength}자 · 표시 응답 {filteredSubs.length}건
                    </p>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {filteredSubs.map((sub) => {
                      const ans = (sub.answers[q.id] || '').trim();
                      const qShort = q.minLength > 0 && ans.length < q.minLength;
                      return (
                        <div
                          key={`${q.id}-${sub.id}-${idx}`}
                          className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-4"
                        >
                          <div className="w-36 shrink-0">
                            <p className="text-xs font-bold text-slate-800">
                              {sub.student.grade}-{sub.student.classNum}{' '}
                              {sub.student.number}번 {sub.student.name}
                            </p>
                            <span
                              className={`text-[11px] font-medium ${
                                qShort ? 'text-amber-600' : 'text-slate-400'
                              }`}
                            >
                              {ans.length}자 {qShort && '(기준 미달)'}
                            </span>
                          </div>
                          <p className="flex-1 text-xs leading-relaxed text-slate-700">
                            {ans ? highlightKeyword(ans, activeKeyword) : '(미작성)'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
          </div>
        )}
      </section>
    </div>
  );
};
