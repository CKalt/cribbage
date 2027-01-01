const { test, expect } = require('@playwright/test')
const { origin, setupIsolatedGame } = require('./helpers/isolated-game')
const { APP_VERSION } = require('../lib/version')
const saveKey = 'crib:guest:game:v1'
const button = (page, name) => page.getByRole('button', { name, exact: true })
const read = page => page.evaluate(key => JSON.parse(sessionStorage.getItem(key)), saveKey)

async function choose(page) {
  await page.getByLabel('Extra Large', { exact: true }).check()
  await page.getByRole('combobox').selectOption('no-penalty')
  await button(page, 'Apply').click()
  await button(page, 'Got it').click()
}

setupIsolatedGame({guest:true})
test.afterEach(({page}) => {
  expect(page.apiCalls.filter(call => !['GET /api/admin/card-backs','GET /api/version'].includes(call))).toEqual([])
})

test('phone guest plays directly, saves in this tab and can replace a hand', async ({page}) => {
  await page.setViewportSize({width:320,height:568})
  await page.goto(origin)
  await expect(button(page,'Play as Guest')).toBeInViewport()
  await button(page,'Expert').click()
  await button(page,'Play as Guest').press('Enter')
  await choose(page)
  await expect(page.getByText('TAP TO CUT').first()).toBeVisible()
  await expect.poll(async () => (await read(page))?.aiDifficulty).toBe('expert')
  await button(page,'Game menu').click()
  await expect(page.getByText('Report Bug')).toHaveCount(0)
  await expect(page.getByText('Leaderboard')).toHaveCount(0)
  await expect(page.getByText('Logout')).toHaveCount(0)
  await page.getByRole('link',{name:'Sign In'}).click()
  await button(page,'Keep Playing').click()
  const before = await read(page)
  await page.reload()
  await button(page,'Resume Guest Game').click()
  await expect(page.getByText('TAP TO CUT').first()).toBeVisible()
  expect((await read(page)).deck).toEqual(before.deck)
  await page.reload()
  await button(page,'New Guest Game').click()
  await button(page,'Replace Game').click()
  await expect.poll(async () => (await read(page))?.deck).not.toEqual(before.deck)
  expect(await page.evaluate(()=>localStorage.getItem('cribbage-card-size'))).toBeNull()
})

test('storage denied still reaches the cut', async ({page}) => {
  await page.addInitScript(() => {
    for (const method of ['getItem','setItem','removeItem']) Storage.prototype[method] = () => { throw new Error('blocked') }
  })
  await page.goto(origin)
  await button(page,'Play as Guest').click()
  await choose(page)
  await expect(page.getByText('TAP TO CUT').first()).toBeVisible()
  await expect(page.getByText(/Playing in memory/)).toBeVisible()
})

test('invalid tab data clears only the guest snapshot', async ({page}) => {
  await page.addInitScript(key => {
    sessionStorage.setItem(key, 'bad json')
    sessionStorage.setItem('other','keep')
  },saveKey)
  await page.goto(origin)
  await expect(button(page,'Play as Guest')).toBeVisible()
  expect(await read(page)).toBeNull()
  expect(await page.evaluate(()=>sessionStorage.getItem('other'))).toBe('keep')
  await page.getByRole('link',{name:'Create Account'}).click()
  await expect(page).toHaveURL(origin+'/signup')
  await page.getByRole('link',{name:'Back to guest play'}).click()
  await expect(button(page,'Play as Guest')).toBeVisible()
})

async function counting(page,score) {
  await page.goto(origin)
  await expect(button(page,'Play as Guest')).toBeVisible()
  await page.evaluate(({saveKey,score,version})=>{
    const cards=['4♦','4♠','Q♥','J♠','K♣','7♥','8♦','5♦','6♣','2♥','3♣','10♥','A♠']
      .map(s=>({rank:s.slice(0,-1),suit:s.at(-1),value:parseInt(s,10)||(s[0]==='A'?1:10)}))
    sessionStorage.setItem(saveKey,JSON.stringify({
      deck:cards,gameState:'counting',dealer:'player',handsCountedThisRound:0,
      countingTurn:'computer',counterIsComputer:true,computerClaimedScore:3,
      actualScore:{score:5,breakdown:['Pair','Run']},computerCountingHand:{handType:'hand',cards:['4♦','4♠','Q♥','J♠']},
      playerScore:score,computerScore:15,computerHand:cards.slice(0,4),
      cutCard:cards[4],playerHand:cards.slice(5,9),crib:cards.slice(9),aiDifficulty:'normal'
    }))
    localStorage.setItem('crib:guest:card-size','standard')
    localStorage.setItem('crib:guest:review',version)
  },{saveKey,score,version:APP_VERSION})
  await page.reload()
  await button(page,'Resume Guest Game').click()
  await button(page,'Muggins!').click()
}

