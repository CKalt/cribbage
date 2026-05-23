// Single source of truth for app version
export const APP_VERSION = 'v0.3.0-b236-20260522';
export const RELEASE_NOTE = `Thank you for playing Cribbage! 🎴

New in this release:
- Big score displays in the top corners — your score (blue, left) and computer's (red, right)
- Fixed: ghost card no longer appears in hand when playing during pegging

Happy playing!`;

// Version check interval in seconds - increase as user base grows to reduce server load
// Current: 60s check + 0-60s random offset = checks spread over 60-120s window
// Scale guide: 10 users=60s, 100 users=300s (5min), 1000 users=600s (10min)
export const VERSION_CHECK_INTERVAL_SECONDS = 60;
