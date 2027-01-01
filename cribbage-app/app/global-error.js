'use client';

import { useEffect } from 'react';

export default function GlobalError({ error, reset }) {
  const errorInfo = {
    message: error?.message || 'Unknown error',
    stack: error?.stack?.split('\n').slice(0, 5).join('\n') || '',
  };

  useEffect(() => {
    fetch('/api/client-error', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isGlobal: true }),
    }).catch(() => {});
  }, [error]);

  const handleGoToLogin = () => {
    try {
      localStorage.removeItem('isLoggedIn');
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('CognitoIdentityServiceProvider')) {
          localStorage.removeItem(key);
        }
      });
      document.cookie = 'token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    } catch (e) {}
    window.location.href = '/login?_cb=' + Date.now();
  };

  return (
    <html lang="en">
      <body style={{ backgroundColor: '#14532d', color: 'white', margin: 0 }}>
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
        }}>
          <div style={{ textAlign: 'center', maxWidth: '400px' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1rem' }}>
              Something went wrong
            </h2>
            <p style={{ color: '#86efac', marginBottom: '1.5rem' }}>
              Try returning to the game or signing in again.
            </p>
            <button onClick={() => window.location.assign('/')} style={{
              display: 'block', margin: '0 auto 1rem', minHeight: 44, padding: '0.75rem 2rem',
              background: '#022c22', color: 'white', border: '1px solid #a7f3d0',
              borderRadius: '0.5rem', fontWeight: 'bold', cursor: 'pointer',
            }}>Return to game</button>
            <button
              onClick={handleGoToLogin}
              style={{
                backgroundColor: '#16a34a',
                color: 'white',
                fontWeight: 'bold',
                padding: '0.75rem 2rem',
                borderRadius: '0.5rem',
                fontSize: '1.125rem',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              Go to Login
            </button>
            {errorInfo && (
              <div style={{
                marginTop: '1rem',
                textAlign: 'left',
                backgroundColor: 'rgba(0,0,0,0.4)',
                padding: '0.75rem',
                borderRadius: '0.5rem',
                fontSize: '0.75rem',
                color: '#9ca3af',
                overflow: 'auto',
                maxHeight: '10rem',
              }}>
                <div><strong>Error:</strong> {errorInfo.name}: {errorInfo.message}</div>
                {errorInfo.stack && <pre style={{ whiteSpace: 'pre-wrap', marginTop: '0.25rem' }}>{errorInfo.stack}</pre>}
              </div>
            )}
          </div>
        </div>
      </body>
    </html>
  );
}
