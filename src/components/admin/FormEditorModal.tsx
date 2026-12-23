import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { EvaluationForm, Question } from '../../types';
import { FORM_TEMPLATES } from '../../data/templates';

interface FormEditorModalProps {
  initialForm?: EvaluationForm | null;
  onSave: (form: EvaluationForm) => Promise<void>;
  onClose: () => void;
}

function makeEmptyQuestion(idx: number): Question {
  return {
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: `${idx + 1}. `,
    description: '',
    inputType: 'long',
    required: true,
    minLength: 30,
    placeholder: '구체적인 사례를 포함해 작성해 주세요.',
  };
}

export const FormEditorModal: React.FC<FormEditorModalProps> = ({
  initialForm,
  onSave,
  onClose,
}) => {
  const isEdit = Boolean(initialForm);
  const [title, setTitle] = useState(initialForm?.title || '');
  const [subtitle, setSubtitle] = useState(initialForm?.subtitle || '');
  const [subject, setSubject] = useState(initialForm?.subject || '');
  const [description, setDescription] = useState(initialForm?.description || '');
  const [isOpen, setIsOpen] = useState(initialForm?.isOpen ?? true);
  const [questions, setQuestions] = useState<Question[]>(
    initialForm?.questions?.length
      ? initialForm.questions
      : [makeEmptyQuestion(0)]
  );
  const [saving, setSaving] = useState(false);

  const applyTemplate = (tplId: string) => {
    const tpl = FORM_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    setTitle(tpl.name);
    setSubject(tpl.subject);
    setDescription(tpl.description);
    setQuestions(
      tpl.questions.map((q, idx) => ({
        ...q,
        id: `q-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        title: `${idx + 1}. ${q.title}`,
      }))
    );
  };

  const updateQuestion = (idx: number, patch: Partial<Question>) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, ...patch } : q))
    );
  };

  const moveQuestion = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= questions.length) return;
    setQuestions((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const removeQuestion = (idx: number) => {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('평가서 제목을 입력해 주세요.');
      return;
    }
    if (questions.some((q) => !q.title.trim())) {
      alert('비어 있는 문항 제목이 있습니다.');
      return;
    }

    setSaving(true);
    try {
      const form: EvaluationForm = {
        id:
          initialForm?.id ||
          `eval-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title: title.trim(),
        subtitle: subtitle.trim(),
        subject: subject.trim(),
        description: description.trim(),
        isOpen,
        createdAt: initialForm?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        questions,
      };
      await onSave(form);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h3 className="text-lg font-bold text-slate-900">
            {isEdit ? '자기평가서 수정' : '새 자기평가서 만들기'}
          </h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-6 overflow-y-auto px-6 py-5"
        >
          {/* Template quick-load */}
          {!isEdit && (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-800">
                <Sparkles className="h-4 w-4" />
                기본 템플릿으로 빠르게 시작하기
              </div>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                {FORM_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl.id)}
                    className="rounded-xl border border-indigo-200/80 bg-white p-3 text-left transition hover:border-indigo-400 hover:shadow-xs cursor-pointer"
                  >
                    <p className="text-xs font-bold text-slate-900">{tpl.name}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {tpl.category} · {tpl.questions.length}문항
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Basic info */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                평가서 제목 <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="예: 1학기 기말 수업 성찰 자기평가서"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                부제목 / 단원명
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="예: 2학년 국어 · 토론과 논증"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                교과 / 영역 태그
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="예: 국어, 통합사회, 모둠 프로젝트"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                학생 안내 문구
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="학생들이 평가서를 작성하기 전에 참고할 안내를 적어 주세요."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div className="sm:col-span-2 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-slate-800">학생 제출 허용</p>
                <p className="text-xs text-slate-500">
                  끄면 학생 화면에서 '제출 마감' 상태로 표시됩니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen((v) => !v)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition cursor-pointer ${
                  isOpen ? 'bg-indigo-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                    isOpen ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Questions */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900">
                서술형 문항 구성 ({questions.length}개)
              </h4>
              <button
                type="button"
                onClick={() =>
                  setQuestions((prev) => [...prev, makeEmptyQuestion(prev.length)])
                }
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                문항 추가
              </button>
            </div>

            <div className="space-y-3">
              {questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-indigo-700">
                      문항 {idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveQuestion(idx, -1)}
                        className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === questions.length - 1}
                        onClick={() => moveQuestion(idx, 1)}
                        className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={questions.length <= 1}
                        onClick={() => removeQuestion(idx)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={q.title}
                    onChange={(e) => updateQuestion(idx, { title: e.target.value })}
                    placeholder="질문 내용을 입력하세요"
                    className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-indigo-400"
                  />

                  <input
                    type="text"
                    value={q.description || ''}
                    onChange={(e) =>
                      updateQuestion(idx, { description: e.target.value })
                    }
                    placeholder="보조 설명 (선택 사항)"
                    className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 outline-none focus:border-indigo-400"
                  />

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                    <label className="flex items-center gap-1.5 font-medium text-slate-700">
                      형식
                      <select
                        value={q.inputType}
                        onChange={(e) =>
                          updateQuestion(idx, {
                            inputType: e.target.value as 'short' | 'long',
                          })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs outline-none"
                      >
                        <option value="long">장문 서술 (5줄)</option>
                        <option value="short">단답 서술 (3줄)</option>
                      </select>
                    </label>

                    <label className="flex items-center gap-1.5 font-medium text-slate-700">
                      최소 글자 수
                      <input
                        type="number"
                        min={0}
                        max={1000}
                        value={q.minLength}
                        onChange={(e) =>
                          updateQuestion(idx, {
                            minLength: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs outline-none"
                      />
                      자
                    </label>

                    <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={q.required}
                        onChange={(e) =>
                          updateQuestion(idx, { required: e.target.checked })
                        }
                        className="rounded border-slate-300 text-indigo-600"
                      />
                      필수 문항
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              {saving ? '저장 중...' : isEdit ? '수정 저장' : '평가서 생성'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
