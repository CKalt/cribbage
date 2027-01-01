const { test, expect } = require('@playwright/test')
const { origin, setupIsolatedGame } = require('./helpers/isolated-game')
setupIsolatedGame()

// Report 151. Pair of fours plus J-Q-K with the starter.
const cards = ['4♦','4♠','Q♥','J♠','K♣','7♥','8♦','5♦','6♣','2♥','3♣','10♥','A♠']
  .map(s => ({rank:s.slice(0,-1),suit:s.at(-1),value:parseInt(s,10) || (s[0]==='A'?1:10)}))

async function resume(page, overrides = {}) {
  page.snapshot = {
    gameState:'counting', dealer:'player', handsCountedThisRound:0,
    countingTurn:'computer', counterIsComputer:true, computerClaimedScore:3,
    actualScore:{score:5, breakdown:['Pair (4♦-4♠): 2','Run of 3 (J♠-Q♥-K♣): 3']},
    computerCountingHand:{handType:'hand', cards:['4♦','4♠','Q♥','J♠']},
    playerScore:17, computerScore:15, computerHand:cards.slice(0,4),
    cutCard:cards[4], playerHand:cards.slice(5,9), crib:cards.slice(9),
    ...overrides
  }
  await page.addInitScript(()=>localStorage.setItem('cribbage-card-size','standard'))
  await page.goto(origin)
  await page.getByText('Resume Game',{exact:false}).first().waitFor()
  const review = page.getByRole('dialog',{name:'Review your settings'})
  if (await review.isVisible()) {
    await review.getByText('Apply',{exact:true}).click()
    await review.getByText('Got it',{exact:true}).click()
  }
  await page.getByText('Resume Game',{exact:false}).first().click()
}

const challenge = page => page.getByRole('button',{name:'Muggins!',exact:true}).click()
async function scores(page,player,cpu) {
  for (const [label,value] of [['You',player],['CPU',cpu]]) {
    await expect(page.getByText(label,{exact:true}).first().locator('..').locator('div').first()).toHaveText(String(value))
  }
}

test('151: a challenge awards the pair once and advances to the player', async ({page}) => {
  await resume(page)
  await challenge(page)
  await scores(page,19,18)
  await page.getByText('Show Counting History').click()
  await expect(page.getByText(/Muggins.*\+2/).first()).toBeVisible()
  await page.getByRole('button',{name:'Continue'}).click()
  await expect(page.getByText('Tap your count:')).toBeVisible()
  await scores(page,19,18)
})

test('accepting an undercount leaves the missed points unclaimed', async ({page}) => {
  await resume(page)
  await page.getByRole('button',{name:'Accept 3'}).click()
  await scores(page,17,18)
})

test('the original claim can win before Muggins', async ({page}) => {
  await resume(page,{playerScore:119,computerScore:118})
  await challenge(page)
  await scores(page,119,121)
  await expect(page.getByText(/Computer wins/).first()).toBeVisible()
})

test('Muggins can win after the original claim', async ({page}) => {
  await resume(page,{playerScore:119})
  await challenge(page)
  await scores(page,121,18)
  await expect(page.getByText(/You win/i).first()).toBeVisible()
  await page.getByRole('button',{name:'Play Again'}).click()
  expect(page.apiCalls.filter(call=>call==='POST /api/game-stats')).toHaveLength(1)
})

test('a saved zero claim is challengeable and awards only the actual difference', async ({page}) => {
  await resume(page,{computerClaimedScore:0, actualScore:{score:1,breakdown:['Nobs: 1']}})
  await challenge(page)
  await scores(page,18,15)
  await expect.poll(()=>page.savedState?.computerCaught).toBe(true)
  await resume(page,page.savedState)
  await expect(page.getByText('Tap your count:')).toBeVisible()
  await scores(page,18,15)
})

