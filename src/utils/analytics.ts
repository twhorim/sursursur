import {
  ClassStat,
  EvaluationForm,
  KeywordStat,
  QuestionStat,
  StudentComparison,
  Submission,
} from '../types';

// Common Korean particles & endings to strip from token tails
const KOREAN_SUFFIXES = [
  '에서는',
  '에서도',
  '에게는',
  '으로도',
  '으로는',
  '이라는',
  '이라고',
  '하면서',
  '하는데',
  '하지만',
  '하도록',
  '하거나',
  '하였다',
  '습니다',
  '합니다',
  '입니다',
  '에서는',
  '에서',
  '에게',
  '으로',
  '까지',
  '부터',
  '처럼',
  '보다',
  '마다',
  '밖에',
  '하고',
  '하며',
  '해서',
  '하여',
  '하는',
  '했던',
  '했다',
  '됐다',
  '되는',
  '이다',
  '라는',
  '에는',
  '에도',
  '이나',
  '들과',
  '들을',
  '들이',
  '들의',
  '들은',
  '들도',
  '들에',
  '적인',
  '으로',
  '은',
  '는',
  '이',
  '가',
  '을',
  '를',
  '에',
  '의',
  '로',
  '와',
  '과',
  '도',
  '만',
  '들',
];

const STOPWORDS = new Set([
  '이번',
  '단원',
  '가장',
  '기억',
  '남는',
  '남았',
  '남습',
  '이유',
  '통해',
  '위해',
  '대한',
  '대해',
  '과정',
  '부분',
  '내용',
  '정도',
  '처음',
  '다음',
  '때문',
  '것을',
  '것이',
  '것은',
  '있는',
  '없는',
  '있었',
  '없었',
  '많이',
  '조금',
  '매우',
  '정말',
  '항상',
  '계속',
  '함께',
  '서로',
  '직접',
  '스스로',
  '우리',
  '그냥',
  '좀',
  '더',
  '잘',
  '못',
  '안',
  '때',
  '점',
  '수',
  '것',
  '등',
  '및',
  '중',
  '후',
  '전',
  '내',
  '제',
  '나',
  '저',
  '한',
  '두',
  '세',
  '여러',
  '가지',
  '모든',
  '다른',
  '같은',
  '이런',
  '그런',
  '어떤',
  '어떻게',
  '무엇',
  '있다',
  '없다',
  '하다',
  '되다',
  '같다',
  '싶다',
  '좋았',
  '좋아',
  '아쉬',
  '어려',
  '힘들',
  '배웠',
  '배운',
  '느꼈',
  '느낀',
  '알게',
  '생각',
  '활동',
  '수업',
  '프로젝트',
  '평가',
  '자기',
  '작성',
  '진행',
  '담당',
  '맡아',
  '맡았',
  '만들',
  '사용',
  '활용',
  '경우',
  '이상',
  '이하',
  '하나',
  '위주',
  '중심',
  '방식',
  '방법',
  '부분',
  '전체',
  '처음',
  '마지막',
  '끝까지',
  '앞으로',
  '이번에',
  '다음엔',
  '1차',
  '2차',
  '때보다',
  '비교',
]);

// Normalize closely related surface forms to clean display terms
const NORMALIZE_MAP: Record<string, string> = {
  모둠원: '모둠',
  모둠별: '모둠',
  발표자: '발표',
  발표력: '발표',
  토론할: '토론',
  토의: '토론',
  질의응답: '질문',
  질문지: '질문',
  자료들: '자료',
  근거들: '근거',
  통계청: '통계',
  슬라이: '슬라이드',
  시간을: '시간관리',
  시간: '시간관리',
  관리: '시간관리',
  협업한: '협업',
  팀워크: '협업',
  소통하: '소통',
  피드백: '피드백',
  자신감: '자신감',
  시각화: '시각화',
  복습: '복습',
  예습: '예습',
  인터뷰: '인터뷰',
  설문: '설문조사',
  출처: '출처확인',
  논리적: '논리',
  비판적: '비평',
  비평적: '비평',
  비평문: '비평',
  반박: '반론',
  예상: '예상반론',
  경청하: '경청',
  개요표: '개요',
  퇴고: '퇴고',
  리허설: '발표연습',
  연습: '발표연습',
  설득력: '설득',
  집중도: '집중',
  집중력: '집중',
  책임감: '책임감',
  리더십: '리더십',
  갈등: '갈등해결',
  조율: '의견조율',
  합의: '의견조율',
};

