import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import ProtectedRoute from '../components/common/ProtectedRoute';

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

const RouteFallback = () => (
  <div className="min-h-[45vh] flex items-center justify-center">
    <div className="flex flex-col items-center gap-3 text-xs text-slate-400">
      <div className="w-8 h-8 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
      <span>Loading workspace view...</span>
    </div>
  </div>
);

export const AppRoutes = () => {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* Public Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected Dashboard Layout Routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="datasets" element={<Datasets />} />
          <Route path="upload-dataset" element={<UploadDataset />} />
          <Route path="data-explorer" element={<DataExplorer />} />
          <Route path="preprocessing" element={<Preprocessing />} />
          <Route path="model-training" element={<ModelTraining />} />
          <Route path="model-comparison" element={<ModelComparison />} />
          <Route path="predictions" element={<Predictions />} />
          <Route path="saved-models" element={<SavedModels />} />
          <Route path="training-history" element={<TrainingHistory />} />
          <Route path="settings" element={<Settings />} />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
