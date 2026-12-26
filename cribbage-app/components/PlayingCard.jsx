// Playing Card Component

import CardBack from './CardBack';

/**
 * Renders a playing card with proper styling
 * @param {Object} card - Card object { rank, suit, value }
 * @param {boolean} selected - Whether card is selected (yellow ring)
 * @param {boolean} disabled - Whether card is disabled (grayed out)
 * @param {boolean} faceDown - Whether to show card back
 * @param {boolean} revealed - Show face-up (for computer's cards during counting)
 * @param {boolean} highlighted - Whether card is highlighted (golden glow for counting)
 * @param {function} onClick - Click handler
 * @param {string} size - Card size ('sm' | 'md' | 'lg')
 */
export default function PlayingCard({
  card,
  selected = false,
  disabled = false,
  faceDown = false,
  revealed = false,
  highlighted = false,
  onClick,
  size = 'md'
}) {
  if (!card) return null;

  const isRed = card.suit === '♥' || card.suit === '♦';

  // Size classes - min-w ensures cards aren't squeezed below readable width
  const sizeClasses = {
    sm: 'px-1 py-0.5 text-xs min-w-[1.5rem]',
    md: 'px-2 py-1 text-lg min-w-[2.25rem]',
    lg: 'px-2 py-1.5 text-xl min-w-[2.5rem]'
  };

  // Face-down card — uses the current game's card back design
  if (faceDown) {
    return <CardBack size={size} className="hand-card" />;
  }

  // Revealed card (computer's cards during counting - white bg like player cards)
  if (revealed) {
    return (
      <div className={`shrink-0 bg-white rounded border border-gray-300 shadow-sm hand-card ${sizeClasses[size]} font-bold flex flex-col items-center leading-tight ${
        isRed ? 'text-red-600' : 'text-black'
      } ${highlighted ? 'ring-4 ring-yellow-400 shadow-lg shadow-yellow-400/50' : ''}`}>
        <span>{card.rank}</span>
        <span>{card.suit}</span>
      </div>
    );
  }

  // Regular face-up card
  return (
    <div
      onClick={disabled ? undefined : onClick}
      className={`
        shrink-0 bg-white rounded border border-gray-300 shadow-sm hand-card ${sizeClasses[size]} font-bold flex flex-col items-center leading-tight cursor-pointer transition-all
        ${selected ? 'ring-4 ring-cyan-400 shadow-lg shadow-cyan-400/50 -translate-y-2 scale-110' : ''}
        ${highlighted && !selected ? 'ring-2 ring-yellow-400/50' : ''}
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105'}
        ${isRed ? 'text-red-600' : 'text-black'}
      `}
    >
      <span>{card.rank}</span>
      <span>{card.suit}</span>
    </div>
  );
}

/**
 * Renders a small played card (for play area)
 */
export function PlayedCard({ card, ref }) {
  if (!card) return null;

  const isRed = card.suit === '♥' || card.suit === '♦';

  return (
    <div ref={ref} className={`shrink-0 bg-white rounded border border-gray-300 shadow-sm played-card px-1 py-0.5 text-xs min-w-[1.5rem] font-bold flex flex-col items-center leading-tight ${
      isRed ? 'text-red-600' : 'text-black'
    }`}>
      <span>{card.rank}</span>
      <span>{card.suit}</span>
    </div>
  );
}

/**
 * Renders a large card (for cut cards during cutting phase)
 */
export function LargeCard({ card, placeholder = false }) {
  if (placeholder || !card) {
    return <CardBack size="lg" />;
  }

  const isRed = card.suit === '♥' || card.suit === '♦';

  return (
    <div className={`shrink-0 inline-block bg-white rounded px-3 py-2 text-2xl font-bold flex flex-col items-center leading-tight ${
      isRed ? 'text-red-600' : 'text-black'
    }`}>
      <span>{card.rank}</span>
      <span>{card.suit}</span>
    </div>
  );
}

/**
 * Renders a medium card (for cut card display)
 */
export function CutCard({ card }) {
  if (!card) return null;

  const isRed = card.suit === '♥' || card.suit === '♦';

  return (
    <div className={`shrink-0 inline-block bg-white rounded hand-card px-2 py-1 text-xl font-bold flex flex-col items-center leading-tight ${
      isRed ? 'text-red-600' : 'text-black'
    }`}>
      <span>{card.rank}</span>
      <span>{card.suit}</span>
    </div>
  );
}
