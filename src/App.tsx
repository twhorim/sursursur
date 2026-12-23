import React, { useCallback, useEffect, useState } from 'react';
import { EvaluationForm, Submission } from './types';
import {
  deleteForm,
  deleteSubmission,
  getAdminSession,
  getSettings,
  listForms,
  listSubmissions,
  saveForm,
  setAdminSession,
} from './services/storage';
import { StudentHome } from './components/StudentHome';
import { StudentFormPage } from './components/StudentFormPage';
import { AdminLogin } from './components/admin/AdminLogin';
import { AdminDashboard } from './components/admin/AdminDashboard';

type RouteState =
  | { view: 'home' }
  | { view: 'form'; formId: string }
  | { view: 'admin' };

function parseHash(): RouteState {
  const hash = window.location.hash.replace(/^#/, '') || '/';
  if (hash.startsWith('/admin')) {
    return { view: 'admin' };
  }
  const formMatch = hash.match(/^\/form\/([^/?#]+)/);
  if (formMatch) {
    return { view: 'form', formId: decodeURIComponent(formMatch[1]) };
  }
  return { view: 'home' };
}

function navigateTo(hashPath: string) {
  window.location.hash = hashPath;
}

export const App: React.FC = () => {
  const [route, setRoute] = useState<RouteState>(() => parseHash());
  const [forms, setForms] = useState<EvaluationForm[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdminAuthed, setIsAdminAuthed] = useState<boolean>(() =>
    Boolean(getAdminSession())
  );
  const [settingsVersion, setSettingsVersion] = useState(0);

  const settings = getSettings();
  const isDemoMode = settings.mode === 'demo' || !settings.appsScriptUrl;

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const loadedForms = await listForms();
      setForms(loadedForms);
      if (getAdminSession() || getSettings().mode === 'demo') {
        const loadedSubs = await listSubmissions();
        setSubmissions(loadedSubs);
      }
    } catch (err) {
      console.error('데이터 로딩 오류:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, settingsVersion, isAdminAuthed]);

  const handleSaveForm = async (form: EvaluationForm) => {
    await saveForm(form);
    await loadData();
  };

  const handleDeleteForm = async (formId: string) => {
    await deleteForm(formId);
    await loadData();
  };

  const handleDeleteSubmission = async (submissionId: string) => {
    await deleteSubmission(submissionId);
    await loadData();
  };

  const handleRefreshAll = async () => {
    setSettingsVersion((v) => v + 1);
    await loadData();
  };

  if (route.view === 'admin') {
    if (!isAdminAuthed) {
      return (
        <AdminLogin
          isDemoMode={isDemoMode}
          demoPasswordHint={settings.demoPassword}
          onSuccess={() => setIsAdminAuthed(true)}
          onBack={() => navigateTo('/')}
        />
      );
    }

    return (
      <AdminDashboard
        forms={forms}
        submissions={submissions}
        isDemoMode={isDemoMode}
        loading={loading}
        onRefresh={handleRefreshAll}
        onSaveForm={handleSaveForm}
        onDeleteForm={handleDeleteForm}
        onDeleteSubmission={handleDeleteSubmission}
        onOpenStudentHome={() => navigateTo('/')}
        onOpenStudentForm={(formId) =>
          navigateTo(`/form/${encodeURIComponent(formId)}`)
        }
        onLogout={() => {
          setAdminSession(null);
          setIsAdminAuthed(false);
          navigateTo('/');
        }}
      />
    );
  }

  if (route.view === 'form') {
    const targetForm = forms.find((f) => f.id === route.formId);
    if (loading && !targetForm) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
          평가서를 불러오는 중입니다...
        </div>
      );
    }

    if (!targetForm) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
          <p className="text-base font-bold text-slate-800">
            요청하신 자기평가서를 찾을 수 없습니다.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            링크가 잘못되었거나 삭제된 평가서일 수 있습니다.
          </p>
          <button
            onClick={() => navigateTo('/')}
            className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            평가서 목록으로 이동
          </button>
        </div>
      );
    }

    return (
      <StudentFormPage
        form={targetForm}
        onBack={() => navigateTo('/')}
        onSubmitted={loadData}
      />
    );
  }

  return (
    <StudentHome
      forms={forms}
      loading={loading}
      isDemoMode={isDemoMode}
      onSelectForm={(formId) =>
        navigateTo(`/form/${encodeURIComponent(formId)}`)
      }
      onOpenAdmin={() => navigateTo('/admin')}
    />
  );
};

export default App;