test('guest Muggins scores once through reload, then forfeit clears the save',async ({page})=>{
  await counting(page,17)
  await expect.poll(()=>read(page)).toMatchObject({playerScore:19,computerScore:18,computerCaught:true,handsCountedThisRound:1})
  await page.reload()
  await button(page,'Resume Guest Game').click()
  await expect(page.getByText('Tap your count:')).toBeVisible()
  expect(await read(page)).toMatchObject({playerScore:19,computerScore:18})
  await button(page,'Game menu').click()
  await button(page,'Forfeit').click()
  await button(page,'Yes, Forfeit').click()
  await expect(button(page,'Play Again')).toBeVisible()
  await page.reload()
  await expect(button(page,'Play as Guest')).toBeVisible()
  expect(await read(page)).toBeNull()
})

test('guest can win and play again without an account', async ({page})=>{
  await counting(page,119)
  await expect(page.getByText(/You win/i).first()).toBeVisible()
  await button(page,'Not Now').click()
  await button(page,'Play Again').click()
  await button(page,'Play as Guest').click()
  await expect(page.getByText('TAP TO CUT').first()).toBeVisible()
})

test('private routes reject anonymous calls before looking up files', async ({ request }) => {
  for (const path of ['game-state','game-stats','leaderboard','bug-reports','admin/stats','admin/bug-reports']) {
    expect((await request.get('/api/'+path)).status(),path).toBe(401)
  }
  for (const path of ['game-state','game-stats','admin/card-backs','bug-report','bug-reports/example/archive','bug-reports/example/seen','bug-reports/example/reply']) {
    expect((await request.post('/api/'+path,{data:{}})).status(),path).toBe(401)
  }
  expect((await request.get('/api/admin/card-backs')).ok()).toBeTruthy()
  expect((await request.get('/api/version?client=guest')).ok()).toBeTruthy()
})

test('guest hand survives discard, starter, pegging and tab changes', async ({page})=>{
  test.setTimeout(50000)
  await page.goto(origin)
  await button(page,'Play as Guest').click()
  await choose(page)
  const tap = page.locator('.cursor-pointer').filter({hasText:'TAP TO CUT'}).last()
  const deal = page.getByText(/Deal the Cards|Let Computer Deal/)
  await tap.click()
  for(let i=0;i<4;i++){
    await expect(deal.or(tap).first()).toBeVisible({timeout:7500})
    if(await deal.isVisible()) break
    await tap.click()
  }
  await deal.click()
  await expect(page.getByText('Select 2 more cards',{exact:true})).toBeVisible({timeout:10000})
  await page.reload()
  await button(page,'Resume Guest Game').click()
  const hand = page.locator('[data-card-wrapper] .hand-card')
  await hand.first().click()
  await hand.last().click()
  await page.locator('.game-actions button').first().click()
  await expect.poll(async () => (await read(page)).gameState).toBe('cutForStarter')
  await page.reload()
  await button(page,'Resume Guest Game').click()
  if((await read(page)).dealer==='computer') await tap.click()
  await expect.poll(async () => (await read(page)).gameState).toBe('play')
  await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
  const state = await read(page)
  expect(state.crib).toHaveLength(4)
  expect(state.playerHand).toHaveLength(4)
  await page.reload()
  await button(page,'Resume Guest Game').click()
  await expect(page.getByText('Cut Card:',{exact:true})).toBeVisible()
  expect((await read(page)).cutCard).toEqual(state.cutCard)
})

const card = (rank,suit='♠') => ({rank,suit,value:rank==='A'?1:Number(rank)||10})
async function restore(page, overrides) {
  const playerHand=['J','2','6','9'].map(r=>card(r))
  const computerHand=['4','5','7','K'].map(r=>card(r,'♦'))
  await page.goto(origin)
  await expect(button(page,'Play as Guest')).toBeEnabled()
  await page.evaluate(({saveKey,game,version})=>{
    sessionStorage.setItem(saveKey,JSON.stringify(game))
    localStorage.setItem('crib:guest:card-size','standard')
    localStorage.setItem('crib:guest:review',version)
  },{saveKey,version:APP_VERSION,game:{
    gameState:'play',dealer:'computer',deck:[],playerScore:27,computerScore:30,
    currentPlayer:'player',playerHand,computerHand,crib:['2','3','4','5'].map(r=>card(r,'♥')),
    playerPlayHand:playerHand,computerPlayHand:computerHand,cutCard:card('K'),...overrides
  }})
  await page.reload()
  await button(page,'Resume Guest Game').click()
}

