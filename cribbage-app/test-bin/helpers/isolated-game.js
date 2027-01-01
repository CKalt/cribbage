const { test } = require('@playwright/test')

// Run against a dedicated dev server with synthetic Cognito settings.
// NEXT_PUBLIC_COGNITO_CLIENT_ID=fixture NEXT_PUBLIC_COGNITO_USER_POOL_ID=us-east-1_fixture \
// NEXT_PUBLIC_COGNITO_REGION=us-east-1 npm run dev -- -H 127.0.0.1 -p 3314
// PLAYWRIGHT_BASE_URL=http://127.0.0.1:3314 npx playwright test card-size.spec.js
const origin = 'http://127.0.0.1:3314'
function setupIsolatedGame({ guest = false } = {}) {
  test.skip(({baseURL}) => baseURL !== origin, 'Requires isolated fixture server on port 3314')
  test.beforeEach(async ({page}) => {
    page.on('pageerror', error => { throw error })
    page.apiCalls = []
    if (!guest) await page.addInitScript(() => {
      const prefix = 'CognitoIdentityServiceProvider.fixture.'
      const now = Math.floor(Date.now()/1000)
      const token = 'mock.' + btoa(JSON.stringify({iat:now, exp:now+3600, sub:'fixture'})) + '.mock'
      localStorage.setItem(prefix+'LastAuthUser','demo')
      for (const key of ['accessToken','idToken']) localStorage.setItem(prefix+'demo.'+key,token)
    })
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.pathname.startsWith("/api/")) page.apiCalls.push(route.request().method() + " " + url.pathname)
      if (url.origin !== origin) return route.fulfill({json:{UserAttributes:[]}})
      if (url.pathname === '/api/game-state' && route.request().method() === 'POST') {
        page.savedState = route.request().postDataJSON().gameState
      }
      if (url.pathname.startsWith('/api/')) return route.fulfill({json:{gameState:page.snapshot, disabledIds:[], reports:[]}})
      return route.continue()
    })
  })
}

module.exports = {origin, setupIsolatedGame}
