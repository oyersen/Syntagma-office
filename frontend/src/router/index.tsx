import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/layout/AppLayout';
import { ALL_NAV_ITEMS } from '@/layout/navigation';
import { LoginPage } from '@/pages/LoginPage';
import { OfficePage } from '@/pages/OfficePage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
import { TasksPage } from '@/pages/TasksPage';
import { ProtectedRoute } from './ProtectedRoute';

function renderRouteElement(id: string, heading: string, adminOnly?: boolean) {
  if (id === 'office') return <OfficePage />;
  if (id === 'tasks') return <TasksPage />;
  return <PlaceholderPage id={id} heading={heading} adminOnly={adminOnly} />;
}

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
                    element={renderRouteElement(item.id, item.heading, true)}
                  />
                </Route>
              ) : (
                <Route
                  key={item.id}
                  path={item.path.slice(1)}
                  element={renderRouteElement(item.id, item.heading)}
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
