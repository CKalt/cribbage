# Adjustable card sizes for crib

## Table of Contents

<a id="toc-0"></a>
- [ ] [Overview](#overview)
<a id="toc-1"></a>
- [ ] [Problem Statement](#problem-statement)
<a id="toc-2"></a>
- [x] [Phase 1: Agree on the reading experience 👤🤖](#phase-1-agree-on-the-reading-experience-👤🤖)
<a id="toc-3"></a>
- [x] [Step 1.1: Review sizes and wrapping 👤](#step-11-review-sizes-and-wrapping-👤)
<a id="toc-4"></a>
- [x] [Step 1.2: Capture the current game layout 🤖](#step-12-capture-the-current-game-layout-🤖)
<a id="toc-5"></a>
- [x] [Phase 2: Add the size control and card dimensions 🤖](#phase-2-add-the-size-control-and-card-dimensions-🤖)
<a id="toc-6"></a>
- [x] [Step 2.1: Define dimensions for each card role 🤖](#step-21-define-dimensions-for-each-card-role-🤖)
<a id="toc-7"></a>
- [x] [Step 2.2: Add the menu preference and preview 🤖](#step-22-add-the-menu-preference-and-preview-🤖)
<a id="toc-8"></a>
- [x] [Phase 3: Fit the table and preserve motion 🤖](#phase-3-fit-the-table-and-preserve-motion-🤖)
<a id="toc-9"></a>
- [x] [Step 3.1: Lay out hands and piles by available width 🤖](#step-31-lay-out-hands-and-piles-by-available-width-🤖)
<a id="toc-10"></a>
- [x] [Step 3.2: Protect selections and action controls 🤖](#step-32-protect-selections-and-action-controls-🤖)
<a id="toc-11"></a>
- [x] [Step 3.3: Keep flights aligned during resizing 🤖](#step-33-keep-flights-aligned-during-resizing-🤖)
<a id="toc-12"></a>
- [ ] [Phase 4: Verify and release 👤🤖](#phase-4-verify-and-release-👤🤖)
<a id="toc-13"></a>
- [ ] [Step 4.1: Exercise the layout matrix 🤖](#step-41-exercise-the-layout-matrix-🤖)
<a id="toc-14"></a>
- [ ] [Step 4.2: Play through both dealer positions 👤](#step-42-play-through-both-dealer-positions-👤)
<a id="toc-15"></a>
- [x] [Step 4.3: Record approval and hand off deployment 🤖👤](#step-43-record-approval-and-hand-off-deployment-🤖👤)

## Overview

Give players a **Card size** setting in the existing three-dot menu, available before and during a hand. Show a sample 10♥ and A♠ beside the choices so players can judge both rank and suit. Keep today’s appearance as Standard. Offer Large and Extra Large with predictable wrapping on phones.

**Implementation status** · 2027-01-01 01:07 EST · crib · EC2 live b240 deployed from adjustable-card-sizes commit 636c3aa including painted card correction 83e5e53. Beta unchanged.

**Next action** — Finish physical phone acceptance and remaining manual checks in Steps 4.1 and 4.2.

[Back to TOC](#toc-0)

## Problem Statement

Enlarging just the white face would leave the back, selection outline, animation and landing slot at different sizes. Increasing overlap previously made cards difficult to read on phones (28e7e7e reverted by 2e7cfe9). A player must be able to read and tap every card, including two adjacent selected cards, and still get to the next action.

Source inspection on 2026-12-12 found these dependencies. Pixel equivalents assume a 16px root. Actual face widths depend on content.

| Location | Current behavior | Consequence |
|---|---|---|
| `$(ggdir crib)/components/PlayingCard.jsx` | Medium face has a 36px minimum, 18px type and padding. Face-down always requests medium. PlayedCard and CutCard have independent styles. | Measure the widest 10 and both suit colors. Resizing the default alone misses played cards and the starter. |
| `$(ggdir crib)/components/CardBack.jsx` | Medium 40×56, large 48×64, separate icon metrics and preview. | Keep back art inside its box through a flip. |
| `$(ggdir crib)/components/CribbageGame.jsx` | Each dealer has a 40×56 deck and 48×64 crib stack. The outer group wraps while the hand stays on one line. The hidden hand anchors crib reveal. | Reserve space for the pile, stacked offsets, labels and invisible targets. |
| `$(ggdir crib)/components/FlyingCard.jsx` and `$(ggdir crib)/app/globals.css` | Body portal, measured rectangles, 40×56 fallback and a pegging flight ending at 0.6 scale. | Scoped CSS may miss the overlay. A fixed ratio can miss a resized destination. |
| `$(ggdir crib)/components/CribbageGame.jsx` | Fixed action bar with an h-20 spacer and a w-48 menu. | Wrapped content can exceed the allowance. Keep the size control reachable in short landscape views. |

[Back to TOC](#toc-1)

## Phase 1: Agree on the reading experience 👤🤖

- [x] Phase 1: Agree on the reading experience 👤🤖

2026-12-12 17:59 EST — Approval and Standard baseline recorded.

Confirm the proposal and establish a measured baseline before changing the layout.

[Back to TOC](#toc-2)

## Step 1.1: Review sizes and wrapping 👤

- [x] Step 1.1: Review sizes and wrapping 👤

2026-12-12 17:59 EST — Chris selected adjustable-card-sizes via gitcb. Verified with gitb.

2026-12-12 17:53 EST — Chris approved the plan and requested implementation. gitb reports main. Branch authorization requested.

Approve or revise these starting targets. Screen measurements and Chris’s reading comfort determine final values.

| Choice | Hand and revealed crib | Rank and suit | Played cards | Starter |
|---|---|---|---|---|
| Standard | Existing styles | Existing | Existing | Existing |
| Large | 100×140 | 44px | 64×92 with 30px type | 100×140 |
| Extra Large | 120×168 | 52px | 80×112 with 36px type | 120×168 |

Express targets in rem. Enlarge both hands, matching backs, played cards, starter and revealed crib. Keep deck and face-down crib compact as landmarks. Keep the already enlarged dealer comparison (64×90), deck-cut variants, painting preview, admin samples, board and score typography independent. Check their fit alongside enlarged cards.

Prefer a second row over reducing the requested size. Allow vertical scrolling on short screens. Keep the choice on this browser across sessions. Record Chris’s explicit implementation approval and selected branch before code changes.

[Back to TOC](#toc-3)

## Step 1.2: Capture the current game layout 🤖

- [x] Step 1.2: Capture the current game layout 🤖

2026-12-12 17:53 EST — Mac crib dev on loopback port 3314 with synthetic identity and intercepted API and external calls. Captured temporary Chromium screenshots at 320×568 for both dealers during deal, discard with selected ends, starter, play and each count resume attempt. Standard painted backs use 40px slots, faces measured 36–39px. Discard bar measured 61px. A long pegging award measured 165px against 80px reserved. Existing defect in CribbageGame resumeGame around line 689 — the debug log reads block-scoped turn and isComputerCounting outside their scope. Counting captures reflect this exception and cannot establish successful recovery.

Verify gitb and the current source. Before running tests confirm the Mac crib dev server, isolated game data and mocked auth/API targets. Avoid live Cognito, user saves and external reporting. Capture Standard measurements and screenshots for both dealers across deal, discard, starter, pegging and all three counts. Include the widest rank, selected edges, painting backs and the tallest action bar. Record existing defects separately so Standard comparisons are meaningful.

[Back to TOC](#toc-4)

## Phase 2: Add the size control and card dimensions 🤖

- [x] Phase 2: Add the size control and card dimensions 🤖

2026-12-12 18:01 EST — Card roles and menu wired to a browser-only preference.

Make the setting reversible and independent of game state. Keep enlarged choices out of release until layout and animation checks pass.

[Back to TOC](#toc-5)

## Step 2.1: Define dimensions for each card role 🤖

- [x] Step 2.1: Define dimensions for each card role 🤖

2027-01-01 01:04 EST — The shared crop detector checks consecutive lines for the outer cream edge. Regenerate display bounds with the project virtual environment using python src/crop_painting.py --display-bounds. Only Harvest had excess canvas. Excluded 88 rows while preserving the full cream margin. Card previews now open above the game controls.

2026-12-31 23:29 EST — Reports #153 and #154 · Replaced conflicting display classes on both cut card faces with a single inline flex column. The suit sits below the rank.

2026-12-31 23:22 EST — Report #152 supersedes the fixed comparison sizes for enlarged settings. The starter reference hand now uses ordinary hand cards. Dealer comparisons and all five cut reveals use the selected enlarged dimensions and type. Standard cut reveals and comparisons retain their original sizes. Adjusted deck clearance, starter centering and the isometric tap target.

2026-12-19 11:38 EST — Doubled enlarged dimensions and type at Chris’s request. Standard unchanged.

2026-12-12 18:01 EST — Chromium measured 50×70 Large faces and 60px Extra Large width. Matched backs and removed inline baseline space.

Define scoped card variables in `$(ggdir crib)/app/globals.css` for width, height, font, line spacing, padding and gap. Apply them through the game wrapper and the face/back components identified above. Preserve Standard styles. Use border-box sizing for enlarged slots and the same footprint for hidden, face-down, face-up and revealed forms. Pass the role to CardBack instead of hardcoding medium. Fit icons, SVG and paintings without cropping. Reserve outlines outside the text area. Keep layout sizing independent of hover and flip transforms.

Verify by flipping six cards with a 10 at either end. No slot may move during the flip and no glyph may be clipped.

[Back to TOC](#toc-6)

## Step 2.2: Add the menu preference and preview 🤖

- [x] Step 2.2: Add the menu preference and preview 🤖

2026-12-19 11:38 EST — First choice now required per browser. Confirmation explains ⋮ → Card Size. Existing selections skip this flow.

2026-12-12 18:01 EST — Size choice persisted across fixture reload and retained the selected discard.

In `$(ggdir crib)/components/CribbageGame.jsx`, open a scrollable Card size panel from the existing menu. Use labelled radio buttons, a visible current value, a noninteractive sample using the real renderer, Apply, Cancel and Reset to Standard. Support keyboard navigation, Escape and focus return. Keep the menu itself scrollable within the viewport.

Read a validated `cribbage-card-size` preference after mount, before measuring the first deal. Missing or invalid values prompt for an explicit choice. Catch storage errors and retain the choice for this session. Apply only when safe per Step 3.3. Cancel leaves the table unchanged. Keep preferences outside game serialization, scoring effects and component keys.

Verify by changing size with one discard selected, cancelling a different choice, refreshing and resuming. The size should persist and changing it alone must preserve the current selection, score and turn.

[Back to TOC](#toc-7)

## Phase 3: Fit the table and preserve motion 🤖

- [x] Phase 3: Fit the table and preserve motion 🤖

2026-12-12 18:02 EST — Responsive layout and measured flights implemented. Matrix verification follows.

Make every game phase playable at the requested size and keep the surrounding UI readable.

[Back to TOC](#toc-8)

## Step 3.1: Lay out hands and piles by available width 🤖

- [x] Step 3.1: Lay out hands and piles by available width 🤖

2026-12-19 11:38 EST — Updated wrap thresholds for both presets and allowed two cards per row on narrow phones.

2026-12-12 18:01 EST — Extra Large rendered 3+3 at 320 and 390px and six across at 600px.

Use the inner hand region as the width budget after padding and selection clearance. For enlarged cards start with an 8px gap. Six 120px cards need 760px and three need 376px before outer clearance. Fit the hand first. Place the dealer’s compact pile alongside only if the full row, gap, label and stack offsets fit. Otherwise place the pile on its own line. When the hand alone exceeds the budget use a centered 3+3 for six or 2+2 for four. For fewer cards use as many columns as fit. Reduce columns further at high zoom. Preserve DOM order and avoid horizontal page scroll.

Apply the same layout to both dealers and their hand/crib grid layers. Keep direct card children in place for indexed animation targets. Reserve the final four crib slots before revealing the first card. Keep layout stable across deal, flips and pending discards. Give played cards their own readable spacing in both play areas, replacing the fixed negative margin and 40px minimum height for enlarged sizes. Check that a wrapped row never hides the count or starter.

[Back to TOC](#toc-9)

## Step 3.2: Protect selections and action controls 🤖

- [x] Step 3.2: Protect selections and action controls 🤖

2026-12-12 18:01 EST — Measured bar clearance, reserved selection gaps and moved the enlarged pegging hint below the hand.

Reserve space for the 4px ring, upward lift, hover and alternating 4px offsets. If the 110% selected scale covers neighbors, keep the ring and lift and remove the extra scale in enlarged modes. Constrain the pegging hint to the hand area and allow wrapping. Check first and last cards, both rows and adjacent selections with touch and mouse.

Measure the rendered bottom bar when its buttons change or wrap. Replace the fixed spacer where necessary with measured clearance including the safe area and scroll padding. Keep the last hand row, six-column score selector, Accept, Go, Muggins and Continue reachable without reducing control size. Check board zoom, score history, messages and header scores on short screens. Prevent focus or automatic scrolling from disrupting an active tap.

[Back to TOC](#toc-10)

## Step 3.3: Keep flights aligned during resizing 🤖

- [x] Step 3.3: Keep flights aligned during resizing 🤖

2026-12-26 17:33 EST — Reproduced missed pegging landings during scrolling. Mounted the overlay after the table and tracked actual slot bounds for all three sizes. Reserved played and crib cards, aligned the pile offsets, matched discard selection order and sequenced delayed computer discards before the cut. Scoring and turn rules unchanged.

2026-12-12 18:02 EST — Extra Large pegging measured 60×84 to 40×56. Resizing mid-flight yielded one 10 and count 10. Moved the existing resume debug log inside its variable scope to allow count verification.

Measure the actual deck, card, crib and played-card destination immediately before each flight for either dealer. Pass explicit dimensions and type into the body portal. Replace the fixed shrink ratio for enlarged pegging with measured start and destination geometry. Ensure the selected card measurement includes its visual transform only once. Refresh the cached crib pile position after reflow.

Queue the latest size request through a deal, flip, discard, pegging flight or crib reveal. Indicate when it will apply. Commit it once the sequence settles, before the next measurement. For unavoidable rotation or resize during a flight, settle the visual via the existing single completion path and remeasure the next target. Preserve immediate source removal, zoom pause, timeout recovery and stale callback guards. Never replay a game action to fix a visual position.

Verify by rotating mid-deal and changing size during each flight type. Check one landing, one score and one progression per action, with no ghost or stuck hidden card.

[Back to TOC](#toc-11)

## Phase 4: Verify and release 👤🤖

- [ ] Phase 4: Verify and release 👤🤖

Keep automated results, player acceptance, commit and deployment as separate milestones.

[Back to TOC](#toc-12)

## Step 4.1: Exercise the layout matrix 🤖

- [ ] Step 4.1: Exercise the layout matrix 🤖

2027-01-01 01:07 EST — The b240 build passed 48 browser tests and three crop tests. Verified the public Harvest preview in a simulated counting game at 390×720 with API writes blocked. The rounded cream margin remained visible on all sides and the game no longer showed through.

2027-01-01 01:04 EST — All 17 originals and WebPs checked. Three crop tests and 48 isolated browser checks passed. After adjusting the rounded corners, rebuilt, reran the Harvest check and inspected the phone-sized preview. Lint reported 14 warnings and no errors. Physical phone and public acceptance pending.

2026-12-31 23:56 EST — Release b239 passed all 47 isolated Chromium tests. Verified all 19 public page assets and a simulated counting hand at 390×844 using the public bundle with API calls and writes intercepted. The Extra Large 4♥ measured 120×168 with the heart below the rank.

2026-12-31 23:29 EST — Reports #153 and #154 · The counting regression test failed before the fix and passed afterward at all three sizes at 390×844. Verified the suit clears the rank and both are centered. Mac production build, changed-file lint and all 47 isolated Chromium checks passed. Physical phone acceptance pending.

2026-12-31 23:22 EST — Report #152 · Mac production build and all 46 isolated Chromium tests passed, including four viewport widths, three sizes, both cutters, five reveal styles and final starter alignment. Changed-file lint had zero errors and 14 warnings. Physical phone verification remains pending.

2026-12-31 17:54 EST — Mac production build passed. All 37 isolated Chromium tests passed, including report 151, wins at 121, saved claims, penalty changes, both AI levels, per-player review, legacy polling and animation geometry. Lint reported 13 warnings and zero errors. Physical device and broader game acceptance remain separate.

2026-12-26 17:33 EST — Mac production build passed with synthetic sign-in and mocked game APIs. All 24 isolated Chromium checks passed. Measured final positions and dimensions within one CSS pixel for deal, discard, both pegging rows and crib reveal at all three sizes. Covered scrolling, narrow and desktop layouts, double tap and Play Card. Changed-file lint had 0 errors and 15 warnings. No physical device or EC2 acceptance testing of this correction.

2026-12-19 11:38 EST — Mac build passed. All ten isolated Chromium tests passed including first choice, confirmation, reload, enlarged sizing and wrapping. Broader scenarios below remain pending.

2026-12-12 18:06 EST — Mac crib synthetic Chromium fixtures on port 3314. Nine tests passed twice (18/18) after guarding simultaneous CPU and player discard flights. Covered five viewports across three presets, wrap boundary, 200% root text, saved preferences, Cancel, Escape, blocked writes, action clearance, both deals, discard, rotation while pegging and count resume for both dealers. Added score grid and status wrapping for narrow widths. Mac build and git diff --check passed. Changed JS/JSX had zero lint errors. Project lint still has 19 errors and 32 warnings. Remaining checks include actual browser zoom, full Go, muggins and next-deal progression, changing the setting during each flight type, and broader isolated regressions. No live services tested.

Add `$(ggdir crib)/test-bin/card-size.spec.js` using isolated Playwright fixtures. Run each preset at 320×568, 390×844, 844×390, 768×1024 and 1366×768. Test just above and below measured wrap thresholds, enlarged browser text and 200% zoom. Compare Standard to Step 1.2. Record viewport, preset, phase and screenshots for failures.

Assert no horizontal overflow, all ranks and suits inside their cards, unobstructed hit targets, stable flip slots and a scroll position exposing the last control above the bar. Check reset, storage failure, reload, repeated changes and resize during animations. Exercise both dealers, ordinary and painting backs, two-card discard, single legal play, two-tap pegging, Go, score acceptance, counting, muggins and next deal. Compare game state before and after a size-only change. Run lint, build and isolated existing regressions. Record actual results and gaps.

[Back to TOC](#toc-13)

## Step 4.2: Play through both dealer positions 👤

- [ ] Step 4.2: Play through both dealer positions 👤

On a phone and desktop, start with Standard, switch to Large and Extra Large and choose the smallest size that feels comfortable. Read every rank and suit at normal viewing distance. Select two adjacent cards, change the selection, discard, cut, peg and count through the crib. Repeat with the other dealer. Try a board zoom during the deal, rotate the phone, open the score history and resume a saved hand. Confirm the larger size helps without excessive scrolling or mistaken taps. Record Chris’s preferred setting and any crowding by screen and phase. Retest adjustments before sign-off.

[Back to TOC](#toc-14)

## Step 4.3: Record approval and hand off deployment 🤖👤

- [x] Step 4.3: Record approval and hand off deployment 🤖👤

2027-01-01 01:07 EST — Chris approved b240. Pushed 636c3aa, verified the archive and dependency manifests and deployed EC2 build-1798783553435 on loopback 3320 under cribbage-web-b240. All 58 previous assets retained. After graceful Nginx reload the public HTML matched the candidate, all 19 assets loaded and the version endpoint confirmed b240. All 15 statistics records and 10 saves matched the restricted pre-switch backup. The original API stayed on 3000 and beta stayed on 3001. For rollback restore cribbage.conf.pre-b240, validate and gracefully reload Nginx to serve b239 on 3319. Keep the current data. PM2 startup settings unchanged. Verify the web and API listeners after reboot.

2026-12-31 23:56 EST — Chris approved the live rollout of #152–154. Pushed 0021adb, checked archive integrity and dependency manifests, built build-1798779282709 on EC2 and retained all 52 prior assets. The EC2 login lacked a crib shortcut, so temporary shell mappings used verified process directories. PM2 cribbage-web-b239 serves loopback 3319. Nginx validated and reloaded gracefully. Public HTML matched the candidate and the version endpoint confirmed b239. The original API stayed on 3000, beta remained on 3001 and b238 stayed available on 3318. Compared against the restricted pre-switch backup in the b239 release. All 15 statistics records matched and all 10 saves remained, including an older b236 session that advanced two points after the switch. For rollback restore the cribbage.conf.pre-b239 backup, validate and gracefully reload Nginx without touching game data. Shared PM2 startup configuration was left unchanged. Verify b239 and the API after reboot.

2026-12-31 17:54 EST — Chris approved production release with Muggins, menu changes and first-launch review. Mac commits 09cd2b0 and 049024e pushed on adjustable-card-sizes. EC2 build-1798757533412 serves https://cribbage.chrisk.com through PM2 cribbage-web-b238 on loopback 3318. Nginx keeps all API requests except version on the existing cribbage process at 3000. Keep both processes running. The Git main branch was not changed. No PM2 startup or shared process dump changes made. After reboot verify both processes and restore the b238 web service from the release archive directory if needed.

The pre-switch data backup is under pre-switch in the b238 working directory. All 15 statistics records matched and 10 saves remained. An active b236 game continued saving without score loss. All legacy assets were retained. Public HTML matched the candidate and all referenced CSS and JS returned 200. A simulated account with writes blocked verified both choices, instructions and persistence on the public build. For rollback restore the Nginx cribbage.conf.pre-b238 backup, validate and gracefully reload Nginx. Keep player data in place.

- [x] Step 4.3.1: Deploy a separate EC2 test instance 🤖

2026-12-26 17:54 EST — Chris approved the public beta switch. PM2 cribbage-card-test-c4d6d7a serves build-1798325035334 on port 3001. Public HTML and animation CSS matched the candidate SHA-256 checksums. Both sites returned 200 for game, login and version. Live PID 4038246 unchanged. Beta retains its separate saves through the previous release directory. Preserve that directory. For rollback stop the new process and restart cribbage-card-test. PM2 reboot persistence unchanged. Authenticated acceptance pending.

2026-12-26 17:44 EST — Chris confirmed push and the Mac tracking reflog recorded c4d6d7a by push. Verified EC2 archive checksum and matching dependency manifests. Built build-1798325035334 and tested on loopback port 3315. Game, login and version returned 200 and the served CSS included measured crib flight scaling. Temporary process stopped. Candidate reuses existing beta data through a symlink, so retain the previous beta directory. Live data remains separate. Public beta and live processes unchanged. Public rollout and acceptance pending.

2026-12-26 17:39 EST — Chris approved the commit. Recorded animation fix 4ed33a7 on adjustable-card-sizes. Push, beta rollout and player acceptance remain pending.

2026-12-22 16:07 EST — Chris requested a running test instance on the live crib EC2 host. Verified the release archive checksum for fa1685c, matched package and lock files and built with a memory limit. PM2 cribbage-card-test runs independently on port 3001 with fresh data and beta Cognito settings. Beta and live share Cognito. Public HTTPS game and login routes returned 200 on both sites. Beta reported v0.3.0-b237-20261221 and live reported v0.3.0-b236-20260522 with unchanged PID 4038246. No authenticated playthrough performed. PM2 monitors the test process. Reboot persistence was not changed. For approved rollback, stop only cribbage-card-test and restart the preserved cribbage-beta process at 6bc4fd0, then verify beta b21 and the live version. Leave test saves intact.

2026-12-21 15:02 EST — Chris confirmed push and approved temporarily replacing multiplayer beta. Mac tracking ref fa1685c records update by push. EC2 PM2 under chris has separate checkouts, dependencies and writable beta storage with no shared top-level data entries. Both configurations name the same Cognito pool. Beta rollback is multiplayer 6bc4fd0 on port 3001. Preserve existing missing data/.gitkeep, identical in both trees. Remote ggmap lacks crib shortcuts, so resolve beta via the running PM2 working directory in a subshell. No EC2 write or restart performed.

2026-12-21 11:15 EST — Chris requested a separate EC2 test endpoint. Mac code commit 4f98c7c carries v0.3.0-b237-20261221. Nginx on the crib EC2 host routes the live site to port 3000 and beta.cribbage.chrisk.com to port 3001. Beta currently serves multiplayer b21. The hostname SSH key differs from the Mac record. The address matched the existing trusted IP key. Read-only inspection confirmed both listeners. The documented EC2 login lacks ggmap and the service owner login was unavailable. Test storage and authentication isolation are unverified. No server changes made.

Record automated evidence and Chris’s acceptance separately. On request, verify the chosen Mac branch, stage only individually named changes and create a new commit. Record the hash and ask Chris to deploy. Chris owns the Mac push and live crib pull and deployment on PG2. Record deployment only after confirmation. For immediate relief use Reset to Standard. If a regression persists, prepare a corrective commit through the same review process. No saved-game migration is planned.

[Back to TOC](#toc-15)
