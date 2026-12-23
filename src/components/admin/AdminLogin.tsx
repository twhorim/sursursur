import React, { useState } from 'react';
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { setAdminSession, verifyAdminPassword } from '../../services/storage';

interface AdminLoginProps {
  isDemoMode: boolean;
  demoPasswordHint: string;
  onSuccess: () => void;
  onBack: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({
  isDemoMode,
  demoPasswordHint,
  onSuccess,
  onBack,
}) => {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const ok = await verifyAdminPassword(password);
      if (ok) {
        setAdminSession(password);
        onSuccess();
      } else {
        setError('비밀번호가 일치하지 않습니다. 다시 확인해 주세요.');
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : '인증 중 오류가 발생했습니다.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition hover:text-slate-800 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          학생 화면으로 돌아가기
        </button>

        <div className="mt-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-200">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">교사 관리자 로그인</h1>
            <p className="text-xs text-slate-500">
              평가서 관리 및 학생 응답 분석 대시보드
            </p>
          </div>
        </div>

        {isDemoMode && (
          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-800">
            <p className="font-semibold">가상 데이터 체험 모드</p>
            <p className="mt-0.5">
              기본 관리자 비밀번호는{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono font-bold text-amber-950">
                {demoPasswordHint}
              </code>{' '}
              입니다.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              관리자 비밀번호
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="비밀번호를 입력하세요"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pr-4 pl-10 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !password}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            <Lock className="h-4 w-4" />
            {loading ? '확인 중...' : '관리자 대시보드 열기'}
          </button>
        </form>
      </div>
    </div>
  );
};
