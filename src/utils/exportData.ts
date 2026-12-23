import * as XLSX from 'xlsx';
import { EvaluationForm, StudentComparison, Submission } from '../types';
import {
  analyzeClasses,
  analyzeQuestions,
  formatKoreanDate,
  isShortSubmission,
} from './analytics';

function safeFileName(title: string): string {
  return title.replace(/[\\/:*?"<>|]/g, '_').slice(0, 60);
}

export function exportToExcel(
  form: EvaluationForm,
  submissions: Submission[]
): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Responses
  const responseRows = submissions.map((s) => {
    const row: Record<string, string | number> = {
      학년: s.student.grade,
      반: s.student.classNum,
      번호: s.student.number,
      이름: s.student.name,
      총글자수: s.totalChars,
      기준충족여부: isShortSubmission(s, form) ? '기준 미달(짧은 응답)' : '충족',
      수정횟수: s.revisionCount,
      최종제출시각: formatKoreanDate(s.updatedAt),
    };
    form.questions.forEach((q, idx) => {
      const ans = (s.answers[q.id] || '').trim();
      row[`문항${idx + 1}: ${q.title}`] = ans;
      row[`문항${idx + 1}_글자수`] = ans.length;
    });
    return row;
  });

  const wsResponses = XLSX.utils.json_to_sheet(
    responseRows.length ? responseRows : [{ 안내: '제출된 응답이 없습니다.' }]
  );
  XLSX.utils.book_append_sheet(wb, wsResponses, '응답목록');

  // Sheet 2: Class Summary
  const classStats = analyzeClasses(submissions, form);
  const classRows = classStats.map((c) => ({
    학반: c.classLabel,
    제출인원: c.count,
    평균총글자수: c.avgChars,
    짧은응답인원: c.shortResponseCount,
  }));
  const wsClasses = XLSX.utils.json_to_sheet(
    classRows.length ? classRows : [{ 안내: '학반 통계 없음' }]
  );
  XLSX.utils.book_append_sheet(wb, wsClasses, '학반별요약');

  // Sheet 3: Question Stats
  const qStats = analyzeQuestions(submissions, form);
  const qRows = qStats.map((q, idx) => ({
    번호: idx + 1,
    문항: q.title,
    최소글자수기준: q.minLength,
    평균글자수: q.avgChars,
    최소글자수: q.minChars,
    최대글자수: q.maxChars,
    기준미달인원: q.shortCount,
  }));
  const wsQuestions = XLSX.utils.json_to_sheet(qRows);
  XLSX.utils.book_append_sheet(wb, wsQuestions, '문항별통계');

  XLSX.writeFile(wb, `${safeFileName(form.title)}_분석결과.xlsx`);
}

export function exportToCsv(
  form: EvaluationForm,
  submissions: Submission[]
): void {
  const headers = [
    '학년',
    '반',
    '번호',
    '이름',
    '총글자수',
    '기준충족여부',
    '수정횟수',
    '최종제출시각',
    ...form.questions.map((q, idx) => `문항${idx + 1}_${q.title}`),
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCsv).join(','),
    ...submissions.map((s) =>
      [
        s.student.grade,
        s.student.classNum,
        s.student.number,
        s.student.name,
        s.totalChars,
        isShortSubmission(s, form) ? '기준미달' : '충족',
        s.revisionCount,
        formatKoreanDate(s.updatedAt),
        ...form.questions.map((q) => (s.answers[q.id] || '').trim()),
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  // UTF-8 BOM for Microsoft Excel Korean support
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeFileName(form.title)}_응답목록.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportComparisonToExcel(
  firstForm: EvaluationForm,
  secondForm: EvaluationForm,
  comparisons: StudentComparison[]
): void {
  const wb = XLSX.utils.book_new();
  const rows = comparisons.map((c) => ({
    학년: c.student.grade,
    반: c.student.classNum,
    번호: c.student.number,
    이름: c.student.name,
    비교상태:
      c.status === 'both'
        ? '양쪽 제출'
        : c.status === 'only-first'
        ? '기준 평가만 제출'
        : '비교 평가만 제출',
    [`기준(${firstForm.title.slice(0, 12)})_글자수`]: c.firstChars,
    [`비교(${secondForm.title.slice(0, 12)})_글자수`]: c.secondChars,
    글자수변화: c.charDelta,
    변화율: c.charDeltaPercent !== null ? `${c.charDeltaPercent}%` : '-',
    기준주요키워드: c.firstKeywords.join(', '),
    비교주요키워드: c.secondKeywords.join(', '),
    새롭게등장한키워드: c.newKeywords.join(', '),
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, '시계열비교');
  XLSX.writeFile(wb, `시계열변화비교_${Date.now()}.xlsx`);
}
