import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  RefreshCw,
  Save,
  Shield,
  Sparkles,
} from 'lucide-react';
import { AppSettings } from '../../types';
import {
  getSettings,
  resetDemoData,
  saveSettings,
} from '../../services/storage';

interface SettingsTabProps {
  onSettingsChanged: () => Promise<void>;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  onSettingsChanged,
}) => {
  const [settings, setSettings] = useState<AppSettings>(() => getSettings());
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (settings.mode === 'sheets' && !settings.appsScriptUrl.trim()) {
      alert('Google Sheets 연동 모드를 사용하려면 Apps Script 웹 앱 URL을 입력해 주세요.');
      return;
    }
    saveSettings({
      ...settings,
      appsScriptUrl: settings.appsScriptUrl.trim(),
    });
    setSavedNotice('설정이 저장되었습니다. 데이터를 다시 불러옵니다.');
    await onSettingsChanged();
    window.setTimeout(() => setSavedNotice(null), 2500);
  };

  const handleResetDemo = async () => {
    if (
      !window.confirm(
        '가상 학생 데이터(1차·2차 평가서 및 24명 샘플 응답)를 초기 상태로 복원할까요?'
      )
    ) {
      return;
    }
    resetDemoData();
    await onSettingsChanged();
    setSavedNotice('가상 학생 데이터가 초기 상태로 복원되었습니다.');
    window.setTimeout(() => setSavedNotice(null), 2500);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div>
          <h3 className="text-base font-bold text-slate-900">
            데이터 저장소 및 Google Sheets 연동 설정
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            가상 데이터로 먼저 테스트해 보신 뒤, Google Apps Script 웹 앱 URL을 입력하면
            실제 학급 운영용 Google Sheets 실시간 저장 모드로 즉시 전환할 수 있습니다.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setSettings((s) => ({ ...s, mode: 'demo' }))}
            className={`rounded-xl border p-4 text-left transition cursor-pointer ${
              settings.mode === 'demo'
                ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-100'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <span className="text-sm">가상 데이터 체험 모드</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              브라우저(localStorage)에 24명 가상 학생 데이터와 작성 내용을 저장합니다.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSettings((s) => ({ ...s, mode: 'sheets' }))}
            className={`rounded-xl border p-4 text-left transition cursor-pointer ${
              settings.mode === 'sheets'
                ? 'border-emerald-500 bg-emerald-50/60 ring-2 ring-emerald-100'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Database className="h-4 w-4 text-emerald-600" />
              <span className="text-sm">Google Sheets 실시간 연동</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              선생님 구글 스프레드시트(Apps Script)에 학생 응답을 실시간으로 수집합니다.
            </p>
          </button>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Google Apps Script 웹 앱 URL
          </label>
          <input
            type="url"
            value={settings.appsScriptUrl}
            onChange={(e) =>
              setSettings((s) => ({ ...s, appsScriptUrl: e.target.value }))
            }
            placeholder="https://script.google.com/macros/s/.../exec"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
          />
          <p className="mt-1.5 text-[11px] text-slate-400">
            프로젝트 폴더의 <code>google-apps-script/Code.gs</code>를 구글 시트에 붙여넣고
            웹 앱으로 배포한 URL을 입력해 주세요.
          </p>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <Shield className="h-4 w-4 text-indigo-500" />
            체험 모드 관리자 비밀번호
          </div>
          <input
            type="text"
            value={settings.demoPassword}
            onChange={(e) =>
              setSettings((s) => ({ ...s, demoPassword: e.target.value }))
            }
            className="mt-2 w-full max-w-xs rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm outline-none focus:border-indigo-400 focus:bg-white"
          />
          <p className="mt-1 text-[11px] text-slate-400">
            Google Sheets 연동 모드에서는 Apps Script의{' '}
            <code>ADMIN_PASSWORD</code> 스크립트 속성에서 서버 측 검증이 이루어집니다.
          </p>
        </div>

        {savedNotice && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            {savedNotice}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={handleResetDemo}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            가상 데이터 초기화
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            설정 저장
          </button>
        </div>
      </form>
    </div>
  );
};
