import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/layout/AppLayout';
import { ALL_NAV_ITEMS } from '@/layout/navigation';
import { LoginPage } from '@/pages/LoginPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
import { ProtectedRoute } from './ProtectedRoute';

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter basename="/app">
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route index element={<Navigate to="/office" replace />} />
            {ALL_NAV_ITEMS.map((item) =>
              item.adminOnly ? (
                <Route key={item.id} element={<ProtectedRoute adminOnly />}>
                  <Route
                    path={item.path.slice(1)}
                    element={<PlaceholderPage id={item.id} heading={item.heading} adminOnly />}
                  />
                </Route>
              ) : (
                <Route
                  key={item.id}
                  path={item.path.slice(1)}
                  element={<PlaceholderPage id={item.id} heading={item.heading} />}
                />
              )
            )}
            <Route path="*" element={<Navigate to="/office" replace />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
};
