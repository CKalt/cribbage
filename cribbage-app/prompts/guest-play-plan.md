# Play crib as a guest without an account

## Table of Contents

<a id="toc-0"></a>
- [x] [Overview](#overview)
<a id="toc-1"></a>
- [x] [Problem Statement](#problem-statement)
<a id="toc-2"></a>
- [x] [Phase 1: Open the game to visitors 🤖](#phase-1-open-the-game-to-visitors-🤖)
<a id="toc-3"></a>
- [x] [Step 1.1: Resolve the player before mounting the table 🤖](#step-11-resolve-the-player-before-mounting-the-table-🤖)
<a id="toc-4"></a>
- [x] [Step 1.2: Make playing the primary action 🤖](#step-12-make-playing-the-primary-action-🤖)
<a id="toc-5"></a>
- [x] [Step 1.3: Keep every gameplay option available 🤖](#step-13-keep-every-gameplay-option-available-🤖)
<a id="toc-6"></a>
- [x] [Phase 2: Separate guest progress from account records 🤖](#phase-2-separate-guest-progress-from-account-records-🤖)
<a id="toc-7"></a>
- [x] [Step 2.1: Route all game persistence through the active player 🤖](#step-21-route-all-game-persistence-through-the-active-player-🤖)
<a id="toc-8"></a>
- [x] [Step 2.2: Recover one unfinished game in the same tab 🤖](#step-22-recover-one-unfinished-game-in-the-same-tab-🤖)
<a id="toc-9"></a>
- [x] [Step 2.3: Protect existing saves during account changes 🤖](#step-23-protect-existing-saves-during-account-changes-🤖)
<a id="toc-10"></a>
- [x] [Phase 3: Reserve personal services for accounts 🤖](#phase-3-reserve-personal-services-for-accounts-🤖)
<a id="toc-11"></a>
- [x] [Step 3.1: Separate public menus and account tools 🤖](#step-31-separate-public-menus-and-account-tools-🤖)
<a id="toc-12"></a>
- [x] [Step 3.2: Enforce account ownership in the API 🤖](#step-32-enforce-account-ownership-in-the-api-🤖)
<a id="toc-13"></a>
- [x] [Step 3.3: Offer an account after a game 🤖](#step-33-offer-an-account-after-a-game-🤖)
<a id="toc-14"></a>
- [x] [Phase 4: Verify and release safely 🤖👤](#phase-4-verify-and-release-safely-🤖👤)
<a id="toc-15"></a>
- [x] [Step 4.1: Automate guest and signed-in regressions 🤖](#step-41-automate-guest-and-signed-in-regressions-🤖)
<a id="toc-16"></a>
- [ ] [Step 4.2: Prepare a separate beta release 🤖](#step-42-prepare-a-separate-beta-release-🤖)
<a id="toc-17"></a>
- [ ] [Step 4.3: Accept the guest experience on beta 👤](#step-43-accept-the-guest-experience-on-beta-👤)
<a id="toc-18"></a>
- [x] [Step 4.4: Switch live traffic and verify rollback 🤖👤](#step-44-switch-live-traffic-and-verify-rollback-🤖👤)

## Overview

- [x] Overview

2027-01-01 01:22 EST — Chris selected the current branch after approving the plan and tab-only guest recovery.

**Status** · 2027-01-01 12:26 EST · Live on crib EC2 from main 40e2bf2, release 904700f, b241. Chris requested direct deployment. Beta steps superseded without claiming beta acceptance.

A new visitor should see **Play as Guest** immediately at [crib](https://cribbage.chrisk.com), choose a card size and play as many complete games against the computer as they like. A returning signed-in player should still see their usual menu, record and saved game.

**Approved guest experience**

> **Play as Guest**<br>
> No account needed. Play a full game against the computer.<br>
> Already have an account? **Sign In**<br>
> **Create Account** to keep your record and resume on another device.

| Capability | Guest | Signed in |
|---|---|---|
| Normal and Expert, all scoring, Muggins, board, card backs, settings and replay | Full access | Full access |
| Current score, pegging summary and counting history | Available during the game | Available during the game |
| Unfinished game | Best-effort recovery after refreshing this tab | Existing account save and resume |
| Lasting win, loss and forfeit records, profile and leaderboard participation | No persistent record | Existing account features |
| Account reports, replies and personal notices | No private inbox | Existing recipient access |

**Approved retention decision.** Keep one unfinished game in tab storage if available. No guest identity, cumulative guest statistics, automatic import or credit toward an account. Keep device preferences separate from player records. This release does not add a profile editor, a historical hand archive or multiplayer. Describe only the history the account actually stores.

**Next action** — Check physical phones and monitor account errors. Verify PM2 startup before a host reboot. Guest starts cannot be counted from the existing API logs.

2027-01-01 01:20 EST — Approval recorded. The Mac checkout is still on the card sizing branch. No guest branch exists yet.

[Back to TOC](#toc-0)

## Problem Statement

- [x] Problem Statement

2027-01-01 01:22 EST — Confirmed the home route login redirect, cookie renewal in withAuth, and account-only persistence on mount.

The home page currently sends every signed-out visitor to login before showing a card. Someone deciding whether they like crib must first provide an email address, confirm the account and sign in. This may discourage trial. The old traffic estimates do not establish the cause or describe current usage.

The game already runs in the browser. The main risk is that the game assumes it has a signed-in player when it loads or saves progress, records results and opens account tools. Removing the redirect alone also removes a cookie refresh used by signed-in players.

**Success criterion.** In a clean browser, a visitor can start with one primary action, play through 121 and play again without credentials, a registration detour or an account write. An existing player can resume the same hand with unchanged scores afterward. A guest without browser storage can still complete the current game.

[Back to TOC](#toc-1)

## Phase 1: Open the game to visitors 🤖

- [x] Phase 1: Open the game to visitors 🤖

2027-01-01 01:33 EST — Public entry and authenticated routes verified in the isolated Mac build.

Deliver the public entry and account boundaries together in the test build. Keep the current signed-in experience available during development.

[Back to TOC](#toc-2)

## Step 1.1: Resolve the player before mounting the table 🤖

- [x] Step 1.1: Resolve the player before mounting the table 🤖

2027-01-01 01:33 EST — Verified expired-cookie cleanup, unavailable Cognito fallback, guest entry, authenticated resume and retry on a failed account read with synthetic sessions.

Inspect `$(ggdir crib)/app/page.js`, `$(ggdir crib)/components/withAuth.jsx`, `$(ggdir crib)/contexts/AuthContext.jsx` and `$(ggdir crib)/app/login/page.js`. The home page uses the Next.js App Router, React client components and Cognito. Replace the home page’s mandatory redirect with a public entry. Leave authentication available for private screens.

Distinguish checking, signed in, signed out and temporarily unavailable. Keep the entry visible while checking. Mount the appropriate game only when the player is known or explicitly chooses guest play during an outage. Never interpret a failed account lookup as an empty account. Preserve valid token cookie renewal before account requests and clear a confirmed stale cookie on sign-out. An unavailable sign-in service must leave a guest path.

**Verify** — Open a clean tab, a valid signed-in tab and a tab with an expired session. Simulate slow or unavailable Cognito. Confirm no redirect loop, guest table flashing for signed-in players or accidental account initialization.

[Back to TOC](#toc-3)

## Step 1.2: Make playing the primary action 🤖

- [x] Step 1.2: Make playing the primary action 🤖

2027-01-01 01:26 EST — The isolated phone test reached the cut from Play as Guest using the keyboard. Signup and return worked.

In `$(ggdir crib)/components/CribbageGame.jsx`, put **Play as Guest** above secondary **Sign In** and **Create Account** links on the signed-out home page. Default to Normal and allow Expert without registration. Start the existing new-game flow directly after the guest action and any first-use card choice. Avoid a second Start button. Offer **Resume Guest Game** first when a valid tab save exists and confirm before replacing it.

Link to the existing login and signup routes. Give login, signup and recovery screens a clear path back to guest play. Keep confirmation and password recovery intact. Show a small Guest indicator in place of an email. Keep release notes, personal announcements and signup prompts from covering a first-time visitor’s Play button.

**Verify** — At 320×568 and desktop width, reach the first cut with touch or keyboard. Check the visitor sees the primary action immediately, with no mandatory account dialog. Signed-in players still see Resume Game or Start New Game.

[Back to TOC](#toc-4)

## Step 1.3: Keep every gameplay option available 🤖

- [x] Step 1.3: Keep every gameplay option available 🤖

2027-01-01 01:26 EST — Guest preferences have separate keys. Extra Large, Expert, penalty selection and blocked storage passed in Chromium.

Use the same table, rules, AI, animations and scoring handlers for both modes. Preserve the proactive first card-size choice, its menu explanation, the Muggins choice and the settings review. Sequence these after guest entry without overlapping dialogs. Provide a usable default if storage is unavailable. Keep review keys scoped to guest or the actual signed-in player. Never create an undefined player key.

Audit browser preferences in `$(ggdir crib)/components/CardSize.jsx`, the game, preview hints and `$(ggdir crib)/components/VersionNotification.jsx`. Isolate guest settings from existing signed-in preferences without resetting saved choices. Guard storage reads and writes. Keep the public version check and disabled card-back list working without account data.

**Verify** — Select Extra Large, change the penalty, view a card back, switch difficulty and play through counting. Repeat with storage denied. Sign in and confirm the previous player’s settings review and choices are unchanged.

[Back to TOC](#toc-5)

## Phase 2: Separate guest progress from account records 🤖

- [x] Phase 2: Separate guest progress from account records 🤖

2027-01-01 01:33 EST — Guest snapshots and account persistence are separated. Verified with isolated browser and handler fixtures.

Give each game one owner and one storage destination. Verify that neither can change underneath a pending save.

[Back to TOC](#toc-6)

## Step 2.1: Route all game persistence through the active player 🤖

- [x] Step 2.1: Route all game persistence through the active player 🤖

2027-01-01 01:26 EST — Guest load, save, clear and results bypass account APIs. Network assertions passed through win and forfeit.

Use a small storage interface for load, save, clear and record result in `$(ggdir crib)/components/CribbageGame.jsx`. Keep the signed-in endpoints and payloads compatible. For guests, bypass account requests before any fetch, including the mount load, debounced autosave, hidden-tab save, game end, forfeit, restart and saved-game deletion. Always settle the loading state. Keep scoring, celebrations and Play Again independent of result storage.

A guest win, loss or forfeit ends only that guest game. Show the final scores and existing in-game history. Do not create a Cognito identity, pseudo-user, shared guest file, permanent guest record or leaderboard entry. No account schema change or data migration is needed.

**Verify** — Watch requests from first load through a forfeit and replay. Confirm zero guest reads or writes to game-state and game-stats, including on tab hide. Compare account files before and after a guest-only run.

[Back to TOC](#toc-7)

## Step 2.2: Recover one unfinished game in the same tab 🤖

- [x] Step 2.2: Recover one unfinished game in the same tab 🤖

2027-01-01 01:31 EST — Real guest cut, deal, discard, starter, pegging and refresh passed. Simulated guest counting restored after a successful challenge with correct scores. Corrupt and unavailable storage cases passed.

Reuse `$(ggdir crib)/lib/gameStateSerializer.js` and the existing restore path. Store only a versioned guest snapshot in a dedicated sessionStorage key. Include the current score, difficulty, dealer, hands, phase, pending claim, Muggins catch state and any required continuation. Use settled save points so a reload cannot repeat a score or resume a half-finished animation. Never include tokens, email, private reports or account history.

Explain “This game can resume in this tab. Sign in for saved progress across devices.” Browser session restoration can retain tab storage. Never promise deletion on tab close. Clear the snapshot on completion, confirmed replacement, forfeit or successful sign-in. Cancel delayed writes before clearing. If storage is blocked or full, keep playing in memory and explain that refreshing can lose this game. Discard only an invalid guest snapshot. Review broad storage clearing in `$(ggdir crib)/app/error.js` and `$(ggdir crib)/app/global-error.js`.

**Verify** — Reload after discards, midway through pegging, with a pending Muggins decision and during crib counting. Check that the score and next action appear once. Finish, refresh and confirm no completed game returns. Repeat with corrupt and unavailable storage.

[Back to TOC](#toc-8)

## Step 2.3: Protect existing saves during account changes 🤖

- [x] Step 2.3: Protect existing saves during account changes 🤖

2027-01-01 01:33 EST — Cancelled login preserved the hand. Sign-in discarded the guest snapshot and restored a 33-point account. Switched identities with a delayed read, then logged out without a result write. Real Cognito remains a beta check.

On a mid-game sign-in or signup, explain the consequence before leaving and offer **Keep Playing**. Preserve the guest snapshot through cancellation, failed sign-in and the existing signup → confirmation → login flow while the tab survives. For memory-only play warn before navigation. On successful authentication, enter the account menu and load only its own saved game. Do not upload guest hands or convert guest totals into account wins. Explain that recorded games begin when signed in.

Scope timers, request responses and component state to the current account or guest session. On logout, account switch or a change in another tab, prevent stale callbacks from saving under a different identity. Clear private UI, history and pending dialogs before rendering a fresh guest entry. If an account expires mid-hand, pause account saves and offer reauthentication without silently losing the hand or recording a forfeit.

**Verify** — Start with an account saved mid-hand, sign out, play a guest hand, cancel login, then sign in. Confirm the original account cards and scores remain intact. Repeat with two tabs, a delayed response and two different test accounts.

[Back to TOC](#toc-9)

## Phase 3: Reserve personal services for accounts 🤖

- [x] Phase 3: Reserve personal services for accounts 🤖

2027-01-01 01:31 EST — Verified private route denials, separation of player data and the optional guest invitation. Guest standings are omitted because the existing response contains emails.

Keep public gameplay independent of private data. Make the benefits of an account visible without interrupting a hand.

[Back to TOC](#toc-10)

## Step 3.1: Separate public menus and account tools 🤖

- [x] Step 3.1: Separate public menus and account tools 🤖

2027-01-01 01:26 EST — Guest menu excludes private reports, leaderboard and account actions. Guest network tests saw only the public configuration request.

Guests retain all play controls, settings and in-game summaries. Replace Logout with account links. Offer a plain explanation beside saved records and profile actions. Suppress private report polling, My Bug Reports, reply badges, personal messages, account stats and admin controls. Keep existing signed-in reporting, screenshots and replies working. Never submit reports under a fabricated identity. Keep public help accessible.

The existing leaderboard response contains emails or user IDs. Do not expose that response to guests. Offer read-only public standings only with a server-produced safe display name or anonymous rank and public scores. Otherwise omit the guest standings link until a safe response exists. Only signed-in games may enter rankings.

**Verify** — Open every guest menu and inspect its network requests. No personal identity, inbox data or private standings fields appear. Confirm normal signed-in and authorized admin controls still work.

[Back to TOC](#toc-11)

## Step 3.2: Enforce account ownership in the API 🤖

- [x] Step 3.2: Enforce account ownership in the API 🤖

2027-01-01 01:31 EST — The Mac API uses aws-jwt-verify for Cognito ID tokens. Thirteen unauthenticated requests were denied. A separate disposable data test with stubbed identities verified expired-session denial, two players, report ownership and administrator access. Verify real Cognito and existing tabs on beta before public cutover.

Check the actual serving API before release. The repository handlers in `$(ggdir crib)/app/api/game-state/route.js` and `$(ggdir crib)/app/api/game-stats/route.js` decode token payloads. Some report and admin routes use supplied email addresses. Replace reliance on client identity with server-side Cognito verification using a maintained verifier, the configured pool, expected app client, token use and expiry. Resolve ownership from the verified identity before any file access. Enforce report ownership and admin roles separately. Reject unauthorized requests without creating data. Keep the existing public read of disabled card IDs and version information separate from admin writes.

Inventory `$(ggdir crib)/app/api` routes, including leaderboard, report attachments, replies, archive and seen actions. Keep public error reporting minimal, excluding private game snapshots and credentials. Coordinate session renewal for signed-in clients. Document compatibility for already-open games before enabling stricter checks. No broadening of guest permissions to keep old clients working.

**Verify** — In isolated tests, missing or expired credentials receive 401 on private routes. Wrong owner or non-admin access receives denial. A valid member can access only their own records and public settings still load. Confirm denied reads create no user file and denied writes change no existing file.

[Back to TOC](#toc-12)

## Step 3.3: Offer an account after a game 🤖

- [x] Step 3.3: Offer an account after a game 🤖

2027-01-01 01:26 EST — Guest win at 121 showed the optional inline invitation. Dismissal and replay passed.

Keep **Play Again** primary after every guest game. Add one optional inline invitation per tab session after a completed game, with **Create Account**, **Sign In** and **Not Now**. Suggested copy is “Want to keep your record? Create an account to save future results and resume games across devices.” Do not promise retroactive credit. Leave account links in the menu after dismissal.

**Verify** — Finish a guest game and start another immediately. Decline the invitation and confirm no repeat interruption, forced login, artificial play limit or signup requirement after a win, loss or forfeit.

[Back to TOC](#toc-13)

## Phase 4: Verify and release safely 🤖👤

- [x] Phase 4: Verify and release safely 🤖👤

2027-01-01 12:26 EST — Chris requested gitm and deployment on main. The direct release replaced the public beta sequence. No user beta acceptance recorded. The release and isolated checks are complete.

Treat beta testing, Chris’s acceptance and the public switch as separate milestones. Record dates, evidence and commit IDs here as work proceeds.

[Back to TOC](#toc-14)

## Step 4.1: Automate guest and signed-in regressions 🤖

- [x] Step 4.1: Automate guest and signed-in regressions 🤖

2027-01-01 01:35 EST — The Mac production build passed with synthetic Cognito configuration. All 93 tests passed in 50.4 seconds, including guest recovery, private API isolation, account transitions, one result POST after a signed-in win, both dealers, tied cuts, heels, Go, 31, parallel tracks, nobs, Muggins, crib, card sizes and notices. The four transition checks also passed separately. Changed-file ESLint reported zero errors and 15 warnings about hook dependencies and image usage. Stopped the isolated server. Real Cognito, older open tabs and physical phones await beta. Existing tabs use the cookie fallback and need an unexpired ID token. Check renewal before a live switch.

Add `$(ggdir crib)/test-bin/guest-play.spec.js` and extend `$(ggdir crib)/test-bin/helpers/isolated-game.js` with a genuinely signed-out fixture. The current helper seeds a signed-in identity. Keep external services mocked, use disposable test records and isolate server authorization tests from live data. Run the production build, changed-file lint and existing card size, Muggins, personal notification and authentication regressions against the Mac test instance. Check older tests for assumptions that every visitor must reach login.

Cover the entry, privacy and transition checks above. Play both dealer positions and difficulties. Include cut ties, starter jacks, pegging Go and 31, counting progression, nobs, Muggins undercounts and overcounts, crib, board tracks, a win at 121 and replay. Verify no duplicated scoring during refresh. Test narrow phones, landscape, desktop, keyboard focus and blocked storage. Test a returning account with an existing saved game and exactly one recorded result.

**Pass condition** — No private guest calls, no lost account state, no score written twice, and no account prompt blocking a hand. Attach test totals and any outstanding physical-device checks to this step.

[Back to TOC](#toc-15)

## Step 4.2: Prepare a separate beta release 🤖

- [ ] Step 4.2: Prepare a separate beta release 🤖

2027-01-01 12:26 EST — Superseded by direct deployment. Beta on 3001 stayed unchanged. The isolated EC2 candidate on 3321 passed all 13 guest tests. Real Cognito sign-in with disposable storage verified the older cookie save, bearer resume at 32 points, one win and cleanup before connecting the authoritative data.

Use Chris’s selected branch and explicitly list staged files. Create new commits and review the full diff against the running build. Confirm which pending changes are included. After beta deployment approval, bump `$(ggdir crib)/lib/version.js` and prepare an isolated EC2 beta build with separate game data and test identities. Verify the actual beta web, API, Cognito and storage targets before testing. Do not point test writes at live data.

The last recorded crib rollout served live web b240 on 3320, most API requests on 3000 and beta on 3001. Recheck those mappings. A web-only switch would leave changed private handlers inactive. Exercise the candidate API with the candidate interface, and retain the previous beta for rollback.

**Verify** — Check the beta version and assets, play as a fresh visitor, then sign into a test account. Compare live process identities and account records before and after testing.

[Back to TOC](#toc-16)

## Step 4.3: Accept the guest experience on beta 👤

- [ ] Step 4.3: Accept the guest experience on beta 👤

2027-01-01 12:26 EST — Skipped at Chris’s request for deployment on main. Physical-device acceptance remains unverified.

Chris opens the beta in a private phone browser. Confirm the invitation to play is immediately clear, choose a card size, finish a game without email and play again. Refresh a hand and check the recovery explanation. Try a guest game on desktop and sign into an account with a saved hand. Confirm the guest result never appears in that account and the saved hand remains intact.

**Decision** — Record acceptance or specific issues here. Confirm the tab-only recovery and no-import wording. Request separate public deployment approval after acceptance.

[Back to TOC](#toc-17)

## Step 4.4: Switch live traffic and verify rollback 🤖👤

- [x] Step 4.4: Switch live traffic and verify rollback 🤖👤

2027-01-01 12:26 EST — Merged and pushed main 40e2bf2, including guest play, expired notice cleanup and b241. Verified archive checksum and EC2 build-1798823802432. Backed up data, reports and Nginx configuration. Retained 65 static files. With no active API connections, reloaded Nginx gracefully to serve web and API on 3321 from cribbage-web-b241. Confirmed old workers drained and stopped the former API on 3000. Public HTML matched the candidate, 18 assets loaded, anonymous game-state returned 401 and phone-sized guest play reached pegging through refresh without private calls. All 15 data files including nine saves and six statistics rows, plus the reports, matched the backups byte for byte. No live test result was written. Old tabs require a valid cookie. Reopen after sign-in if expired. Rollback uses b240 on 3320, the original PM2 cribbage API on 3000 and cribbage.conf.pre-b241 after Nginx validation. Drain writes before changing owners and retain current data. Shared PM2 startup configuration was not changed. Verify after reboot.

After explicit approval, back up the active data, deployment configuration and version identifiers. Keep previous assets available for open tabs. Prepare a compatible API cutover with one authoritative store and a single active writer, draining old requests before changing ownership. Never replace newer records with the backup. Verify a signed-in game opened before the switch can still save. Pause rollout if session renewal or data continuity is uncertain.

Verify public guest entry and one hand with account writes blocked. Verify a controlled signed-in resume, scores and result recording, compare active saves and statistics with the baseline allowing for real play, and check error rates. If sign-in, saves, scoring or privacy regress, restore the prior compatible routes and web build while preserving current player data. Record the deployed commit, build, verification evidence and rollback target.

**Follow-up** — Compare equivalent pre-release and post-release periods using available aggregate counts of home visits, game starts and completions. First check what existing logs can measure. A page visit alone does not demonstrate play. If game starts are invisible, propose anonymous aggregate counts for separate approval. Avoid new tracking identifiers and report inconclusive results honestly.

[Back to TOC](#toc-18)
