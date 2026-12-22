import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import AdaptiveSaaSLayout, { PublicPageLayout } from '../components/layout/PublicPageLayout';
import ProtectedRoute from '../components/common/ProtectedRoute';
import { useAuth } from '../context/AuthContext';

// Lazy-loaded Route Pages for code-splitting
const Dashboard = lazy(() => import('../pages/Dashboard'));
const Datasets = lazy(() => import('../pages/Datasets'));
const UploadDataset = lazy(() => import('../pages/UploadDataset'));
const DataExplorer = lazy(() => import('../pages/DataExplorer'));
const Preprocessing = lazy(() => import('../pages/Preprocessing'));
const ModelTraining = lazy(() => import('../pages/ModelTraining'));
const ModelComparison = lazy(() => import('../pages/ModelComparison'));
const Predictions = lazy(() => import('../pages/Predictions'));
const SavedModels = lazy(() => import('../pages/SavedModels'));
const TrainingHistory = lazy(() => import('../pages/TrainingHistory'));
const Settings = lazy(() => import('../pages/Settings'));
const Login = lazy(() => import('../pages/Login'));
const Register = lazy(() => import('../pages/Register'));
const Landing = lazy(() => import('../pages/Landing'));
const About = lazy(() => import('../pages/About'));
const Documentation = lazy(() => import('../pages/Documentation'));
const FAQ = lazy(() => import('../pages/FAQ'));
const Support = lazy(() => import('../pages/Support'));
const Contact = lazy(() => import('../pages/Contact'));
const Privacy = lazy(() => import('../pages/Privacy'));
const Terms = lazy(() => import('../pages/Terms'));
const Changelog = lazy(() => import('../pages/Changelog'));
const NotFound = lazy(() => import('../pages/NotFound'));

const RouteFallback = () => (
  <div className="min-h-[45vh] flex items-center justify-center">
    <div className="flex flex-col items-center gap-3 text-xs text-slate-400">
      <div className="w-8 h-8 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
      <span>Loading workspace view...</span>
    </div>
  </div>
);

const RootEntry = () => {
  const { isAuthenticated, isInitializing } = useAuth();
  if (isInitializing) return <RouteFallback />;
  return isAuthenticated ? <MainLayout /> : <PublicPageLayout><Landing /></PublicPageLayout>;
};

export const AppRoutes = () => {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* Public Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Root: Public Landing when signed out, Workspace Dashboard when signed in */}
        <Route path="/" element={<RootEntry />}>
          <Route index element={<Dashboard />} />
        </Route>

        {/* Protected Workspace Routes */}
        <Route
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/datasets" element={<Datasets />} />
          <Route path="/upload-dataset" element={<UploadDataset />} />
          <Route path="/data-explorer" element={<DataExplorer />} />
          <Route path="/preprocessing" element={<Preprocessing />} />
          <Route path="/model-training" element={<ModelTraining />} />
          <Route path="/model-comparison" element={<ModelComparison />} />
          <Route path="/predictions" element={<Predictions />} />
          <Route path="/saved-models" element={<SavedModels />} />
          <Route path="/training-history" element={<TrainingHistory />} />
          <Route path="/settings" element={<Settings />} />
        </Route>

        {/* SaaS Info, Docs & Legal Routes (accessible both signed-in and publicly) */}
        <Route element={<AdaptiveSaaSLayout />}>
          <Route path="/about" element={<About />} />
          <Route path="/docs" element={<Documentation />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/support" element={<Support />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/changelog" element={<Changelog />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
