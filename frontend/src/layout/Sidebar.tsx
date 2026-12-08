import React from 'react';
import { NavLink } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useOfficeStore } from '@/store/officeStore';
import { canAccessNavItem, NAV_GROUPS } from './navigation';

export const Sidebar: React.FC = () => {
  const { user, sidebarCollapsed, toggleSidebar } = useOfficeStore();

  return (
    <aside
      style={{ width: sidebarCollapsed ? 64 : 220 }}
      className="flex h-full shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-150"
      aria-label="Ana gezinme"
    >
      <div className="flex h-14 items-center justify-between border-b border-border px-3">
        {!sidebarCollapsed && (
          <div className="flex items-center gap-2 overflow-hidden">
            <span className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden="true" />
            <span className="truncate text-sm font-semibold tracking-wider text-text">SYNTAGMA</span>
          </div>
        )}
        <button
          type="button"
          onClick={toggleSidebar}
          className={cn(
            'inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-elevated hover:text-text',
            sidebarCollapsed && 'mx-auto'
          )}
          aria-label={sidebarCollapsed ? 'Menüyü genişlet' : 'Menüyü daralt'}
          aria-expanded={!sidebarCollapsed}
        >
          {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => canAccessNavItem(user?.role, item));
          if (visibleItems.length === 0) return null;

          return (
            <section key={group.title} aria-label={group.title} className="space-y-1">
              {!sidebarCollapsed && (
                <h2 className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted/80">
                  {group.title}
                </h2>
              )}
              {visibleItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    title={item.label}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors',
                        sidebarCollapsed && 'justify-center px-0',
                        isActive
                          ? 'bg-accent/15 text-accent'
                          : 'text-muted hover:bg-elevated hover:text-text'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </section>
          );
        })}
      </nav>
    </aside>
  );
};
