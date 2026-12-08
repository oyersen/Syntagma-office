import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/layout/AppLayout';
import { ALL_NAV_ITEMS } from '@/layout/navigation';
import {
  AuditPage,
  DashboardPage,
  ProvidersPage,
  UsagePage,
  UsersPage,
} from '@/pages/AdminPages';
import { AgentsPage } from '@/pages/AgentsPage';
import { CompanyWizardPage } from '@/pages/CompanyWizardPage';
import { IntegrationsPage } from '@/pages/IntegrationsPage';
import { LayoutPage, RoomsPage } from '@/pages/LayoutRoomsPage';
import { LoginPage } from '@/pages/LoginPage';
import { ModelHubPage } from '@/pages/ModelHubPage';
import { OfficePage } from '@/pages/OfficePage';
import { OrganizationsPage } from '@/pages/OrganizationsPage';
import { ProjectsPage, WorkspaceFilesPage } from '@/pages/ProjectsWorkspacePage';
import { TasksPage } from '@/pages/TasksPage';
import { WorkflowsPage } from '@/pages/WorkflowsPage';
import { ProtectedRoute } from './ProtectedRoute';

function renderRouteElement(id: string) {
  switch (id) {
    case 'office':
      return <OfficePage />;
    case 'organizations':
      return <OrganizationsPage />;
    case 'tasks':
      return <TasksPage />;
    case 'projects':
      return <ProjectsPage />;
    case 'workspace':
      return <WorkspaceFilesPage />;
    case 'workflows':
      return <WorkflowsPage />;
    case 'company':
      return <CompanyWizardPage />;
    case 'agents':
      return <AgentsPage />;
    case 'layout':
      return <LayoutPage />;
    case 'rooms':
      return <RoomsPage />;
    case 'integrations':
      return <IntegrationsPage initialSection="integrations" />;
    case 'modelhub':
      return <ModelHubPage />;
    case 'providers':
      return <ProvidersPage />;
    case 'memory':
      return <IntegrationsPage initialSection="memory" />;
    case 'mcp':
      return <IntegrationsPage initialSection="mcp" />;
    case 'execution':
      return <IntegrationsPage initialSection="execution" />;
    case 'dashboard':
      return <DashboardPage />;
    case 'usage':
      return <UsagePage />;
    case 'users':
      return <UsersPage />;
    case 'audit':
      return <AuditPage />;
    default:
      return <OfficePage />;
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
                  <Route path={item.path.slice(1)} element={renderRouteElement(item.id)} />
                </Route>
              ) : (
                <Route
                  key={item.id}
                  path={item.path.slice(1)}
                  element={renderRouteElement(item.id)}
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
