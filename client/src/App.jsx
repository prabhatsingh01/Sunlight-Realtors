import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { SiteProvider } from './context/SiteContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { FeatureProjectsPage } from './pages/FeatureProjectsPage';
import { ProjectsCategoriesPage } from './pages/ProjectsCategoriesPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { ContactPage } from './pages/ContactPage';
import { BuildersPage } from './pages/BuildersPage';
import { LegalPage } from './pages/LegalPage';
import { AdminPage } from './pages/AdminPage';

export function App() {
  return (
    <SiteProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/admin" element={<AdminPage />} />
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
      </BrowserRouter>
    </SiteProvider>
  );
}

export default App;
