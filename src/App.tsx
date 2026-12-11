import { useEffect, useState, type ReactNode } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import ProjectsPage from './pages/ProjectsPage';
import MonthViewPage from './pages/MonthViewPage';
import SettingsProfilePage from './pages/SettingsProfilePage';
import SettingsCustomFieldsPage from './pages/SettingsCustomFieldsPage';
import SettingsIntegrationsPage from './pages/SettingsIntegrationsPage';
import OAuthConsentPage from './pages/OAuthConsentPage';
import LandingPage from './pages/LandingPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import TermsOfServicePage from './pages/TermsOfServicePage';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { TasksProvider, useTasksContext } from './contexts/TasksContext';
import { ProjectsProvider, useProjectsContext } from './contexts/ProjectsContext';
import { CustomFieldDefinitionsProvider, useCustomFieldDefinitionsContext } from './contexts/CustomFieldDefinitionsContext';
import { useLoading } from './contexts/LoadingContext';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { errorMessage } from "./services/gatewayError";
import { QueryClientProvider } from '@tanstack/react-query';
import { createAppQueryClient } from './taskOperations/queryClient';

const CONSENT_RESUME_KEY = 'klip:oauth_consent_query';

const BootstrapGate = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated } = useAuth();
  const { fetchProjects } = useProjectsContext();
  const { fetchTasks } = useTasksContext();
  const { fetchCustomFieldDefinitions } = useCustomFieldDefinitionsContext();
  const { setLoading } = useLoading();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setIsReady(false);
      return;
    }

    let isMounted = true;
    setLoading(true, 'bootstrap');

    void (async () => {
      const results = await Promise.allSettled([
        fetchProjects(),
        fetchTasks(),
        fetchCustomFieldDefinitions(),
      ]);
      const failedResult = results.find((result) => result.status === 'rejected');

      if (failedResult?.status === 'rejected') {
        const error = failedResult.reason as any;
        toast.error(errorMessage(error, 'Erro ao carregar dados iniciais'));
      }

      if (isMounted) {
        setIsReady(true);
      }
      setLoading(false, 'bootstrap');
    })();

    return () => {
      isMounted = false;
      setLoading(false, 'bootstrap');
    };
  }, [fetchCustomFieldDefinitions, fetchProjects, fetchTasks, isAuthenticated, setLoading]);

  if (!isReady) {
    return null;
  }

  return <>{children}</>;
};

const AuthenticatedApp = () => {
  const { isAuthenticated, loading, login } = useAuth();
  const { setLoading } = useLoading();

  useEffect(() => {
    setLoading(loading, 'auth');
  }, [loading, setLoading]);

  // O login do Auth0 volta para a raiz e perde a query: guarda o pedido de consentimento do conector
  // MCP antes de redirecionar e retoma depois de autenticar.
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated && location.pathname === '/oauth/consent') {
      sessionStorage.setItem(CONSENT_RESUME_KEY, location.search);
    } else if (isAuthenticated && location.pathname !== '/oauth/consent') {
      const saved = sessionStorage.getItem(CONSENT_RESUME_KEY);
      if (saved) {
        sessionStorage.removeItem(CONSENT_RESUME_KEY);
        navigate(`/oauth/consent${saved}`, { replace: true });
      }
    }
  }, [loading, isAuthenticated, location.pathname, location.search, navigate]);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      login();
    }
  }, [loading, isAuthenticated, login]);

  if (!isAuthenticated) {
    return null; // vai redirecionar via login()
  }

  return (
    <BootstrapGate>
      <Routes>
        <Route
          path="/"
          element={
            <Layout>
              <HomePage />
            </Layout>
          }
        />
        <Route
          path="/calendar"
          element={
            <Layout>
              <MonthViewPage />
            </Layout>
          }
        />
        <Route
          path="/week"
          element={
            <Layout>
              <MonthViewPage />
            </Layout>
          }
        />
        <Route
          path="/project/:projectId"
          element={
            <Layout>
              <ProjectsPage />
            </Layout>
          }
        />
        <Route path="/oauth/consent" element={<OAuthConsentPage />} />
        <Route
          path="/settings"
          element={
            <Layout>
              <SettingsProfilePage />
            </Layout>
          }
        />
        <Route
          path="/settings/profile"
          element={
            <Layout>
              <SettingsProfilePage />
            </Layout>
          }
        />
        <Route
          path="/settings/custom-fields"
          element={
            <Layout>
              <SettingsCustomFieldsPage />
            </Layout>
          }
        />
        <Route
          path="/settings/integrations"
          element={
            <Layout>
              <SettingsIntegrationsPage />
            </Layout>
          }
        />
        <Route
          path="*"
          element={
            <div className="flex min-h-screen items-center justify-center px-4">
              <div className="surface-panel max-w-md rounded-2xl bg-[var(--bg-panel)] p-8 text-center">
                <h1 className="text-5xl font-bold text-[var(--text-primary)]">404</h1>
                <p className="mt-2 text-sm text-[var(--text-muted)]">Página não encontrada.</p>
                <a
                  href="/"
                  className="mt-5 inline-flex items-center justify-center rounded-xl bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-strong)]"
                >
                  Voltar para a home
                </a>
              </div>
            </div>
          }
        />
      </Routes>
    </BootstrapGate>
  );
};

const AppRoutes = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return null;
  }

  return (
    <Routes>
      {/* Public Legal Routes & Aliases (accessible in both unauthenticated and authenticated states) */}
      <Route path="/privacy" element={<PrivacyPolicyPage />} />
      <Route path="/terms" element={<TermsOfServicePage />} />
      <Route path="/politica-de-privacidade" element={<Navigate to="/privacy" replace />} />
      <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
      <Route path="/termos-de-uso" element={<Navigate to="/terms" replace />} />
      <Route path="/terms-of-service" element={<Navigate to="/terms" replace />} />

      {/* Unauthenticated Landing vs Authenticated Dashboard App */}
      {!isAuthenticated && <Route path="/" element={<LandingPage />} />}
      <Route path="*" element={<AuthenticatedApp />} />
    </Routes>
  );
};

const queryClient = createAppQueryClient();

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <Analytics />
      <SpeedInsights />
      <AuthProvider>
        <Router>
          <ProjectsProvider>
            <TasksProvider>
              <CustomFieldDefinitionsProvider>
                <AppRoutes />
              </CustomFieldDefinitionsProvider>
            </TasksProvider>
          </ProjectsProvider>
        </Router>
      </AuthProvider>
    </QueryClientProvider>
  )
}

export default App

