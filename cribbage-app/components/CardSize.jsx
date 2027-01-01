'use client';

import { useEffect, useRef, useState } from 'react';
import PlayingCard from './PlayingCard';

const sizes = { standard: 'Standard', plus: 'Standard Plus', medium: 'Medium', large: 'Large', xl: 'Extra Large' };


export function useCardSize(busy, guest = false) {
  const key = guest ? 'crib:guest:card-size' : 'cribbage-card-size';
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

const penalties = { '': 'Ask me', 'no-penalty': 'No penalty', '2-points': '2 points' };

export function PenaltySetting({ value, onChange, disabled = false }) {
  return (
    <label className="block">
      <span className="font-semibold">Muggins Penalty</span>
      <span className="block text-sm text-gray-300 my-1">
        Extra points the computer gets if you challenge a correct count.
      </span>
      <select aria-label="Muggins Penalty" disabled={disabled}
        className="w-full bg-gray-900 rounded border border-gray-500 p-2 text-emerald-300"
        value={value} onChange={event => onChange(event.target.value)}>
        {Object.entries(penalties).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </label>
  );
}

export default function CardSizeDialog({ preference, busy, close, review, penalty, savePenalty }) {
  const dialog = useRef(null);
  const [firstVisit] = useState(preference.firstVisit);
  const [selectedPenalty, setSelectedPenalty] = useState(penalty);
  const [confirmed, setConfirmed] = useState(false);
  const [choice, setChoice] = useState(firstVisit ? null : preference.pending || preference.size);

  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  return (
    <dialog ref={dialog} aria-label={review ? "Review your settings" : "Card Size"}
      onCancel={event => (review || firstVisit) && !confirmed ? event.preventDefault() : close()}
      className="m-auto w-80 max-w-[94vw] max-h-[90dvh] overflow-auto rounded-xl bg-gray-900 text-white p-5 shadow-xl backdrop:bg-black/70">
      {confirmed ? (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">{sizes[choice]} selected</h2>
          {review && <p>Muggins Penalty: <strong>{penalties[selectedPenalty]}</strong></p>}
          <p>Open the three-dot menu (⋮) in the top right anytime to change your settings.</p>
          <p><strong>Menu → Card Size</strong> changes how large the cards look.</p>
          {review && <p><strong>Menu → Muggins Penalty</strong> changes the penalty for a wrong call.</p>}
          <button autoFocus className="rounded-lg bg-green-700 px-5 py-2 font-bold" onClick={close}>Got it</button>
        </div>
      ) : (
      <>
      {review && <>
        <h2 className="text-2xl font-bold">Review your settings</h2>
        <p className="my-3 text-sm text-gray-300">Check your choices for this browser before you play.</p>
      </>}
      <fieldset>
        <legend className="text-xl font-bold">{firstVisit ? 'Choose your card size' : 'Card Size'}</legend>
        {Object.entries(sizes).map(([value, label]) => (
          <label key={value} className="flex items-center gap-3 py-2 cursor-pointer">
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
      {review && <div className="mt-4 border-t border-gray-600 pt-3">
        <PenaltySetting value={selectedPenalty} onChange={setSelectedPenalty} />
        <p className="text-sm text-gray-300 mt-2">If the computer counts too low, call Muggins to claim the missed points.</p>
      </div>}
      {busy && <p className="mt-2 text-sm">Changes apply after the cards settle.</p>}
      {!review && !firstVisit && <button className="py-3 text-emerald-300 underline" onClick={() => setChoice('standard')}>Reset to Standard</button>}
      <div className="flex justify-end gap-3 flex-wrap mt-3">
        {!review && !firstVisit && <button className="px-3 py-2" onClick={close}>Cancel</button>}
        <button disabled={!choice} className="rounded-lg bg-green-700 px-5 py-2 font-bold disabled:opacity-50"
          onClick={() => {
            preference.apply(choice);
            if (review) savePenalty(selectedPenalty);
            if (review || firstVisit) setConfirmed(true);
            else close();
          }}>Apply</button>
      </div>
      </>
      )}
    </dialog>
  );
}