test('a caught overcount keeps its penalty and prevents further bluffs', async ({page}) => {
  await resume(page,{computerClaimedScore:7})
  await challenge(page)
  await scores(page,19,15)
  await expect.poll(()=>page.savedState?.computerCaught).toBe(true)
  await expect(page.getByText('Tap your count:')).toBeVisible({timeout:8500})
  await scores(page,19,15)
})

test('wrong call uses the selected penalty and does not change computer behavior', async ({page}) => {
  await page.addInitScript(()=>localStorage.setItem('mugginsPreference','2-points'))
  await resume(page,{computerClaimedScore:5})
  await challenge(page)
  await scores(page,17,22)
  await expect.poll(()=>page.savedState?.computerScore).toBe(22)
  expect(page.savedState.computerCaught).toBe(false)
})

test('saved computer crib can be challenged, then deals once', async ({page}) => {
  await resume(page,{dealer:'computer',countingTurn:'crib',handsCountedThisRound:2,
    computerHand:cards.slice(9),crib:cards.slice(0,4),
    computerCountingHand:{handType:'crib',cards:['4♦','4♠','Q♥','J♠']}})
  await challenge(page)
  await scores(page,19,18)
  await page.getByRole('button',{name:'Continue'}).click()
  await expect.poll(()=>page.savedState?.gameState,{timeout:5000}).toBe('dealing')
  expect(page.savedState.computerCaught).toBe(true)
  expect(page.savedState.dealer).toBe('player')
  await scores(page,19,18)
})

test('a successful dealer hand challenge carries through reload into the crib', async ({page}) => {
  await resume(page,{dealer:'computer',handsCountedThisRound:1})
  await challenge(page)
  await expect.poll(()=>page.savedState?.computerCaught).toBe(true)
  await resume(page,page.savedState)
  // A-2-3, plus 2+3 with either ten-value card = 7.
  await expect(page.getByRole('button',{name:'Accept 7'})).toBeVisible()
  await scores(page,19,18)
  await expect.poll(()=>page.savedState?.computerClaimedScore).toBe(7)
  expect(page.savedState.computerCaught).toBe(true)
})

test('old polling tabs stay open while new clients receive the release', async ({request}) => {
  const old = await request.get('/api/version',{headers:{'Sec-Fetch-Dest':'empty','Sec-Fetch-Mode':'cors'}})
  expect(old.ok()).toBe(true)
  expect((await old.json()).version).toBeFalsy()
  const current = await request.get('/api/version?client=test')
  expect((await current.json()).version).toBe(require('../lib/version').APP_VERSION)
})

test('both modes stop mistakes after a catch and resume in a fresh game', () => {
  const { computerClaim, DIFFICULTY_PROFILES } = require('../lib/ai/difficulty')
  for (const profile of Object.values(DIFFICULTY_PROFILES)) {
    const roll = () => 0.01
    expect(computerClaim(5,profile,false,roll)).not.toBe(5)
    expect(computerClaim(5,profile,true,roll)).toBe(5)
    expect(computerClaim(5,profile,false,roll)).not.toBe(5)
  }
})

test('the menu edits an existing penalty and restores the prompt', async ({page}) => {
  await page.goto(origin)
  await page.evaluate(()=>localStorage.setItem('mugginsPreference','2-points'))
  await resume(page,{computerClaimedScore:5})
  const menu = page.getByRole('button',{name:'Game menu'})
  const setting = page.getByRole('combobox',{name:'Muggins Penalty'})
  await menu.click()
  await expect(setting).toHaveValue('2-points')
  await setting.selectOption('no-penalty')
  await scores(page,17,15)
  await resume(page,{computerClaimedScore:5})
  await challenge(page)
  await scores(page,17,20)
  await menu.click()
  await expect(setting).toHaveValue('no-penalty')
  await setting.selectOption('')
  await resume(page,{computerClaimedScore:5})
  await challenge(page)
  await page.getByRole('button',{name:'2 Point Penalty'}).click()
  await scores(page,17,22)
  await menu.click()
  await expect(setting).toHaveValue('2-points')
})
