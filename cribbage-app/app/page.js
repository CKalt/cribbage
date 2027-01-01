'use client';

import CribbageGame from '@/components/CribbageGame';
import { useAuth } from '@/contexts/AuthContext';

export default function Home() {
  const { user, status, signOut, playOffline, check } = useAuth();
  if (!user && ['checking', 'unavailable'].includes(status)) {
    return (
      <main className="min-h-screen grid place-content-center bg-green-900 text-center text-white p-6 space-y-4">
        <h1 className="text-3xl font-bold">Cribbage</h1>
        <p>No account needed. Play a full game against the computer.</p>
        <button disabled={status === 'checking'} onClick={playOffline}
          className="rounded-lg bg-green-700 p-3 font-bold disabled:opacity-60">Play as Guest</button>
        {status === 'checking' ? <p role="status">Checking for a saved session…</p> :
          <><p>We couldn’t check your account. Guest play keeps your account save separate.</p>
            <button className="action-button" onClick={check}>Retry sign in</button></>}
      </main>
    );
  }
  return (
    <>
      <CribbageGame key={user ? 'member:' + user.getUsername() : 'guest'} onLogout={signOut} />
      {user && status !== 'member' && (
        <div role="alertdialog" aria-label="Saving paused" className="fixed inset-0 z-[100] grid place-content-center bg-black/95 text-white text-center p-6 gap-4">
          <p>Account saving paused. Keep this tab open while you reconnect.</p>
          <button className="action-button" onClick={check}>Retry connection</button>
          <a href="/login" target="_blank" rel="noopener" className="action-button">Sign in again in another tab</a>
        </div>
      )}
    </>
  );
}
