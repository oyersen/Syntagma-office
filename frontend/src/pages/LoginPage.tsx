import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Input } from '@/components/ui';
import { useOfficeStore } from '@/store/officeStore';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { authStatus, login } = useOfficeStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (authStatus === 'authenticated') {
    return <Navigate to="/office" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(username.trim(), password);
      navigate('/office', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Giriş başarısız.');
    } finally {
      setSubmitting(false);
      setPassword('');
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12 text-text">
      <Card className="w-full max-w-sm border-border bg-surface shadow-xl" padding="lg">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />
            <h1 className="text-lg font-semibold tracking-wider text-text">SYNTAGMA</h1>
          </div>
          <Badge variant="primary" size="sm">
            BETA
          </Badge>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="login-username"
            label="Kullanıcı Adı"
            type="text"
            autoComplete="username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="admin"
          />
          <Input
            id="login-password"
            label="Parola"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
          />

          {error && (
            <p className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger" role="alert">
              {error}
            </p>
          )}

          <Button type="submit" className="w-full" isLoading={submitting}>
            Giriş Yap
          </Button>
        </form>

        <p className="mt-6 border-t border-border pt-4 text-center text-xs text-muted">
          Yerel ve izole çalışma ortamı · 127.0.0.1
        </p>
      </Card>
    </div>
  );
};
