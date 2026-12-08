import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/layout/AppLayout';
import { ALL_NAV_ITEMS } from '@/layout/navigation';
import { AgentsPage } from '@/pages/AgentsPage';
import { CompanyWizardPage } from '@/pages/CompanyWizardPage';
import { LoginPage } from '@/pages/LoginPage';
import { ModelHubPage } from '@/pages/ModelHubPage';
import { OfficePage } from '@/pages/OfficePage';
import { OrganizationsPage } from '@/pages/OrganizationsPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
import { TasksPage } from '@/pages/TasksPage';
import { WorkflowsPage } from '@/pages/WorkflowsPage';
import { ProtectedRoute } from './ProtectedRoute';

function renderRouteElement(id: string, heading: string, adminOnly?: boolean) {
  switch (id) {
    case 'office':
      return <OfficePage />;
    case 'tasks':
      return <TasksPage />;
    case 'workflows':
      return <WorkflowsPage />;
    case 'agents':
      return <AgentsPage />;
    case 'modelhub':
      return <ModelHubPage />;
    case 'organizations':
      return <OrganizationsPage />;
    case 'company':
      return <CompanyWizardPage />;
    default:
      return <PlaceholderPage id={id} heading={heading} adminOnly={adminOnly} />;
  }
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
