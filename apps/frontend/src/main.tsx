import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './core/theme/variables.css';

// Providers
import { QueryProvider } from './core/providers/QueryProvider';
import { AuthProvider } from './core/providers/AuthContext';
import { SyncProvider } from './core/sync/SyncEngine';
import { TourProvider } from './core/providers/TourProvider';

// Layout
import { ProtectedRoute, WaznLoadingScreen } from './components/layout/ProtectedRoute';

// Pages — authenticated
import { HomePage } from './pages/home';
import { PortfolioPage } from './pages/portfolio';
import ProfilePage from './pages/profile';
import AnalyticsPage from './pages/analytics';
import AiPage from './pages/ai';
import ResolutionsPage from './pages/resolutions';

// Pages — public & auth
import WelcomePage from './pages/welcome';
import OverviewPage from './pages/overview';
import TermsPage from './pages/terms';
import PrivacyPage from './pages/privacy';
import { LoginPage } from './pages/auth/login';
import { RegisterPage } from './pages/auth/register';
import AdminPage from './pages/admin';

import { ToastProvider } from './core/providers/ToastProvider';
import { ThemeProvider } from './core/providers/ThemeContext';

const App = () => (
  <BrowserRouter>
    <TourProvider>
      <Routes>
        {/* ── Public auth & legal routes ─────────────────────────── */}
        <Route path="/welcome"  element={<WelcomePage />} />
        <Route path="/overview" element={<OverviewPage />} />
        <Route path="/terms"    element={<TermsPage />} />
        <Route path="/privacy"  element={<PrivacyPage />} />
        <Route path="/login"    element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/preview/loader" element={<WaznLoadingScreen />} />
        <Route path="/dev/loader" element={<WaznLoadingScreen />} />

        {/* ── Admin console — self-contained Basic Auth, no session needed ──── */}
        <Route path="/admin/*" element={<AdminPage />} />

        {/* ── Protected routes ───────────────────────────────────── */}
        <Route element={<ProtectedRoute />}>
          <Route path="/"          element={<HomePage />} />
          <Route path="/portfolio" element={<PortfolioPage />} />
          <Route path="/profile"   element={<ProfilePage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/ai"        element={<AiPage />} />
          <Route path="/resolutions" element={<ResolutionsPage />} />
          <Route path="/goals-resolutions" element={<Navigate to="/resolutions" replace />} />
        </Route>

        {/* ── Fallback ───────────────────────────────────────────── */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </TourProvider>
  </BrowserRouter>
);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryProvider>
      <AuthProvider>
        <SyncProvider>
          <ToastProvider>
            <ThemeProvider>
              <App />
            </ThemeProvider>
          </ToastProvider>
        </SyncProvider>
      </AuthProvider>
    </QueryProvider>
  </React.StrictMode>,
);
