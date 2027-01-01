// Single source of truth for app version
export const APP_VERSION = 'v0.3.0-b240-20270101';
export const RELEASE_NOTE = `Thank you for playing Cribbage! 🎴

Harvest now shows its full cream border without the extra white strip at the bottom.

Tap a card back to see the artwork without the game showing through.

Happy playing!`;

// Version check interval in seconds - increase as user base grows to reduce server load
// Current: 60s check + 0-60s random offset = checks spread over 60-120s window
// Scale guide: 10 users=60s, 100 users=300s (5min), 1000 users=600s (10min)
export const VERSION_CHECK_INTERVAL_SECONDS = 60;