function stripSuffix(token: string): string {
  let current = token;
  for (let pass = 0; pass < 2; pass++) {
    let changed = false;
    for (const suffix of KOREAN_SUFFIXES) {
      if (current.length > suffix.length + 1 && current.endsWith(suffix)) {
        current = current.slice(0, -suffix.length);
        changed = true;
        break;
      }
    }
    if (!changed) break;
  }
  return current;
}

export function extractKoreanKeywords(text: string): string[] {
  if (!text) return [];

  // Keep Korean syllables, ASCII letters, numbers, and spaces
  const cleaned = text.replace(/[^가-힣a-zA-Z0-9\s]/g, ' ');
  const rawTokens = cleaned.split(/\s+/).filter(Boolean);

  const keywords: string[] = [];

  for (const raw of rawTokens) {
    // Skip pure numbers
    if (/^\d+$/.test(raw)) continue;

    let token = raw;
    if (/[가-힣]/.test(token)) {
      token = stripSuffix(token);
    } else {
      token = token.toUpperCase();
    }

    if (token.length < 2) continue;

    // Apply normalization map
    if (NORMALIZE_MAP[token]) {
      token = NORMALIZE_MAP[token];
    }

    if (STOPWORDS.has(token)) continue;
    // Skip verb/adjective stems ending with common inflection tails
    if (/(했|됐|였|겠|았|었|랍|습|합|됩|입)$/.test(token)) continue;

    keywords.push(token);
  }

  return keywords;
}

export function isShortSubmission(
  submission: Submission,
  form: EvaluationForm
): boolean {
  for (const q of form.questions) {
    if (!q.required && q.minLength <= 0) continue;
    const len = (submission.answers[q.id] || '').trim().length;
    if (len < q.minLength) {
      return true;
    }
  }
  return false;
}

export function getShortQuestionsForSubmission(
  submission: Submission,
  form: EvaluationForm
): string[] {
  const shortIds: string[] = [];
  for (const q of form.questions) {
    if (q.minLength <= 0) continue;
    const len = (submission.answers[q.id] || '').trim().length;
    if (len < q.minLength) {
      shortIds.push(q.id);
    }
  }
  return shortIds;
}

export function analyzeKeywords(
  submissions: Submission[],
  questionId?: string,
  topN = 36
): KeywordStat[] {
  const countMap = new Map<string, number>();
  const studentSetMap = new Map<string, Set<string>>();

  for (const sub of submissions) {
    const text = questionId
      ? sub.answers[questionId] || ''
      : Object.values(sub.answers).join(' ');
    const tokens = extractKoreanKeywords(text);

    for (const token of tokens) {
      countMap.set(token, (countMap.get(token) || 0) + 1);
      if (!studentSetMap.has(token)) {
        studentSetMap.set(token, new Set());
      }
      studentSetMap.get(token)!.add(sub.studentKey);
    }
  }

  return Array.from(countMap.entries())
    .map(([word, count]) => {
      const keys = Array.from(studentSetMap.get(word) || []);
      return {
        word,
        count,
        studentCount: keys.length,
        studentKeys: keys,
      };
    })
    .filter((item) => item.count >= 2 || submissions.length <= 5)
    .sort((a, b) => b.count - a.count || b.studentCount - a.studentCount)
    .slice(0, topN);
}

