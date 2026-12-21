'use client';

import { useEffect, useRef, useState } from 'react';
import PlayingCard from './PlayingCard';

const sizes = { standard: 'Standard', large: 'Large', xl: 'Extra Large' };
const key = 'cribbage-card-size';

export function useCardSize(busy) {
  // The authenticated game mounts only after client session validation.
  const [size, setSize] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      if (Object.hasOwn(sizes, saved)) return saved;
    } catch { /* Storage may be disabled. */ }
    return null;
  });
  const [pending, setPending] = useState(null);
  if (!busy && pending) {
    setSize(pending);
    setPending(null);
  }

  function apply(value) {
    try { localStorage.setItem(key, value); } catch { /* Keep session preference. */ }
    if (busy) setPending(value);
    else setSize(value);
  }

  return { size: size || 'standard', firstVisit: !size, pending, apply, label: sizes[pending || size] };
}

export default function CardSizeDialog({ preference, busy, close }) {
  const dialog = useRef(null);
  const [firstVisit] = useState(preference.firstVisit);
  const [confirmed, setConfirmed] = useState(false);
  const [choice, setChoice] = useState(firstVisit ? null : preference.pending || preference.size);

  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  return (
    <dialog ref={dialog} aria-label="Card Size"
      onCancel={event => firstVisit && !confirmed ? event.preventDefault() : close()}
      className="m-auto w-80 max-w-[94vw] max-h-[90dvh] overflow-auto rounded-xl bg-gray-900 text-white p-5 shadow-xl backdrop:bg-black/70">
      {confirmed ? (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">{sizes[choice]} selected</h2>
          <p>You can change it back anytime from <strong>⋮ → Card Size</strong>.</p>
          <button autoFocus className="rounded-lg bg-green-700 px-5 py-2 font-bold" onClick={close}>Got it</button>
        </div>
      ) : (
      <>
      <fieldset>
        <legend className="text-xl font-bold">{firstVisit ? 'Choose your card size' : 'Card Size'}</legend>
        {Object.entries(sizes).map(([value, label]) => (
          <label key={value} className="flex items-center gap-3 py-3 cursor-pointer">
            <input type="radio" name="card-size" checked={choice === value}
              onChange={() => setChoice(value)} className="size-5 accent-emerald-500" />
            {label}
          </label>
        ))}
      </fieldset>
      {choice && <div data-card-size={choice} aria-hidden="true" inert
        className="flex flex-wrap items-center justify-center gap-2 rounded-lg bg-green-800 py-3">
        <PlayingCard card={{ rank: '10', suit: '♥' }} />
        <PlayingCard card={{ rank: 'A', suit: '♠' }} />
      </div>}
      {busy && <p className="mt-2 text-sm">Changes apply after the cards settle.</p>}
      {!firstVisit && <button className="py-3 text-emerald-300 underline" onClick={() => setChoice('standard')}>Reset to Standard</button>}
      <div className="flex justify-end gap-3 flex-wrap mt-3">
        {!firstVisit && <button className="px-3 py-2" onClick={close}>Cancel</button>}
        <button disabled={!choice} className="rounded-lg bg-green-700 px-5 py-2 font-bold disabled:opacity-50"
          onClick={() => {
            preference.apply(choice);
            if (firstVisit) setConfirmed(true);
            else close();
          }}>Apply</button>
      </div>
      </>
      )}
    </dialog>
  );
}
