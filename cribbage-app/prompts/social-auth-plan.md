# Social Authentication (Google & Facebook) - Implementation Plan

**Created**: 2026-08-14
**Author**: Claude Code
**Status**: Awaiting user approval
**Branch**: `social-auth` (per plan-name convention)
**Depends on**: `guest-play-plan.md` is independent but should merge first to avoid conflicts in the login/signup pages.

---

## Table of Contents

- [Overview](#overview)
- [Terminology](#terminology)
- [Problem Statement](#problem-statement)
- [ ] [1. Phase 1: AWS Cognito and Provider Configuration](#phase-1-aws-cognito-and-provider-configuration)
  - [ ] [1.1 Create Cognito user pool Hosted UI domain 🤖](#step-11-create-cognito-user-pool-hosted-ui-domain-🤖)
  - [ ] [1.2 Create Google OAuth client 👤🤖](#step-12-create-google-oauth-client-👤🤖)
  - [ ] [1.3 Create Facebook app 👤🤖](#step-13-create-facebook-app-👤🤖)
  - [ ] [1.4 Configure Google and Facebook identity providers in Cognito 🤖](#step-14-configure-google-and-facebook-identity-providers-in-cognito-🤖)
  - [ ] [1.5 Enable OAuth flows on the app client 🤖](#step-15-enable-oauth-flows-on-the-app-client-🤖)
- [ ] [2. Phase 2: App Integration](#phase-2-app-integration)
  - [ ] [2.1 Social login buttons on login and signup pages 🤖](#step-21-social-login-buttons-on-login-and-signup-pages-🤖)
  - [ ] [2.2 OAuth callback route and token handling 🤖](#step-22-oauth-callback-route-and-token-handling-🤖)
  - [ ] [2.3 Unify AuthContext session handling 🤖](#step-23-unify-authcontext-session-handling-🤖)
  - [ ] [2.4 Duplicate-account policy for same email 🤖](#step-24-duplicate-account-policy-for-same-email-🤖)
- [ ] [3. Phase 3: Testing and Deployment](#phase-3-testing-and-deployment)
  - [ ] [3.1 Local and beta testing of all three login paths 🤖👤](#step-31-local-and-beta-testing-of-all-three-login-paths-🤖👤)
  - [ ] [3.2 Version bump, merge, production deploy 🤖👤](#step-32-version-bump-merge-production-deploy-🤖👤)

---

## Overview

Add "Continue with Google" and "Continue with Facebook" to the login and signup pages, alongside the existing email/password flow. Implementation uses **Cognito's Hosted UI OAuth 2.0 authorization-code flow**: the buttons send the browser to Cognito's `/oauth2/authorize` endpoint with `identity_provider=Google` (or `Facebook`), Cognito brokers the social login, and the app exchanges the returned code for JWTs. The existing user pool (`us-east-2_7plg1ZB4F`, profile `chriskoin`) keeps working for Players with email/password accounts — Players who sign in socially simply appear as federated users in the same pool, so `/api/game-state` and `/api/game-stats` (which key off the JWT `sub`) work unchanged.

[Back to TOC](#table-of-contents)

---

## Terminology

To avoid ambiguity, this plan uses these terms consistently:

- **Owner** (👤) — Chris, the developer/operator of the app. The Owner holds the AWS, Google, and Facebook developer accounts, performs the manual console tasks, and does acceptance testing with their own real Google/Facebook logins.
- **Player** — any end user of the app: a guest trying it out, someone creating an account, or an existing account holder. Players never touch the developer consoles.
- **Federated user** — the Cognito user record automatically created in pool `us-east-2_7plg1ZB4F` the first time a Player signs in with Google or Facebook.
- Task markers: 🤖 = Claude performs it; 👤 = the Owner performs it.

[Back to TOC](#table-of-contents)

---

## Problem Statement

For a prospective Player, signup today requires typing an email, inventing a password that passes the policy, and confirming a code from an email — three abandonment points for a casual game. One-tap Google/Facebook sign-in removes nearly all of that friction and is table stakes for consumer apps. The current code (`app/login/page.js`, `lib/cognito.js`) uses `amazon-cognito-identity-js` SRP directly with no Hosted UI domain and no OAuth configuration, so social federation requires both AWS-side setup and a client-side token-handling path that coexists with the SRP flow.

[Back to TOC](#table-of-contents)

---

### Phase 1: AWS Cognito and Provider Configuration

#### Step 1.1: Create Cognito user pool Hosted UI domain 🤖

- [ ] Create a domain for pool `us-east-2_7plg1ZB4F` (e.g. `cbydia-auth` Cognito prefix domain, `https://cbydia-auth.auth.us-east-2.amazoncognito.com`) via AWS CLI with `AWS_PROFILE=chriskoin`.
- [ ] Record the domain in `env/` config as `NEXT_PUBLIC_COGNITO_DOMAIN` for all environments (localhost, beta, prod).

[Back to TOC](#table-of-contents)

#### Step 1.2: Create Google OAuth client 👤🤖

- [ ] 👤 The Owner creates (or grants access to) a Google Cloud project and an OAuth 2.0 Client ID (type: Web application) in the Google Cloud Console — this requires the Owner's Google developer account and cannot be done by Claude. 🤖 Claude provides the exact values to paste: authorized origin = the Cognito domain, redirect URI = `https://<cognito-domain>/oauth2/idpresponse`.
- [ ] 👤 The Owner configures the OAuth consent screen (app name, support email) and supplies the resulting **Client ID and Client Secret** to Claude (via env file, not chat/commit). This consent screen is what every Player will see when they tap "Continue with Google".

[Back to TOC](#table-of-contents)

#### Step 1.3: Create Facebook app 👤🤖

- [ ] 👤 The Owner creates an app at developers.facebook.com (type: Consumer, with Facebook Login product) — this requires the Owner's Facebook account and cannot be done by Claude. 🤖 Claude provides the redirect URI (`https://<cognito-domain>/oauth2/idpresponse`) and settings checklist.
- [ ] 👤 The Owner supplies the **App ID and App Secret**, and later switches the FB app from Development to Live mode. Until it is Live, only the Owner (and any Facebook accounts the Owner lists as testers) can log in with Facebook; ordinary Players cannot.
- [ ] Note: Facebook requires a privacy policy URL — a simple `/privacy` page will be added in Step 2.1 if none exists.

[Back to TOC](#table-of-contents)

#### Step 1.4: Configure Google and Facebook identity providers in Cognito 🤖

- [ ] Create both identity providers on the user pool via AWS CLI, with attribute mapping `email → email` (and `name` where available), authorize scopes `profile email openid` (Google) / `public_profile,email` (Facebook).

[Back to TOC](#table-of-contents)

#### Step 1.5: Enable OAuth flows on the app client 🤖

- [ ] Update the existing app client: enable authorization-code grant, scopes `openid email profile`, supported identity providers `COGNITO, Google, Facebook`, callback URLs `https://cribbage.chrisk.com/auth/callback`, `https://beta.cribbage.chrisk.com/auth/callback`, `http://localhost:3000/auth/callback`, and matching logout URLs.
- [ ] Confirm the app client has no client secret (browser flow) — if it has one, create a parallel no-secret client and move `NEXT_PUBLIC_COGNITO_CLIENT_ID` to it.

[Back to TOC](#table-of-contents)

---

### Phase 2: App Integration

#### Step 2.1: Social login buttons on login and signup pages 🤖

- [ ] Add branded "Continue with Google" and "Continue with Facebook" buttons to `app/login/page.js` and `app/signup/page.js` above the email/password form, with an "or" divider. Buttons link to `https://<cognito-domain>/oauth2/authorize?identity_provider=<IdP>&client_id=...&response_type=code&scope=openid+email+profile&redirect_uri=<origin>/auth/callback`.
- [ ] Add a minimal `/privacy` page (required by Facebook, good practice anyway) linked from the login/signup footer.

[Back to TOC](#table-of-contents)

#### Step 2.2: OAuth callback route and token handling 🤖

- [ ] New client page `app/auth/callback/page.js`: reads `?code=`, POSTs it to Cognito's `/oauth2/token` endpoint (`grant_type=authorization_code`), receives id/access/refresh tokens.
- [ ] Set the same `token` cookie the SRP flow sets (id token, 30-day maxAge, `sameSite=lax`, secure in prod) so all existing API routes work unchanged, then redirect to `/`.
- [ ] Include `state` parameter generation/validation for CSRF protection.

[Back to TOC](#table-of-contents)

#### Step 2.3: Unify AuthContext session handling 🤖

- [ ] `amazon-cognito-identity-js` reads sessions from specific localStorage keys (`CognitoIdentityServiceProvider.<clientId>.<username>.*`). The callback page will write the received tokens into those exact keys so `userPool.getCurrentUser()` in `contexts/AuthContext.jsx` and `components/withAuth.jsx` sees a valid session — no fork in AuthContext logic, refresh-token renewal works via the SDK.
- [ ] Verify `signOut` also clears federated sessions; add Cognito `/logout` endpoint redirect so a Google-federated user can fully sign out.

[Back to TOC](#table-of-contents)

#### Step 2.4: Duplicate-account policy for same email 🤖

- [ ] Cognito does **not** auto-link a Google login to an existing email/password account with the same email — a Player who signed up with email/password and later taps "Continue with Google" gets a **second, separate account** (new `sub`, so separate stats). Policy for v1: allow it, and show the account email in the header (already done) so the Player can notice which login they used. Document the limitation in the plan feedback; a linking migration can be a future plan if it becomes a real problem.

[Back to TOC](#table-of-contents)

---

### Phase 3: Testing and Deployment

#### Step 3.1: Local and beta testing of all three login paths 🤖👤

- [ ] 🤖 Test on localhost: email/password login unchanged; Google login round-trip creates a federated user, sets cookie, saves/loads game state; logout clears session.
- [ ] 👤 The Owner tests Google and Facebook logins on beta using their own real Google/Facebook accounts, acting as a Player would. (While the FB app is in Development mode, Facebook only permits logins from the Owner and listed testers, so the Owner is the only possible Facebook test account at this stage.)

[Back to TOC](#table-of-contents)

#### Step 3.2: Version bump, merge, production deploy 🤖👤

- [ ] Bump `lib/version.js` and `RELEASE_NOTE`, commit on `social-auth` (itemized files), merge to `main` after 👤 Owner approval, deploy to production, and 👤 the Owner flips the Facebook app to Live mode so ordinary Players can use Facebook login.

[Back to TOC](#table-of-contents)
