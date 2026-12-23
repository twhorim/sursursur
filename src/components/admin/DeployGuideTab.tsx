import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Globe,
  PlugZap,
  Rocket,
  Terminal,
  AlertCircle,
} from 'lucide-react';
import codeGsRaw from '../../../google-apps-script/Code.gs?raw';
import {
  getSettings,
  saveSettings,
  testAppsScriptConnection,
} from '../../services/storage';

interface DeployGuideTabProps {
  onSettingsChanged: () => Promise<void>;
}

const CHECKLIST_KEY = 'self_eval_deploy_checklist_v1';

interface CodeBlockProps {
  title: string;
  language?: string;
  code: string;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  downloadFileName?: string;
}

const CodeBlock: React.FC<CodeBlockProps> = ({
  title,
  language = 'text',
  code,
  collapsible = false,
  defaultCollapsed = false,
  downloadFileName,
}) => {
  const [copied, setCopied] = useState(false);
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt('아래 코드를 복사해 주세요:', code);
    }
  };

  const handleDownload = () => {
    if (!downloadFileName) return;
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = downloadFileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-slate-100 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Code2 className="h-4 w-4 text-indigo-400" />
          <span className="text-xs font-semibold text-slate-200">{title}</span>
          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-400">
            {language}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {downloadFileName && (
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              파일 저장
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold transition cursor-pointer ${
              copied
                ? 'bg-emerald-600 text-white'
                : 'bg-indigo-600 text-white hover:bg-indigo-500'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                복사 완료!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                코드 복사
              </>
            )}
          </button>
          {collapsible && (
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-xs text-slate-300 hover:bg-slate-700 cursor-pointer"
            >
              {collapsed ? (
                <>
                  펼치기 <ChevronDown className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  접기 <ChevronUp className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {!collapsed && (
        <pre className="max-h-96 overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
          <code>{code}</code>
        </pre>
      )}
    </div>
  );
};

export const DeployGuideTab: React.FC<DeployGuideTabProps> = ({
  onSettingsChanged,
}) => {
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(CHECKLIST_KEY) || '{}');
    } catch {
      return {};
    }
  });
  const [scriptUrl, setScriptUrl] = useState<string>(
    () => getSettings().appsScriptUrl || ''
  );
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [hostPlatform, setHostPlatform] = useState<'vercel' | 'github'>('vercel');

  useEffect(() => {
    localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checkedSteps));
  }, [checkedSteps]);

  const toggleStep = (id: string) => {
    setCheckedSteps((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const stepIds = ['s1-sheet', 's2-script', 's3-deploy-gas', 's4-connect', 's5-web'];
  const completedCount = stepIds.filter((id) => checkedSteps[id]).length;
  const progressPct = Math.round((completedCount / stepIds.length) * 100);

  const handleTestAndSave = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await testAppsScriptConnection(scriptUrl);
    setTestResult(res);
    setTesting(false);
    if (res.ok) {
      const current = getSettings();
      saveSettings({
        ...current,
        mode: 'sheets',
        appsScriptUrl: scriptUrl.trim(),
      });
      setCheckedSteps((prev) => ({ ...prev, 's4-connect': true }));
      await onSettingsChanged();
    }
  };

  const envSnippet = `# Vercel 환경변수 또는 프로젝트 루트 .env 파일에 추가
VITE_APPS_SCRIPT_URL=${scriptUrl.trim() || 'https://script.google.com/macros/s/여기에_웹앱_URL_붙여넣기/exec'}`;

  const vercelCommands = `# 1. GitHub 저장소에 프로젝트 올리기 (최초 1회)
git init
git add .
git commit -m "학생 자기평가서 플랫폼 초기 배포"
git branch -M main
git remote add origin https://github.com/내아이디/student-self-eval.git
git push -u origin main

# 2. 이후 https://vercel.com 에서 GitHub 저장소 연결 후
#    Environment Variables에 VITE_APPS_SCRIPT_URL 등록 → Deploy 클릭!`;

  const ghPagesCommands = `# 1. .env 파일에 VITE_APPS_SCRIPT_URL을 저장한 뒤 프로덕션 빌드 실행
npm run build

# 2. 생성된 dist 폴더를 GitHub Pages로 배포 (gh-pages 패키지 활용)
npx gh-pages -d dist`;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header + Progress */}
      <section className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-200">
              <Rocket className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                온라인 배포 & Google Sheets 연동 가이드
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                아래 3단계를 순서대로 따라 하시면 서버 비용 0원으로 학생들에게 바로 링크·QR코드를 배포할 수 있습니다.
              </p>
            </div>
          </div>

          <div className="shrink-0 rounded-xl bg-indigo-50 px-4 py-2.5 text-right">
            <p className="text-[11px] font-semibold text-indigo-600">배포 진행률</p>
            <p className="text-lg font-bold text-indigo-900">
              {completedCount} / {stepIds.length} 완료 ({progressPct}%)
            </p>
          </div>
        </div>

        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </section>

      {/* STEP 1: Google Sheets & Apps Script */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
            1
          </span>
          <h3 className="text-base font-bold text-slate-900">
            Google 스프레드시트 백엔드 만들기 (Apps Script)
          </h3>
        </div>

        <div className="mt-4 space-y-2.5">
          <label className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={Boolean(checkedSteps['s1-sheet'])}
              onChange={() => toggleStep('s1-sheet')}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <div className="text-xs leading-relaxed text-slate-700">
              <strong className="text-slate-900">1-1. 새 Google 스프레드시트 생성</strong>
              <p className="mt-0.5 text-slate-500">
                구글 드라이브에서 새 스프레드시트를 만들고(예: <em>2026 자기평가서 DB</em>), 상단 메뉴에서{' '}
                <strong>[확장 프로그램] → [Apps Script]</strong>를 엽니다.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={Boolean(checkedSteps['s2-script'])}
              onChange={() => toggleStep('s2-script')}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <div className="text-xs leading-relaxed text-slate-700">
              <strong className="text-slate-900">
                1-2. 아래 Code.gs 전체 코드를 복사해 붙여넣고 초기화 실행
              </strong>
              <p className="mt-0.5 text-slate-500">
                기존 코드를 지우고 아래 코드를 붙여넣은 뒤 저장(Ctrl+S)합니다. 상단 함수 목록에서{' '}
                <code className="rounded bg-slate-200/80 px-1 py-0.5 font-mono text-slate-800">
                  setupSheetsAndPassword
                </code>
                를 선택해 1회 실행(권한 승인)합니다. 비밀번호는 좌측 톱니바퀴(프로젝트 설정) →{' '}
                <strong>스크립트 속성</strong>의{' '}
                <code className="rounded bg-slate-200/80 px-1 py-0.5 font-mono text-slate-800">
                  ADMIN_PASSWORD
                </code>
                에서 언제든 바꿀 수 있습니다.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 cursor-pointer hover:bg-slate-50">
            <input
              type="checkbox"
              checked={Boolean(checkedSteps['s3-deploy-gas'])}
              onChange={() => toggleStep('s3-deploy-gas')}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <div className="text-xs leading-relaxed text-slate-700">
              <strong className="text-slate-900">1-3. 웹 앱으로 배포하고 URL 복사</strong>
              <p className="mt-0.5 text-slate-500">
                우측 상단 <strong>[배포] → [새 배포] → 유형: 웹 앱</strong> 선택 후,{' '}
                <strong>다음 사용자 권한으로 실행: 나</strong> /{' '}
                <strong>액세스 권한이 있는 사용자: 모든 사용자</strong>로 배포합니다. 발급된{' '}
                <code className="rounded bg-slate-200/80 px-1 py-0.5 font-mono text-slate-800">
                  .../exec
                </code>{' '}
                URL을 복사합니다.
              </p>
            </div>
          </label>
        </div>

        <div className="mt-4">
          <CodeBlock
            title="google-apps-script/Code.gs (전체 코드)"
            language="javascript"
            code={codeGsRaw}
            collapsible
            defaultCollapsed={false}
            downloadFileName="Code.gs"
          />
        </div>
      </section>

      {/* STEP 2: Connect & Test */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
            2
          </span>
          <h3 className="text-base font-bold text-slate-900">
            발급받은 웹 앱 URL 연결 및 실시간 테스트
          </h3>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          1단계에서 복사한 Apps Script 웹 앱 URL을 아래에 붙여넣고 연결 테스트를 누르면
          즉시 Google Sheets 연동 모드로 전환됩니다.
        </p>

        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <input
            type="url"
            value={scriptUrl}
            onChange={(e) => setScriptUrl(e.target.value)}
            placeholder="https://script.google.com/macros/s/.../exec"
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
          />
          <button
            type="button"
            disabled={testing}
            onClick={handleTestAndSave}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            <PlugZap className="h-4 w-4" />
            {testing ? '연결 확인 중...' : '연결 테스트 및 적용'}
          </button>
        </div>

        {testResult && (
          <div
            className={`mt-3 flex items-start gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
              testResult.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-700'
            }`}
          >
            {testResult.ok ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>{testResult.message}</span>
          </div>
        )}
      </section>

      {/* STEP 3: Free Web Hosting */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
              3
            </span>
            <h3 className="text-base font-bold text-slate-900">
              무료 웹 호스팅 배포 (학생 접속 링크 발급)
            </h3>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setHostPlatform('vercel')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                hostPlatform === 'vercel'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              Vercel (추천)
            </button>
            <button
              type="button"
              onClick={() => setHostPlatform('github')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                hostPlatform === 'github'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Terminal className="h-3.5 w-3.5" />
              GitHub Pages
            </button>
          </div>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
          학생들이 별도 설정 없이 링크만 눌러 바로 구글 시트에 제출할 수 있도록, 아래{' '}
          <strong>환경변수 코드</strong>를 배포 설정(또는 프로젝트 루트 <code>.env</code> 파일)에
          복사해 넣어주세요.
        </p>

        <div className="mt-4 space-y-4">
          <CodeBlock
            title=".env (환경변수 설정 — 2단계 URL 자동 반영)"
            language="env"
            code={envSnippet}
            downloadFileName=".env"
          />

          {hostPlatform === 'vercel' ? (
            <div className="space-y-3">
              <ol className="list-inside list-decimal space-y-1.5 rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
                <li>
                  아래 명령어로 프로젝트 폴더를 본인의 GitHub 저장소에 올립니다.
                </li>
                <li>
                  <a
                    href="https://vercel.com/new"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 font-semibold text-indigo-600 underline hover:text-indigo-800"
                  >
                    vercel.com/new <ExternalLink className="h-3 w-3" />
                  </a>
                  에 GitHub 계정으로 로그인하고 방금 올린 저장소를 Import 합니다.
                </li>
                <li>
                  <strong>Environment Variables</strong> 항목에{' '}
                  <code className="rounded bg-slate-200 px-1 py-0.5 font-mono">
                    VITE_APPS_SCRIPT_URL
                  </code>
                  과 2단계 웹 앱 URL을 입력한 뒤 <strong>Deploy</strong>를 누르면 배포 완료!
                </li>
              </ol>

              <CodeBlock
                title="GitHub 업로드 및 Vercel 배포 명령어"
                language="bash"
                code={vercelCommands}
              />
            </div>
          ) : (
            <div className="space-y-3">
              <ol className="list-inside list-decimal space-y-1.5 rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
                <li>
                  위의 <code>.env</code> 파일을 프로젝트 최상단 폴더에 저장합니다.
                </li>
                <li>
                  아래 명령어로 빌드 및 <code>gh-pages</code> 브랜치 배포를 실행합니다.
                </li>
                <li>
                  GitHub 저장소 <strong>Settings → Pages</strong>에서 Source를{' '}
                  <code>gh-pages</code> 브랜치로 지정하면{' '}
                  <code>https://내아이디.github.io/저장소명/</code> 주소가 활성화됩니다.
                </li>
              </ol>

              <CodeBlock
                title="GitHub Pages 빌드 & 배포 명령어"
                language="bash"
                code={ghPagesCommands}
              />
            </div>
          )}

          <label className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(checkedSteps['s5-web'])}
              onChange={() => toggleStep('s5-web')}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <span className="text-xs font-semibold text-indigo-900">
              웹 배포 완료! 이제 '평가서 관리' 탭에서 QR코드를 띄워 학생들에게 공유할 수 있습니다.
            </span>
          </label>
        </div>
      </section>
    </div>
  );
};
