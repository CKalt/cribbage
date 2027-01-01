const { test, expect } = require('@playwright/test')
const { getPersonalMessage } = require('../lib/personal-messages')

const email = 'player@example.com'
const notice = {
  id: 'current', recipients: [email], title: 'Update', body: 'Details',
  expiresAt: '2027-02-01T00:00:00Z',
}
const deadline = Date.parse(notice.expiresAt)
const expected = { id: notice.id, title: notice.title, body: notice.body }

test('retired February notices stay retired with an empty read history', () => {
  for (const recipient of ['chris@chrisk.com', 'shawnbourne@sympatico.ca']) {
    const message = getPersonalMessage(recipient, {})
    expect(message?.id).not.toBe('shawn-expert-apology')
    expect(message?.id).not.toBe('shawn-expert-upgrade-notice')
  }
})

test('a fresh browser cannot revive a notice at or after its UTC deadline', () => {
  expect(getPersonalMessage(email, {}, [notice], deadline - 1)).toEqual(expected)
  expect(getPersonalMessage(email, {}, [notice], deadline)).toBeNull()
  expect(getPersonalMessage(email, {}, [notice], deadline + 1)).toBeNull()
})

test('missing, invalid or ambiguous deadlines cannot show or block a current notice', () => {
  const invalid = [undefined, null, 'invalid', '2027-03-01T00:00:00', '2027-02-30T12:00:00Z']
    .map(expiresAt => ({ ...notice, id: 'invalid', expiresAt }))
  expect(getPersonalMessage(email, {}, invalid, deadline - 1)).toBeNull()
  expect(getPersonalMessage(email, {}, [...invalid, notice], deadline - 1)).toEqual(expected)
})

test('skip expired, read and unrelated notices in order', () => {
  const messages = [
    { ...notice, id: 'expired', expiresAt: '2027-01-01T00:00:00Z' },
    { ...notice, id: 'read' },
    { ...notice, id: 'other', recipients: ['other@example.com'] },
    notice,
  ]
  expect(getPersonalMessage(email, { read: true }, messages, deadline - 1)).toEqual(expected)
  expect(getPersonalMessage(email, { read: true, current: true }, messages, deadline - 1)).toBeNull()
})

test.describe('release note dismissal', () => {
  const { origin, setupIsolatedGame } = require('./helpers/isolated-game')
  setupIsolatedGame()

  test('a fresh browser dismisses release notes without a February follow-up', async ({page, request}) => {
    const version = await (await request.get('/api/version?client=test')).json()
    await page.addInitScript(version => {
      localStorage.setItem('cribbage-card-size', 'standard')
      localStorage.setItem('crib-settings-reviewed:demo', version)
    }, version.version)
    await page.route('https://cognito-idp.**', route => route.fulfill({
      json: { UserAttributes: [{ Name: 'email', Value: 'chris@chrisk.com' }] },
    }))
    await page.route('**/api/version?*', route => route.fulfill({ json: version }))
    await page.goto(origin)
    await expect(page.getByRole('button', { name: 'Game menu' })).toBeVisible()
    expect(await page.evaluate(() => localStorage.getItem('cribbage_personal_msg_seen'))).toBeNull()
    await page.getByRole('button', { name: 'Got It!', exact: true }).click()
    await expect(page.getByText("What's New!", { exact: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Thanks!', exact: true })).toHaveCount(0)
  })
})
