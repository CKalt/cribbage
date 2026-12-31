// Single source of truth for app version
export const APP_VERSION = 'v0.3.0-b238-20261231';
export const RELEASE_NOTE = `Thank you for playing Cribbage! 🎴

New in this release:
- Choose Standard, Large or Extra Large cards when you first play.
- Change your choice anytime from the three-dot menu → Card Size.
- Larger hands wrap to fit narrow screens.
- Call Muggins on a computer undercount to claim the missed points.
- After you earn Muggins points, the computer counts accurately for the rest of the game.
- Change the penalty for a wrong call in Menu → Muggins Penalty.

Happy playing!`;

// Version check interval in seconds - increase as user base grows to reduce server load
// Current: 60s check + 0-60s random offset = checks spread over 60-120s window
// Scale guide: 10 users=60s, 100 users=300s (5min), 1000 users=600s (10min)
export const VERSION_CHECK_INTERVAL_SECONDS = 60;
