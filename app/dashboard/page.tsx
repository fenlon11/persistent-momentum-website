'use client';

import { useState, useEffect } from 'react';
import DashboardLogin from '@/components/DashboardLogin';
import DashboardContent from '@/components/DashboardContent';

export default function DashboardPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    fetch('/api/auth/check')
      .then((res) => res.json())
      .then((data) => setAuthenticated(data.authenticated))
      .catch(() => setAuthenticated(false))
      .finally(() => setChecking(false));
  }, []);

  async function handleLogout() {
    // The session cookie is httpOnly: only the server can clear it.
    // A failed revoke still clears this browser, but other copies of the cookie may work: say so.
    const result = await fetch('/api/auth/logout', { method: 'POST' })
      .then((res) => res.json())
      .catch(() => ({ success: false, error: 'Logout could not reach the server.' }));
    if (!result.success) window.alert(result.error ?? 'Logout failed.');
    setAuthenticated(false);
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-navy">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-electric border-t-transparent" />
      </div>
    );
  }

  if (!authenticated) {
    return <DashboardLogin onAuthenticated={() => setAuthenticated(true)} />;
  }

  return <DashboardContent onLogout={handleLogout} />;
}
