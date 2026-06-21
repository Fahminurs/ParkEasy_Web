import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Login } from './views/Login';
import { DashboardLayout } from './components/DashboardLayout';
import { DasborUtama } from './views/DasborUtama';
import { SesiParkir } from './views/SesiParkir';
import { ManajemenSlot } from './views/ManajemenSlot';
import { Pengguna } from './views/Pengguna';
import { Keuangan } from './views/Keuangan';
import { Perangkat } from './views/Perangkat';
import { Pengaturan } from './views/Pengaturan';
import { Laporan } from './views/Laporan';
import { Akun } from './views/Akun';
import './App.css';

import { useAuth } from './context/AuthContext';
import { Loader2 } from 'lucide-react';

const FullScreenLoader = () => (
  <div className="h-screen w-full flex items-center justify-center bg-[#0b0f14]">
    <Loader2 className="w-8 h-8 text-[#39ff14] animate-spin" />
  </div>
);

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

// Routes that OPERATOR role is allowed to access
const OPERATOR_ALLOWED = ['/dashboard/sessions', '/dashboard/slots', '/dashboard/gate'];

function RoleRoute({ children }) {
  const { user, loading, isOperator } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace />;
  
  if (isOperator && !OPERATOR_ALLOWED.includes(window.location.pathname)) {
    return <Navigate to="/dashboard/sessions" replace />;
  }
  return children;
}

function PublicOnlyRoute({ children }) {
  const { user, loading, isOperator } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (user) {
    const defaultPath = isOperator ? '/dashboard/sessions' : '/dashboard/overview';
    return <Navigate to={defaultPath} replace />;
  }
  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Route */}
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <Login />
            </PublicOnlyRoute>
          }
        />
        
        {/* Protected Dashboard Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          {/* Default redirect — OPERATOR goes to sessions */}
          <Route index element={<RoleRoute><Navigate to="/dashboard/overview" replace /></RoleRoute>} />

          {/* OPERATOR-allowed routes */}
          <Route path="sessions" element={<SesiParkir />} />
          <Route path="slots"    element={<ManajemenSlot />} />
          <Route path="gate"     element={<Perangkat />} />

          {/* Admin-only routes — OPERATOR gets redirected */}
          <Route path="overview"  element={<RoleRoute><DasborUtama /></RoleRoute>} />
          <Route path="users"     element={<RoleRoute><Pengguna /></RoleRoute>} />
          <Route path="finance"   element={<RoleRoute><Keuangan /></RoleRoute>} />
          <Route path="laporan"   element={<RoleRoute><Laporan /></RoleRoute>} />
          <Route path="akun"      element={<RoleRoute><Akun /></RoleRoute>} />
          <Route path="settings"  element={<RoleRoute><Pengaturan /></RoleRoute>} />
        </Route>

        {/* Fallback Route */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