export function analyzeClasses(
  submissions: Submission[],
  form: EvaluationForm
): ClassStat[] {
  const groups = new Map<string, Submission[]>();

  for (const sub of submissions) {
    const key = `${sub.student.grade}-${sub.student.classNum}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(sub);
  }

  return Array.from(groups.entries())
    .map(([key, subs]) => {
      const [grade, classNum] = key.split('-');
      const total = subs.reduce((sum, s) => sum + s.totalChars, 0);
      const shortCount = subs.filter((s) => isShortSubmission(s, form)).length;
      return {
        classLabel: `${grade}학년 ${classNum}반`,
        grade,
        classNum,
        count: subs.length,
        avgChars: subs.length ? Math.round(total / subs.length) : 0,
        shortResponseCount: shortCount,
      };
    })
    .sort(
      (a, b) =>
        Number(a.grade) - Number(b.grade) ||
        Number(a.classNum) - Number(b.classNum)
    );
}

export function analyzeQuestions(
  submissions: Submission[],
  form: EvaluationForm
): QuestionStat[] {
  return form.questions.map((q) => {
    const lengths = submissions.map((s) => (s.answers[q.id] || '').trim().length);
    const nonEmpty = lengths.filter((l) => l > 0);
    const total = lengths.reduce((sum, l) => sum + l, 0);
    const shortCount = lengths.filter((l) => q.minLength > 0 && l < q.minLength).length;

    return {
      questionId: q.id,
      title: q.title,
      minLength: q.minLength,
      responseCount: nonEmpty.length,
      avgChars: submissions.length ? Math.round(total / submissions.length) : 0,
      minChars: lengths.length ? Math.min(...lengths) : 0,
      maxChars: lengths.length ? Math.max(...lengths) : 0,
      shortCount,
    };
  });
}

function getTopKeywordsForText(text: string, limit = 6): string[] {
  const tokens = extractKoreanKeywords(text);
  const map = new Map<string, number>();
  for (const t of tokens) {
    map.set(t, (map.get(t) || 0) + 1);
  }
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([w]) => w);
}

export function compareEvaluations(
  firstSubs: Submission[],
  secondSubs: Submission[]
): StudentComparison[] {
  const firstMap = new Map<string, Submission>();
  const secondMap = new Map<string, Submission>();

  for (const s of firstSubs) firstMap.set(s.studentKey, s);
  for (const s of secondSubs) secondMap.set(s.studentKey, s);

  const allKeys = new Set<string>([...firstMap.keys(), ...secondMap.keys()]);
  const comparisons: StudentComparison[] = [];

  for (const key of allKeys) {
    const first = firstMap.get(key);
    const second = secondMap.get(key);
    const student = (second || first)!.student;

    const firstChars = first ? first.totalChars : 0;
    const secondChars = second ? second.totalChars : 0;
    const charDelta = secondChars - firstChars;
    const charDeltaPercent =
      first && second && firstChars > 0
        ? Math.round((charDelta / firstChars) * 100)
        : null;

    const firstKeywords = first
      ? getTopKeywordsForText(Object.values(first.answers).join(' '), 7)
      : [];
    const secondKeywords = second
      ? getTopKeywordsForText(Object.values(second.answers).join(' '), 7)
      : [];

    const firstSet = new Set(firstKeywords);
    const newKeywords = secondKeywords.filter((k) => !firstSet.has(k));
    const retainedKeywords = secondKeywords.filter((k) => firstSet.has(k));

    const status =
      first && second ? 'both' : first ? 'only-first' : 'only-second';

    comparisons.push({
      studentKey: key,
      student,
      firstSubmission: first,
      secondSubmission: second,
      firstChars,
      secondChars,
      charDelta,
      charDeltaPercent,
      firstKeywords,
      secondKeywords,
      newKeywords,
      retainedKeywords,
      status,
    });
  }

  return comparisons.sort((a, b) => {
    const gDiff = Number(a.student.grade) - Number(b.student.grade);
    if (gDiff !== 0) return gDiff;
    const cDiff = Number(a.student.classNum) - Number(b.student.classNum);
    if (cDiff !== 0) return cDiff;
    return Number(a.student.number) - Number(b.student.number);
  });
}

export function formatKoreanDate(iso: string): string {
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return iso;
  }
}
