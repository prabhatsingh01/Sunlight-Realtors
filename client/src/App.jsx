import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { SiteProvider } from './context/SiteContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';

const FeatureProjectsPage = lazy(() =>
  import('./pages/FeatureProjectsPage').then((m) => ({ default: m.FeatureProjectsPage }))
);
const ProjectsCategoriesPage = lazy(() =>
  import('./pages/ProjectsCategoriesPage').then((m) => ({ default: m.ProjectsCategoriesPage }))
);
const ProjectDetailPage = lazy(() =>
  import('./pages/ProjectDetailPage').then((m) => ({ default: m.ProjectDetailPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const BuildersPage = lazy(() =>
  import('./pages/BuildersPage').then((m) => ({ default: m.BuildersPage }))
);
const LegalPage = lazy(() =>
  import('./pages/LegalPage').then((m) => ({ default: m.LegalPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);

const ResetPasswordPage = lazy(() =>
  import('./components/admin/AdminAuth').then((m) => ({ default: m.ResetPasswordPage }))
);

const RouteFallback = () => (
  <div className="min-h-[55vh] flex items-center justify-center">
    <div className="w-8 h-8 border-4 border-[#0B1E4B]/20 border-t-[#F39C12] rounded-full animate-spin" />
  </div>
);

export function App() {
  return (
    <SiteProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/admin/reset-password" element={<ResetPasswordPage />} />
            <Route
              path="/"
              element={
                <Layout>
                  <HomePage />
                </Layout>
              }
            />
            <Route
              path="/about-us"
              element={
                <Layout>
                  <HomePage isAboutPage />
                </Layout>
              }
            />
            <Route
              path="/all-projects"
              element={
                <Layout>
                  <FeatureProjectsPage key="all" showAll />
                </Layout>
              }
            />
            <Route
              path="/feature-projects"
              element={
                <Layout>
                  <FeatureProjectsPage />
                </Layout>
              }
            />
            <Route
              path="/projects"
              element={
                <Layout>
                  <ProjectsCategoriesPage />
                </Layout>
              }
            />
            <Route
              path="/property/:slug"
              element={
                <Layout>
                  <ProjectDetailPage />
                </Layout>
              }
            />
            <Route
              path="/builders"
              element={
                <Layout>
                  <BuildersPage />
                </Layout>
              }
            />
            <Route
              path="/contact-us"
              element={
                <Layout>
                  <ContactPage />
                </Layout>
              }
            />
            <Route
              path="/terms-and-conditions"
              element={
                <Layout>
                  <LegalPage type="terms" />
                </Layout>
              }
            />
            <Route
              path="/privacy-policy"
              element={
                <Layout>
                  <LegalPage type="privacy" />
                </Layout>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </SiteProvider>
  );
}

export default App;
