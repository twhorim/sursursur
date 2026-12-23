import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Eye,
  FileSpreadsheet,
  GitCompare,
  Search,
  TrendingDown,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EvaluationForm, StudentComparison, Submission } from '../../types';
import { compareEvaluations } from '../../utils/analytics';
import { exportComparisonToExcel } from '../../utils/exportData';

interface ComparisonTabProps {
  forms: EvaluationForm[];
  submissions: Submission[];
}

export const ComparisonTab: React.FC<ComparisonTabProps> = ({
  forms,
  submissions,
}) => {
  const [firstFormId, setFirstFormId] = useState<string>(forms[0]?.id || '');
  const [secondFormId, setSecondFormId] = useState<string>(
    forms[1]?.id || forms[0]?.id || ''
  );
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'both'>('both');
  const [search, setSearch] = useState('');
  const [detailStudent, setDetailStudent] = useState<StudentComparison | null>(null);

  const firstForm = forms.find((f) => f.id === firstFormId);
  const secondForm = forms.find((f) => f.id === secondFormId);

  const firstSubs = useMemo(
    () => submissions.filter((s) => s.formId === firstFormId),
    [submissions, firstFormId]
  );
  const secondSubs = useMemo(
    () => submissions.filter((s) => s.formId === secondFormId),
    [submissions, secondFormId]
  );

  const allComparisons = useMemo(
    () => compareEvaluations(firstSubs, secondSubs),
    [firstSubs, secondSubs]
  );

  const classOptions = useMemo(() => {
    const set = new Set<string>();
    allComparisons.forEach((c) =>
      set.add(`${c.student.grade}-${c.student.classNum}`)
    );
    return Array.from(set).sort();
  }, [allComparisons]);

  const filtered = useMemo(() => {
    return allComparisons.filter((c) => {
      if (statusFilter === 'both' && c.status !== 'both') return false;
      if (
        classFilter !== 'ALL' &&
        `${c.student.grade}-${c.student.classNum}` !== classFilter
      ) {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const label = `${c.student.grade}학년 ${c.student.classNum}반 ${c.student.number}번 ${c.student.name}`.toLowerCase();
        if (!label.includes(q)) return false;
      }
      return true;
    });
  }, [allComparisons, statusFilter, classFilter, search]);

  const matchedOnly = useMemo(
    () => allComparisons.filter((c) => c.status === 'both'),
    [allComparisons]
  );

  const avgFirst = matchedOnly.length
    ? Math.round(
        matchedOnly.reduce((s, c) => s + c.firstChars, 0) / matchedOnly.length
      )
    : 0;
  const avgSecond = matchedOnly.length
    ? Math.round(
        matchedOnly.reduce((s, c) => s + c.secondChars, 0) / matchedOnly.length
      )
    : 0;
  const avgDelta = avgSecond - avgFirst;
  const increasedCount = matchedOnly.filter((c) => c.charDelta > 0).length;
  const decreasedCount = matchedOnly.filter((c) => c.charDelta < 0).length;

  const chartData = filtered
    .filter((c) => c.status === 'both')
    .slice(0, 24)
    .map((c) => ({
      name: `${c.student.classNum}-${c.student.number} ${c.student.name}`,
      기준평가: c.firstChars,
      비교평가: c.secondChars,
    }));

  if (forms.length < 2) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <GitCompare className="mx-auto h-10 w-10 text-slate-300" />
        <p className="mt-3 text-sm font-semibold text-slate-700">
          시계열 비교를 위해서는 최소 2개 이상의 평가서가 필요합니다.
        </p>
        <p className="mt-1 text-xs text-slate-400">
          '평가서 관리' 탭에서 2차 평가서를 추가해 보세요.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Selector Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:flex-row lg:items-end lg:justify-between">
        <div className="grid flex-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-500">
              기준 평가 (이전 / 1차)
            </label>
            <select
              value={firstFormId}
              onChange={(e) => setFirstFormId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-800 outline-none focus:border-indigo-400 focus:bg-white"
            >
              {forms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-indigo-600">
              비교 평가 (이후 / 2차)
            </label>
            <select
              value={secondFormId}
              onChange={(e) => setSecondFormId(e.target.value)}
              className="w-full rounded-xl border border-indigo-200 bg-indigo-50/40 px-3.5 py-2 text-sm font-semibold text-indigo-900 outline-none focus:border-indigo-400 focus:bg-white"
            >
              {forms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {firstForm && secondForm && (
          <button
            type="button"
            onClick={() =>
              exportComparisonToExcel(firstForm, secondForm, filtered)
            }
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4" />
            비교 결과 엑셀 저장
          </button>
        )}
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">양쪽 모두 제출 (매칭)</span>
            <Users className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {matchedOnly.length}
            <span className="ml-1 text-sm font-medium text-slate-500">명</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            전체 등장 학생 {allComparisons.length}명 중
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">평균 분량 변화</span>
            {avgDelta >= 0 ? (
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            ) : (
              <TrendingDown className="h-4 w-4 text-rose-500" />
            )}
          </div>
          <p
            className={`mt-2 text-2xl font-bold ${
              avgDelta >= 0 ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {avgDelta >= 0 ? `+${avgDelta}` : avgDelta}
            <span className="ml-1 text-sm font-medium">자</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {avgFirst}자 → {avgSecond}자
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">작성 분량 증가</span>
            <ArrowUpRight className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {increasedCount}
            <span className="ml-1 text-sm font-medium text-emerald-600/80">명</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            매칭 학생의{' '}
            {matchedOnly.length
              ? Math.round((increasedCount / matchedOnly.length) * 100)
              : 0}
            %
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">작성 분량 감소</span>
            <TrendingDown className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-700">
            {decreasedCount}
            <span className="ml-1 text-sm font-medium text-amber-600/80">명</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">개별 점검 권장 대상</p>
        </div>
      </div>

      {/* Bar Chart comparing Student char counts */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900">
          학생별 작성 글자 수 변화 (기준 평가 vs 비교 평가)
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          학년·반·번호·이름이 일치하는 학생들의 분량 변화를 한눈에 비교합니다.
        </p>
        <div className="mt-4 h-72">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 16, left: -8, bottom: 28 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  angle={-30}
                  textAnchor="end"
                  interval={0}
                  tick={{ fontSize: 11 }}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="기준평가" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="비교평가" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              양쪽 평가에 모두 제출한 매칭 학생이 없습니다.
            </div>
          )}
        </div>
      </section>

      {/* Comparison Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900">
            학생별 분량·키워드 변화 상세 ({filtered.length}명)
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="학생 이름 검색..."
                className="rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs outline-none focus:border-indigo-400 focus:bg-white"
              />
            </div>

            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none"
            >
              <option value="ALL">전체 학반</option>
              {classOptions.map((c) => {
                const [g, cl] = c.split('-');
                return (
                  <option key={c} value={c}>
                    {g}학년 {cl}반
                  </option>
                );
              })}
            </select>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | 'both')
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none"
            >
              <option value="both">양쪽 모두 제출한 학생만</option>
              <option value="ALL">한쪽만 제출한 학생 포함</option>
            </select>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <th className="px-3 py-2.5 font-semibold">학생</th>
                <th className="px-3 py-2.5 font-semibold">기준 분량</th>
                <th className="px-3 py-2.5 font-semibold">비교 분량</th>
                <th className="px-3 py-2.5 font-semibold">변화량</th>
                <th className="px-3 py-2.5 font-semibold">새롭게 등장한 키워드</th>
                <th className="px-3 py-2.5 text-right font-semibold">원문 비교</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((row) => (
                <tr key={row.studentKey} className="hover:bg-slate-50/70">
                  <td className="px-3 py-3 font-semibold text-slate-800">
                    {row.student.grade}-{row.student.classNum}{' '}
                    {row.student.number}번 {row.student.name}
                    {row.status !== 'both' && (
                      <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                        {row.status === 'only-first' ? '기준만' : '비교만'}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-slate-600">
                    {row.firstSubmission ? `${row.firstChars}자` : '-'}
                  </td>
                  <td className="px-3 py-3 font-semibold text-slate-800">
                    {row.secondSubmission ? `${row.secondChars}자` : '-'}
                  </td>
                  <td className="px-3 py-3">
                    {row.status === 'both' ? (
                      <span
                        className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-bold ${
                          row.charDelta > 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : row.charDelta < 0
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {row.charDelta > 0 ? `+${row.charDelta}자` : `${row.charDelta}자`}
                        {row.charDeltaPercent !== null &&
                          ` (${row.charDeltaPercent > 0 ? '+' : ''}${row.charDeltaPercent}%)`}
                      </span>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1">
                      {row.newKeywords.slice(0, 5).map((kw) => (
                        <span
                          key={kw}
                          className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700"
                        >
                          +{kw}
                        </span>
                      ))}
                      {row.newKeywords.length === 0 && (
                        <span className="text-slate-400">-</span>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setDetailStudent(row)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      상세 보기
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Side-by-side Detail Modal */}
      {detailStudent && firstForm && secondForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {detailStudent.student.grade}학년 {detailStudent.student.classNum}반{' '}
                  {detailStudent.student.number}번 {detailStudent.student.name} — 원문 시계열 비교
                </h3>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                  <span>{detailStudent.firstChars}자</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                  <strong className="text-indigo-700">{detailStudent.secondChars}자</strong>
                </p>
              </div>
              <button
                onClick={() => setDetailStudent(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid flex-1 gap-5 overflow-y-auto p-6 md:grid-cols-2">
              {/* First Eval */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-xs font-bold text-slate-500">기준 평가</p>
                <h4 className="mt-0.5 text-sm font-bold text-slate-900">
                  {firstForm.title}
                </h4>
                {detailStudent.firstSubmission ? (
                  <div className="mt-4 space-y-3">
                    {firstForm.questions.map((q, idx) => (
                      <div key={q.id}>
                        <p className="text-xs font-semibold text-slate-600">
                          Q{idx + 1}. {q.title.replace(/^\d+\.\s*/, '')}
                        </p>
                        <p className="mt-1 rounded-xl bg-white p-3 text-xs leading-relaxed text-slate-800 shadow-2xs">
                          {detailStudent.firstSubmission?.answers[q.id] || '(미작성)'}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-6 text-center text-xs text-slate-400">
                    제출 기록이 없습니다.
                  </p>
                )}
              </div>

              {/* Second Eval */}
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/30 p-4">
                <p className="text-xs font-bold text-indigo-600">비교 평가</p>
                <h4 className="mt-0.5 text-sm font-bold text-slate-900">
                  {secondForm.title}
                </h4>
                {detailStudent.secondSubmission ? (
                  <div className="mt-4 space-y-3">
                    {secondForm.questions.map((q, idx) => (
                      <div key={q.id}>
                        <p className="text-xs font-semibold text-indigo-900/80">
                          Q{idx + 1}. {q.title.replace(/^\d+\.\s*/, '')}
                        </p>
                        <p className="mt-1 rounded-xl bg-white p-3 text-xs leading-relaxed text-slate-800 shadow-2xs">
                          {detailStudent.secondSubmission?.answers[q.id] || '(미작성)'}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-6 text-center text-xs text-slate-400">
                    제출 기록이 없습니다.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
