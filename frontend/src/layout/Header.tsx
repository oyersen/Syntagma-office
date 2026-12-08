import React from 'react';
import { LogOut } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { useOfficeStore } from '@/store/officeStore';

export const Header: React.FC = () => {
  const { user, offices, activeOfficeId, setActiveOffice, logout } = useOfficeStore();

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface px-4">
      <div className="flex items-center gap-3">
        <label htmlFor="office-selector" className="text-xs font-medium text-muted">
          Aktif Şirket
        </label>
        <select
          id="office-selector"
          value={activeOfficeId}
          onChange={(e) => void setActiveOffice(e.target.value)}
          className="h-8 rounded-md border border-border bg-elevated px-2.5 text-xs font-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
        >
          {offices.map((office) => (
            <option key={office.id} value={office.id} className="bg-surface text-text">
              {office.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-3">
        {user && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-text">{user.name}</span>
            <Badge variant="primary" size="sm">
              {user.role}
            </Badge>
          </div>
        )}
        <Button variant="ghost" size="sm" onClick={() => void logout()} aria-label="Çıkış Yap">
          <LogOut className="mr-1.5 h-3.5 w-3.5" />
          Çıkış
        </Button>
      </div>
    </header>
  );
};