test('tied dealer cut offers another cut',async ({page})=>{
  await restore(page,{gameState:'cutting',dealer:null,deck:Array(52).fill(card('6'))})
  await page.locator('.cursor-pointer').filter({hasText:'TAP TO CUT'}).last().click()
  await expect(page.getByText('Same rank! Cut again')).toBeVisible({timeout:8000})
  await expect(page.getByText('TAP TO CUT').first()).toBeVisible()
})

for(const dealer of ['computer','player']) test('starter jack awards only the '+dealer+' dealer',async ({page})=>{
  await restore(page,{gameState:'cutForStarter',dealer,cutCard:null,deck:[card('J','♥')]})
  if(dealer==='computer') await page.locator('.cursor-pointer').filter({hasText:'TAP TO CUT'}).last().click()
  await expect.poll(async ()=>(await read(page)).pendingScore,{timeout:8000}).toMatchObject({player:dealer,points:2})
  await page.reload()
  await button(page,'Resume Guest Game').click()
  await page.getByRole('button',{name:/Accept 2 Points/}).click()
  await expect.poll(()=>read(page)).toMatchObject(dealer==='computer'?{playerScore:27,computerScore:32}:{playerScore:29,computerScore:30})
})

test('guest Go awards the last player one point',async ({page})=>{
  await restore(page,{currentCount:30,lastPlayedBy:'computer',allPlayedCards:[card('10'),card('Q'),card('K','♦')]})
  await button(page,'Say "Go"').click()
  await page.getByRole('button',{name:/Accept 1 Points/}).click()
  await expect.poll(()=>read(page)).toMatchObject({computerScore:31,playerScore:27})
})

test('parallel board tracks and 31 for two',async ({page})=>{
  await restore(page,{currentCount:29,allPlayedCards:[card('10'),card('Q'),card('9')]})
  const track = color=>page.locator('circle[stroke="'+color+'"]').evaluateAll(holes=>holes.map(h=>[h.cx.baseVal.value,h.cy.baseVal.value]))
  const upper=await track('#4444aa')
  expect(upper.length).toBeGreaterThan(0)
  expect(await track('#aa4444')).toEqual(upper.map(([x,y])=>[x,y+10]))
  await page.locator('[data-card-wrapper] .hand-card').filter({hasText:'2'}).first().click()
  await page.getByRole('button',{name:/Accept 2 Points/}).click()
  await expect.poll(()=>read(page)).toMatchObject({playerScore:29,computerScore:30})
})

test('nobs requires the jack in hand to match the starter suit',()=>{
  const {calculateHandScore}=require('../lib/scoring')
  const hand=['J','4','7','9'].map(r=>card(r))
  const matching=calculateHandScore(hand,card('Q'))
  expect(matching.breakdown.some(reason=>reason.includes('Nobs'))).toBe(true)
  expect(calculateHandScore(hand,card('J','♦')).breakdown.some(reason=>reason.includes('Nobs'))).toBe(false)
})

async function checkAction(control) {
  await expect(control).toBeVisible()
  const style = await control.evaluate(el => {
    const rect = el.getBoundingClientRect()
    const css = getComputedStyle(el)
    return {
      height: rect.height, fits: rect.left >= 0 && rect.right <= innerWidth,
      background: css.backgroundColor, decoration: css.textDecorationLine
    }
  })
  expect(style.height).toBeGreaterThanOrEqual(44)
  expect(style.fits).toBe(true)
  expect(style.background).not.toBe('rgba(0, 0, 0, 0)')
  expect(style.decoration).toBe('none')
}

test('guest invitation offers three distinct, keyboard-accessible button faces', async ({page})=>{
  await counting(page,119)
  const panel=page.locator('aside').filter({hasText:'Want to keep your record?'})
  const login=panel.getByRole('link',{name:'Sign In'})
  const signup=panel.getByRole('link',{name:'Create Account'})
  const dismiss=panel.getByRole('button',{name:'Not Now'})
  await expect(login).toHaveAttribute('href','/login')
  await expect(signup).toHaveAttribute('href','/signup')
  for (const width of [1100,390,320]) {
    await page.setViewportSize({width,height:720})
    for (const action of [login,signup,dismiss]) await checkAction(action)
  }
  await login.focus()
  await page.keyboard.press('Tab')
  await expect(signup).toBeFocused()
  await expect(signup).toHaveCSS('outline-style','solid')
  await page.keyboard.press('Tab')
  await expect(dismiss).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(panel).toHaveCount(0)
})

test('account navigation uses button-sized links on narrow phones', async ({page})=>{
  await page.setViewportSize({width:320,height:568})
  for (const route of ['/login','/signup','/confirm','/forgot-password','/reset-password']) {
    await page.goto(origin+route)
    await expect(page.getByRole('link',{name:'Back to guest play'})).toBeVisible()
    for (const link of await page.getByRole('link').all()) await checkAction(link)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320)
  }
})
