# Guest Play - Implementation Plan

**Created**: 2026-08-14
**Author**: Claude Code
**Status**: Awaiting user approval
**Branch**: `guest-play` (per plan-name convention)

---

## Table of Contents

- [Overview](#overview)
- [Problem Statement](#problem-statement)
- [ ] [1. Phase 1: Anonymous Access to the Game](#phase-1-anonymous-access-to-the-game)
  - [ ] [1.1 Remove the login wall from the home page 🤖](#step-11-remove-the-login-wall-from-the-home-page-🤖)
  - [ ] [1.2 Add guest mode to AuthContext 🤖](#step-12-add-guest-mode-to-authcontext-🤖)
  - [ ] [1.3 Guest header UI with Sign In / Sign Up buttons 🤖](#step-13-guest-header-ui-with-sign-in--sign-up-buttons-🤖)
- [ ] [2. Phase 2: Guest Game Persistence](#phase-2-guest-game-persistence)
  - [ ] [2.1 localStorage save/load for guest game state 🤖](#step-21-localstorage-saveload-for-guest-game-state-🤖)
  - [ ] [2.2 Local session stats for guests 🤖](#step-22-local-session-stats-for-guests-🤖)
  - [ ] [2.3 Gate account-only features gracefully 🤖](#step-23-gate-account-only-features-gracefully-🤖)
- [ ] [3. Phase 3: Signup Conversion Prompts](#phase-3-signup-conversion-prompts)
  - [ ] [3.1 Post-game signup prompt 🤖](#step-31-post-game-signup-prompt-🤖)
  - [ ] [3.2 Migrate guest state to new account 🤖](#step-32-migrate-guest-state-to-new-account-🤖)
- [ ] [4. Phase 4: Testing and Deployment](#phase-4-testing-and-deployment)
  - [ ] [4.1 Playwright tests for guest and authenticated flows 🤖](#step-41-playwright-tests-for-guest-and-authenticated-flows-🤖)
  - [ ] [4.2 Version bump and beta deploy 🤖](#step-42-version-bump-and-beta-deploy-🤖)
  - [ ] [4.3 User acceptance on beta 👤](#step-43-user-acceptance-on-beta-👤)
  - [ ] [4.4 Merge to main and production deploy 🤖👤](#step-44-merge-to-main-and-production-deploy-🤖👤)

---

## Overview

Let any visitor play cribbage against the computer immediately — no account, no email confirmation, no login wall. Accounts remain the mechanism for **saving stats across devices, the leaderboard, and bug reports**, and the app actively invites guests to sign up at the moments that matter (end of a game, viewing stats). This converts the login page from a wall into an upsell, and makes the homepage crawlable by search engines.

[Back to TOC](#table-of-contents)

---

## Problem Statement

Server logs (checked 2026-08-13) show only 3–9 real browsers per day visit the site, and **zero visitors have ever signed up**. Today `app/page.js` wraps the entire game in `withAuth` (`components/withAuth.jsx`), which redirects every anonymous visitor to `/login` before they see a single card. For a casual card game this is fatal to conversion — competitors offer instant play. It also means crawlers index a spinner instead of the game, hurting SEO. The fix: free anonymous play, with accounts positioned as the way to *keep* your scores rather than the price of entry.

[Back to TOC](#table-of-contents)

---

### Phase 1: Anonymous Access to the Game

#### Step 1.1: Remove the login wall from the home page 🤖

- [ ] In `app/page.js`, stop wrapping `Home` in `withAuth`. Render `CribbageGame` for everyone once `AuthContext` finishes loading (keep the brief loading state so a logged-in user's session is recognized before the game mounts).
- [ ] Keep `withAuth` itself untouched for any future pages that genuinely require auth.
- [ ] Verify the page renders meaningful content with JavaScript-enabled crawling (no redirect to `/login`).

[Back to TOC](#table-of-contents)

#### Step 1.2: Add guest mode to AuthContext 🤖

- [ ] In `contexts/AuthContext.jsx`, expose an explicit `isGuest` derived value (`!user && !loading`) so components read one flag instead of sprinkling null checks.
- [ ] Ensure `signOut` lands the user back on `/` (still playable as guest) rather than `/login`.

[Back to TOC](#table-of-contents)

#### Step 1.3: Guest header UI with Sign In / Sign Up buttons 🤖

- [ ] In `components/CribbageGame.jsx` (header area around lines 2990–3080 where email/logout render), show **Sign In** and **Sign Up** buttons for guests in place of the email display and Logout button.
- [ ] Keep the existing logged-in header exactly as-is.

[Back to TOC](#table-of-contents)

---

### Phase 2: Guest Game Persistence

#### Step 2.1: localStorage save/load for guest game state 🤖

- [ ] In `components/CribbageGame.jsx`, branch `saveGameState`, `deleteSavedGame`, and the mount-time `loadSavedGame` on `isGuest`: guests read/write a `cribbage-guest-game-state` localStorage key (same snapshot shape and `APP_VERSION` tag); authenticated users keep using `/api/game-state` unchanged.
- [ ] Resume-saved-game flow must work identically for guests.

[Back to TOC](#table-of-contents)

#### Step 2.2: Local session stats for guests 🤖

- [ ] For guests, skip the `/api/game-stats` POST in `recordGameResult` and instead track wins/losses/forfeits (regular and expert) in a `cribbage-guest-stats` localStorage key, feeding the same `userStats` / `userExpertStats` state so the existing score displays work.
- [ ] Label the stats display for guests as "This device only" (exact wording at implementation time).

[Back to TOC](#table-of-contents)

#### Step 2.3: Gate account-only features gracefully 🤖

- [ ] Leaderboard: visible to guests read-only if it already is server-public, but guests never appear on it; viewing it shows a "Sign up to compete" note.
- [ ] Bug reports: for guests, either hide the reporter or prompt to sign in (decide at implementation; hiding is simpler and acceptable).
- [ ] Admin panel remains gated on `chris@chrisk.com` as today.

[Back to TOC](#table-of-contents)

---

### Phase 3: Signup Conversion Prompts

#### Step 3.1: Post-game signup prompt 🤖

- [ ] When a guest finishes a game, show a non-blocking prompt: "Nice game! Create a free account to save your record across devices and join the leaderboard." with Sign Up / Not Now.
- [ ] Never interrupt mid-game; cap the prompt to once per session so it doesn't nag.

[Back to TOC](#table-of-contents)

#### Step 3.2: Migrate guest state to new account 🤖

- [ ] On first successful login/signup from a device holding guest data, POST the guest's in-progress game to `/api/game-state` (only if the account has no saved game) and merge guest win/loss counts into the account via a one-time `/api/game-stats` migration call; then clear the guest localStorage keys.
- [ ] Server-side: extend `/api/game-stats` POST to accept a `migrate` payload with counts, guarded so it can only ever be applied once per user (store a `migratedAt` marker in the user's data file).

[Back to TOC](#table-of-contents)

---

### Phase 4: Testing and Deployment

#### Step 4.1: Playwright tests for guest and authenticated flows 🤖

- [ ] New tests: anonymous visitor lands on `/` and reaches a playable game with no redirect; guest game state survives a reload; Sign Up button routes to `/signup`.
- [ ] Regression: existing logged-in flow (load saved game, record result) still passes.

[Back to TOC](#table-of-contents)

#### Step 4.2: Version bump and beta deploy 🤖

- [ ] Bump `lib/version.js` (`vX.Y.Z-bNN-YYYYMMDD`) and set `RELEASE_NOTE` to describe guest play.
- [ ] Commit on the `guest-play` branch (itemized files, no wildcards), then deploy to **beta** for testing. Note: beta serves the `multiplayer` branch, so beta testing of this feature means either merging `guest-play` into `multiplayer` on beta or user's call at that time — to be confirmed at deploy time. 👤 decision point.

[Back to TOC](#table-of-contents)

#### Step 4.3: User acceptance on beta 👤

- [ ] The Owner (👤 Chris, the developer/operator — not an end-user Player) plays a game as a guest on beta, confirms the signup prompt and migration behavior, and replies "beta approved".

[Back to TOC](#table-of-contents)

#### Step 4.4: Merge to main and production deploy 🤖👤

- [ ] Merge `guest-play` → `main` (guarded by `gitm` convention), bump version again if the date changed, deploy to production, and verify anonymous play at https://cribbage.chrisk.com.

[Back to TOC](#table-of-contents)
