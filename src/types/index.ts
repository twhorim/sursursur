export type QuestionInputType = 'short' | 'long';

export interface Question {
  id: string;
  title: string;
  description?: string;
  inputType: QuestionInputType;
  required: boolean;
  minLength: number;
  placeholder?: string;
}

export interface EvaluationForm {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
  subject?: string;
  isOpen: boolean;
  createdAt: string;
  updatedAt: string;
  questions: Question[];
}

export interface StudentIdentity {
  grade: string;
  classNum: string;
  number: string;
  name: string;
}

export interface Submission {
  id: string;
  formId: string;
  studentKey: string;
  student: StudentIdentity;
  answers: Record<string, string>;
  totalChars: number;
  submittedAt: string;
  updatedAt: string;
  revisionCount: number;
}

export interface FormTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  subject: string;
  questions: Omit<Question, 'id'>[];
}

export type AppMode = 'demo' | 'sheets';

export interface AppSettings {
  mode: AppMode;
  appsScriptUrl: string;
  demoPassword: string;
}

export interface KeywordStat {
  word: string;
  count: number;
  studentCount: number;
  studentKeys: string[];
}

export interface QuestionStat {
  questionId: string;
  title: string;
  minLength: number;
  responseCount: number;
  avgChars: number;
  minChars: number;
  maxChars: number;
  shortCount: number;
}

export interface ClassStat {
  classLabel: string;
  grade: string;
  classNum: string;
  count: number;
  avgChars: number;
  shortResponseCount: number;
}

export interface StudentComparison {
  studentKey: string;
  student: StudentIdentity;
  firstSubmission?: Submission;
  secondSubmission?: Submission;
  firstChars: number;
  secondChars: number;
  charDelta: number;
  charDeltaPercent: number | null;
  firstKeywords: string[];
  secondKeywords: string[];
  newKeywords: string[];
  retainedKeywords: string[];
  status: 'both' | 'only-first' | 'only-second';
}
