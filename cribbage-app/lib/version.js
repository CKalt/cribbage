// Single source of truth for app version
export const APP_VERSION = 'v0.3.0-b241-20270101';
export const RELEASE_NOTE = `Thank you for playing Cribbage! 🎴

You can now play a full game as a guest. Refresh this tab to resume an unfinished guest game if your browser allows it.

Sign in to keep your record and resume across devices. Guest results stay separate from your account.

Happy playing!`;

// Version check interval in seconds - increase as user base grows to reduce server load
// Current: 60s check + 0-60s random offset = checks spread over 60-120s window
// Scale guide: 10 users=60s, 100 users=300s (5min), 1000 users=600s (10min)
export const VERSION_CHECK_INTERVAL_SECONDS = 60;
