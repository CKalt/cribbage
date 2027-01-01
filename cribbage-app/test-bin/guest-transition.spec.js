const { test, expect } = require('@playwright/test')
const { origin, setupIsolatedGame } = require('./helpers/isolated-game')
const { APP_VERSION } = require('../lib/version')
setupIsolatedGame({guest:true})

const button = (page,name) => page.getByRole('button',{name,exact:true})
function identity({name,version,expired}) {
  const prefix = 'CognitoIdentityServiceProvider.fixture.'
  const now = Math.floor(Date.now()/1000) - (expired ? 7200 : 0)
  const token = 'mock.'+btoa(JSON.stringify({iat:now,exp:now+3600,sub:name}))+'.mock'
  localStorage.setItem('cribbage-card-size','standard')
  localStorage.setItem('crib-settings-reviewed:'+name,version)
  for (const key of ['accessToken','idToken']) localStorage.setItem(prefix+name+'.'+key,token)
  localStorage.setItem(prefix+'LastAuthUser',name)
}

test('expired credentials clear the cookie without loading an account',async ({page})=>{
  await page.addInitScript(identity,{name:'old',expired:true,version:APP_VERSION})
  await page.context().addCookies([{url:origin,name:'token',value:'stale'}])
  await page.goto(origin)
  await expect(button(page,'Play as Guest')).toBeEnabled()
  expect((await page.context().cookies()).some(c=>c.name==='token')).toBe(false)
  expect(page.apiCalls.some(c=>c.includes('/game-'))).toBe(false)
})

test('an unavailable identity service offers guest play',async ({page})=>{
  await page.addInitScript(identity,{name:'test',version:APP_VERSION})
  await page.route('https://cognito-idp.**',r=>r.fulfill({status:400,json:{__type:'NotAuthorizedException'}}))
  await page.goto(origin)
  await expect(button(page,'Retry sign in')).toBeVisible()
  await button(page,'Play as Guest').click()
  await expect(button(page,'Expert')).toBeVisible()
  expect(page.apiCalls.some(c=>c.includes('/game-'))).toBe(false)
})

test('cancel login, then switch accounts in a second tab and sign out',async ({page})=>{
  await page.addInitScript(version=>{
    localStorage.setItem('crib:guest:card-size','standard')
    localStorage.setItem('crib:guest:review',version)
  },APP_VERSION)
  await page.goto(origin)
  await button(page,'Play as Guest').click()
  await button(page,'Game menu').click()
  await page.getByRole('link',{name:'Sign In'}).click()
  await page.getByText('Continue to Sign In').click()
  await page.getByText('Back to guest play').click()
  await button(page,'Resume Guest Game').click()
  await expect(page.getByText('TAP TO CUT').first()).toBeVisible()
  const other = await page.context().newPage()
  await other.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<html/>'}))
  await other.goto(origin)
  page.snapshot = {gameState:'cutting',deck:[],playerScore:33,computerScore:44}
  await other.evaluate(identity,{name:'first',version:APP_VERSION})
  await expect(button(page,'Resume Game')).toBeVisible()
  expect(await page.evaluate(()=>sessionStorage.getItem('crib:guest:game:v1'))).toBeNull()
  expect(page.apiCalls.filter(c=>c.startsWith('POST'))).toEqual([])
  await button(page,'Resume Game').click()
  await expect(page.getByText('You',{exact:true}).first().locator('..').locator('div').first()).toHaveText('33')
  let release
  const delayed = new Promise(resolve=>{release=resolve})
  await page.route('**/api/game-state',async r=>{
    await delayed
    await r.fulfill({json:{gameState:page.snapshot}})
  },{times:1})
  const loading = page.waitForRequest('**/api/game-state')
  await other.evaluate(identity,{name:'second',version:APP_VERSION})
  await loading
  const snapshot = page.snapshot
  page.snapshot = null
  await other.evaluate(identity,{name:'third',version:APP_VERSION})
  await expect(button(page,'Start New Game')).toBeVisible()
  page.snapshot = snapshot
  const stale = page.waitForResponse('**/api/game-state')
  release()
  await stale
  await expect(button(page,'Resume Game')).toHaveCount(0)
  await button(page,'Game menu').click()
  await button(page,'Logout').click()
  await expect(button(page,'Play as Guest')).toBeEnabled()
  await expect(button(page,'Resume Game')).toHaveCount(0)
  expect(page.apiCalls.filter(c=>c.startsWith('POST'))).toEqual([])
})

test('failed account read pauses and retries without starting a new game',async ({page})=>{
  await page.addInitScript(identity,{name:'test',version:APP_VERSION})
  await page.route('**/api/game-state',r=>r.fulfill({status:401,json:{}}),{times:1})
  page.snapshot = {gameState:'cutting',deck:[],playerScore:33,computerScore:44}
  await page.goto(origin)
  await button(page,'Retry connection').click()
  await expect(button(page,'Resume Game')).toBeVisible()
  expect(page.apiCalls.filter(c=>c.startsWith('POST'))).toEqual([])
})
