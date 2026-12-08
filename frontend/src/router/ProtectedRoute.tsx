import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useOfficeStore } from '@/store/officeStore';

export interface ProtectedRouteProps {
  adminOnly?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ adminOnly = false }) => {
  const { authStatus, user } = useOfficeStore();

  if (authStatus === 'idle' || authStatus === 'loading') {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-canvas text-sm text-muted">
        Oturum doğrulanıyor...
      </div>
    );
  }

  if (authStatus !== 'authenticated' || !user) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && user.role !== 'ADMIN') {
    return <Navigate to="/office" replace />;
  }

  return <Outlet />;
};
