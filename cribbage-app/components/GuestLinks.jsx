'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

export function GuestLinks({ active = false, memoryOnly = false }) {
  const dialog = useRef(null);
  const [destination, setDestination] = useState('/login');
  const follow = event => {
    if (!active) return;
    event.preventDefault();
    setDestination(event.currentTarget.pathname);
    dialog.current.showModal();
  };
  return (
    <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 p-3 text-sm">
      <Link href="/login" onClick={follow} className="underline text-emerald-100">Sign In</Link>
      <Link href="/signup" onClick={follow} className="underline text-emerald-100">Create Account</Link>
      <dialog ref={dialog} aria-label="Leave guest game?" className="m-auto w-80 max-w-[94vw] rounded-xl p-5 bg-gray-900 text-white backdrop:bg-black/70">
        <h2 className="font-bold text-xl">Leave guest game?</h2>
        <p className="my-4">{memoryOnly ? 'Leaving will discard this game.' : 'Signing in will end this guest game. You can return here before signing in.'} Only future account games count toward your record.</p>
        <button className="block w-full rounded bg-green-700 p-3 font-semibold mb-3" onClick={() => dialog.current.close()}>Keep Playing</button>
        <Link href={destination} className="underline">Continue to {destination === '/login' ? 'Sign In' : 'Create Account'}</Link>
      </dialog>
    </div>
  );
}

const inviteKey = 'crib:guest:invited';
let invitedInMemory = false;

export function GuestInvitation() {
  const [visible, setVisible] = useState(() => {
    try { return !invitedInMemory && !sessionStorage.getItem(inviteKey); }
    catch { return !invitedInMemory; }
  });
  useEffect(() => {
    invitedInMemory = true;
    try { sessionStorage.setItem(inviteKey, '1'); } catch { /* In memory only. */ }
  }, []);
  if (!visible) return null;
  return (
    <aside className="mx-auto max-w-md rounded-lg bg-green-950 p-4 text-center">
      Want to keep your record? Create an account to save future results and resume games across devices.
      <GuestLinks />
      <button className="underline text-sm" onClick={() => setVisible(false)}>Not Now</button>
    </aside>
  );
}
