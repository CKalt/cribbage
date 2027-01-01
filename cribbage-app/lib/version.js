// Single source of truth for app version
export const APP_VERSION = 'v0.3.0-b239-20261231';
export const RELEASE_NOTE = `Thank you for playing Cribbage! 🎴

Your selected card size now applies to the hand shown while cutting, the revealed starter and both dealer cuts.

The starter shows the suit below the rank, just like the cards in your hand.

Happy playing!`;

// Version check interval in seconds - increase as user base grows to reduce server load
// Current: 60s check + 0-60s random offset = checks spread over 60-120s window
// Scale guide: 10 users=60s, 100 users=300s (5min), 1000 users=600s (10min)
export const VERSION_CHECK_INTERVAL_SECONDS = 60;
