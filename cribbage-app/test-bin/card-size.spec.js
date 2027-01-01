const { test, expect } = require('@playwright/test');

const {origin, setupIsolatedGame} = require('./helpers/isolated-game')
setupIsolatedGame()

const sizes = [
  ['Standard',40,56,18,24,36],
  ['Standard Plus',60,84,28,32,52],
  ['Medium',80,112,36,48,72],
  ['Large',100,140,44,64,92],
  ['Extra Large',120,168,52,80,112]
]
const names = sizes.map(([name])=>name)

async function resume(page,dealer='player',gameState='cribSelect',hands=0) {
  const cards = ['10','2','3','4','5','10'].map((rank,i)=>({rank,suit:i===5?'♠':'♥',value:+rank}))
  const hand = ['cribSelect','cutting'].includes(gameState)?cards:cards.slice(0,4)
  const cpu = hand.map((c,i)=>({...c,suit:i===5?'♦':'♣'}))
  page.snapshot={...page.extra,
    deck:[...cards,...cpu,...cards],playerCutCard:cards[0],computerCutCard:cpu[2],cutResultReady:true,dealer,gameState,
    playerHand:hand,computerHand:cpu,playerPlayHand:hand,computerPlayHand:cpu,
    playerScore:17,computerScore:15,cardBackId:page.extra?.cardBackId || 'american-gothic',currentPlayer:'player',
    handsCountedThisRound:hands,crib:cards.slice(2),cutCard:{rank:'J',suit:'♦',value:10}}
  await page.goto(origin)
  await page.getByText('Resume Game',{exact:false}).first().waitFor()
  if (await page.getByText('Choose your card size').isVisible()) {
    await page.getByLabel('Standard',{exact:true}).check()
    await page.getByText('Apply',{exact:true}).click()
    await page.getByText('Got it',{exact:true}).click()
  }
  await page.getByText('Resume Game',{exact:false}).first().click({timeout:5000})
}

async function choose(page,name) {
  await page.getByRole('button',{name:'Game menu'}).click()
  await page.getByRole('button',{name:/Card Size/}).click()
  await page.getByLabel(name,{exact:true}).check()
  const [,width,height]=sizes.find(([label])=>label===name)
  const preview=page.getByRole('dialog',{name:'Card Size'}).locator('.hand-card').first()
  await expect(preview).toHaveCSS('width',width+'px')
  await expect(preview).toHaveCSS('height',height+'px')
  await page.getByText('Apply',{exact:true}).click()
}

const hand = '[data-card-wrapper] .hand-card'
for (const [name, width, height] of sizes) {
  test(name + ' hands, backs, and selection', async ({page}) => {
    await resume(page)
    const cards = page.locator(hand)
    await cards.first().click()
    await choose(page,name)
    await expect(cards.first()).toHaveClass(/ring-cyan/)
    for (const [w,h] of [[320,568],[390,844],[844,390],[768,1024],[1366,768]]) {
      await page.setViewportSize({width:w,height:h})
      await expect(cards).toHaveCount(6)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w)
      const boxes = await cards.evaluateAll(nodes => nodes.map(el => ({
        width:el.offsetWidth, height:el.offsetHeight, top:el.parentElement.offsetTop,
        fits:el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth
      })))
      expect(boxes.every(box => box.fits)).toBeTruthy()
      expect(boxes.every(box => box.width === width && box.height === height)).toBeTruthy()
      const available = await page.locator('.hand-region').last().evaluate(el =>
        el.clientWidth - parseFloat(getComputedStyle(el).paddingInlineStart) * 2)
      const columns = available >= 6*width+40 ? 6 : available >= 3*width+16 ? 3 : 2
      expect(boxes.filter(box => Math.abs(box.top-boxes[0].top)<6)).toHaveLength(columns)
      await expect(page.locator('.hand-row img').first().locator('..')).toHaveCSS('width',width+'px')
    }
    await cards.last().click()
    await expect(page.locator('.game-actions')).toBeVisible()
    await page.getByRole('button',{name:'Game menu'}).click()
    await page.getByRole('button',{name:/Card Size/}).click()
    await page.getByText('Reset to Standard').click()
    await page.getByText('Cancel',{exact:true}).click()
    await expect(page.locator(hand+'.ring-cyan-400')).toHaveCount(2)
    await resume(page,'computer')
    await expect(cards.first()).toHaveCSS('width',width+'px')
    await choose(page,'Standard')
    await expect(cards.first()).toHaveCSS('font-size','18px')
  })
}

test('score bar clears the last row', async ({page}) => {
  await page.setViewportSize({width:320,height:568})
  page.extra = {pendingScore:{player:'player',points:5,reason:'You played 5♥ - fifteen for 2 and run of three'}}
  await resume(page,'player','play')
  await choose(page,'Extra Large')
  await page.evaluate(() => window.scrollTo(0,document.body.scrollHeight))
  const last = await page.locator(hand).last().boundingBox()
  expect(last.y+last.height).toBeLessThanOrEqual((await page.locator('.game-actions').boundingBox()).y)
})

test('rotation during pegging lands once', async ({page}) => {
  await resume(page,'player','play')
  await choose(page,'Extra Large')
  const first = page.locator(hand).first()
  await first.click()
  await first.click()
  await expect(page.locator('.flying-card')).toBeVisible()
  await page.setViewportSize({width:390,height:844})
  await expect(page.locator('.play-row').last().locator('.played-card')).toHaveCount(1)
  await expect(page.getByText('Count: 10',{exact:true})).toBeVisible()
})

for (const [dealer,size] of [['player','Large'],['computer','Large'],['computer','Extra Large'],['player','Standard'],['player','Standard Plus'],['computer','Medium']]) {
  test(size+' '+dealer+' deal and counts', async ({page}) => {
    await page.setViewportSize({width:320,height:568})
    await resume(page,dealer,'cutting')
    await choose(page,size)
    await page.evaluate(dealer => {
      window.deals = []
      window.discards = []
      document.addEventListener('animationend', event => {
        const a = event.target.getBoundingClientRect()
        if (event.animationName === 'dealCardFly') {
          const i = window.deals.length
          const row = document.querySelectorAll('.hand-row')[(i + Number(dealer === 'computer')) % 2]
          const b = row.children[Math.floor(i/2)].querySelector('.hand-card').getBoundingClientRect()
          window.deals.push(Math.max(...['left','top','width','height'].map(key=>Math.abs(a[key]-b[key]))))
        } else if (event.animationName === 'cardFly') {
          const b = document.querySelector('[data-crib-pile] > div').getBoundingClientRect()
          const i = window.discards.length
          window.discards.push(Math.max(Math.abs(a.left-b.left-i*2),Math.abs(a.top-b.top-i*4),
            Math.abs(a.width-b.width),Math.abs(a.height-b.height)))
        }
      }, true)
    },dealer)
    await page.getByText(/Deal the Cards|Let Computer Deal/).click()
    await page.locator(hand).first().waitFor({state:'attached'})
    await page.setViewportSize({width:390,height:844})
    await expect(page.locator(hand+' span').first()).toHaveText('10')
    await expect(page.getByText('Select 2 more cards',{exact:true})).toBeVisible()
    const deals = await page.evaluate(()=>window.deals)
    expect(deals).toHaveLength(12)
    expect(Math.max(...deals)).toBeLessThan(1)
    await page.locator(hand).last().click()
    await page.locator(hand).first().click()
    await page.locator('.game-actions button').first().click()
    await expect(page.locator(hand)).not.toHaveCount(6)
    const discards = await page.evaluate(()=>window.discards)
    expect(discards).toHaveLength(4)
    expect(Math.max(...discards)).toBeLessThan(1)
    for (const count of [0,1,2]) {
      await resume(page,dealer,'counting',count)
      const card = page.locator('.hand-row:visible .hand-card').first()
      await expect(card).toHaveCSS('font-size',sizes.find(([name])=>name===size)[3]+'px')
    }
  })
}
test('blocked preference writes and Escape', async ({page}) => {
  await page.addInitScript(() => {
    localStorage.setItem('cribbage-card-size','invalid')
    const save = Storage.prototype.setItem
    Storage.prototype.setItem = function(key,value) {
      if (key === 'cribbage-card-size') throw new Error('blocked')
      return save.call(this,key,value)
    }
  })
  await resume(page)
  await expect(page.locator(hand).first()).toHaveCSS('font-size','18px')
  await choose(page,'Large')
  await expect(page.locator(hand).first()).toHaveCSS('width','100px')
  const menu = page.getByRole('button',{name:'Game menu'})
  await menu.click()
  await page.getByRole('button',{name:/Card Size/}).click()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
})

test('wrap boundary and enlarged counting text', async ({page}) => {
  await resume(page)
  await choose(page,'Extra Large')
  const region = page.locator('.hand-region').last()
  await page.setViewportSize({width:600,height:700})
  const inset = await region.evaluate(el => innerWidth - el.clientWidth + 12)
  for (const delta of [-1,1]) {
    await page.setViewportSize({width:inset+760+delta,height:700})
    await expect(region.locator('.hand-row')).toHaveCSS('width',delta<0?'376px':'760px')
  }
  await resume(page,'computer','counting')
  await page.setViewportSize({width:320,height:568})
  await page.addStyleTag({content:'html { font-size: 200% }'})
  await expect(page.locator(hand).first()).toHaveCSS('height','336px')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const last = page.getByRole('button',{name:'29',exact:true})
  await last.scrollIntoViewIfNeeded()
  await expect(last).toBeInViewport()
})

test('first choice explains the menu and persists after reload', async ({page}) => {
  await page.setViewportSize({width:320,height:568})
  await page.goto(origin)
  const dialog = page.getByRole('dialog',{name:'Review your settings'})
  await expect(dialog).toBeVisible()
  const apply = dialog.getByRole('button',{name:'Apply'})
  await expect(apply).toBeDisabled()
  await dialog.getByLabel('Extra Large').check()
  await expect(dialog.locator('.hand-card').first()).toHaveCSS('width','120px')
  await apply.click()
  await expect(dialog).toContainText('Menu → Card Size')
  await expect(dialog).toContainText('Menu → Muggins Penalty')
  await dialog.getByText('Got it').click()
  await page.reload()
  await expect(page.getByRole('button',{name:'Game menu'})).toBeVisible()
  await expect(dialog).toHaveCount(0)
  await choose(page,'Standard')
  await page.reload()
  await expect(page.getByRole('button',{name:'Game menu'})).toBeVisible()
  await expect(dialog).toHaveCount(0)
})

for (const size of names) {
  for (const mode of ['first','wrapped','desktop']) {
    test(size + ' ' + mode + ' pegging flights match both played cards', async ({page}) => {
      const wrapped = mode === 'wrapped'
      await page.setViewportSize(mode === 'desktop' ? {width:1366,height:768} : {width:390,height:844})
      if (wrapped) {
        const prior = ['A','6','7'].map(rank=>({rank,suit:'♠',value:Number(rank)||1}))
        page.extra = {playerPlayedCards:prior,computerPlayedCards:prior.map(card=>({...card,suit:'♦'}))}
      }
      await resume(page,'player','play')
      await choose(page,size)
      await page.evaluate(() => {
        window.landings = []
        document.addEventListener('animationstart', event => {
          if (event.animationName === 'cardFly') window.scrollBy(0, scrollY > 80 ? -80 : 80)
        })
        document.addEventListener('animationend', event => {
          if (event.animationName !== 'cardFly') return
          const {left,top,width,height} = event.target.getBoundingClientRect()
          window.landings.push([left+scrollX,top+scrollY,width,height])
        }, true)
      })
      const first = page.locator(hand).first()
      await first.click()
      if (wrapped) await page.getByRole('button',{name:'Play Card',exact:true}).click()
      else await first.click()
      for (const index of [1,0]) {
        const card = page.locator('.play-row').nth(index).locator('.played-card:visible').nth(wrapped ? 3 : 0)
        await card.waitFor()
        await card.evaluate(el => Promise.all(el.parentElement.getAnimations().map(a=>a.finished)))
        const errors = await card.evaluate((el,i) => {
          const {left,top,width,height} = el.getBoundingClientRect()
          return [left+scrollX,top+scrollY,width,height].map((v,j)=>Math.abs(v-window.landings[i][j]))
        },1-index)
        expect(Math.max(...errors), 'position and size errors '+errors).toBeLessThan(1)
      }
    })
  }
}

for (const size of names) {
  test(size + ' crib reveal lands in all four slots', async ({page}) => {
    await page.setViewportSize({width:390,height:844})
    await resume(page,'computer','counting',1)
    await choose(page,size)
    await page.evaluate(() => {
      window.errors = []
      document.addEventListener('animationend', event => {
        if (event.animationName !== 'cribCardFly') return
        const row = document.querySelector('.hand-row.invisible + .hand-row')
        const target = row.children[window.errors.length].querySelector('.hand-card')
        const a = event.target.getBoundingClientRect()
        const b = target.getBoundingClientRect()
        window.errors.push(Math.max(...['left','top','width','height'].map(key=>Math.abs(a[key]-b[key]))))
      }, true)
    })
    await page.getByRole('button',{name:/Accept \d/}).first().click()
    await expect.poll(()=>page.evaluate(()=>window.errors.length),{timeout:9000}).toBe(4)
    expect(Math.max(...await page.evaluate(()=>window.errors))).toBeLessThan(1)
  })
}

test('returning players review saved settings once per version and user', async ({page}) => {
  await page.goto(origin)
  await page.evaluate(() => {
    localStorage.setItem('cribbage-card-size','large')
    localStorage.setItem('mugginsPreference','2-points')
    localStorage.setItem('crib-settings-reviewed:demo','v0.3.0-b236-20260522')
  })
  await page.reload()
  const dialog = page.getByRole('dialog',{name:'Review your settings'})
  await expect(dialog.getByLabel('Large',{exact:true})).toBeChecked()
  const penalty = dialog.getByRole('combobox')
  await expect(penalty).toHaveValue('2-points')
  await penalty.selectOption('no-penalty')
  await dialog.getByLabel('Extra Large').check()
  await dialog.getByText('Apply',{exact:true}).click()
  await expect(dialog).toContainText('Extra Large selected')
  await expect(dialog).toContainText('No penalty')
  await dialog.getByText('Got it').click()
  await page.reload()
  await page.getByRole('button',{name:'Game menu'}).click()
  await expect(page.getByRole('combobox',{name:'Muggins Penalty'})).toHaveValue('no-penalty')
  await expect(page.getByRole('button',{name:/Card Size/})).toContainText('Extra Large')
  await page.addInitScript(() => {
    const prefix = 'CognitoIdentityServiceProvider.fixture.'
    localStorage.setItem(prefix+'LastAuthUser','second')
    for (const key of ['accessToken','idToken']) localStorage.setItem(prefix+'second.'+key,localStorage.getItem(prefix+'demo.'+key))
  })
  await page.reload()
  await expect(dialog).toBeVisible()
})

for (const [name,width,height,font] of sizes) {
  test(name+' dealer comparison and starter hand use the selected size', async ({page}) => {
    await page.setViewportSize({width:320,height:568})
    await resume(page,'computer','cutting')
    await choose(page,name)
    const cuts = page.locator('.dealer-cuts .cut-face')
    await expect(cuts).toHaveCount(2)
    for (const cut of await cuts.all()) {
      await expect(cut).toHaveCSS('width',width+'px')
      await expect(cut).toHaveCSS('height',height+'px')
      await expect(cut.locator('div > div').last()).toHaveCSS('font-size',font+'px')
    }
    await resume(page,'computer','cutForStarter')
    const faces = page.locator('.hand-row .hand-card')
    await expect(faces).toHaveCount(4)
    for (const w of [320,390,480,844]) {
      await page.setViewportSize({width:w,height:720})
      const boxes = await faces.evaluateAll(nodes=>nodes.map(el=>({
        width:el.offsetWidth,height:el.offsetHeight,top:el.offsetTop,
        fits:el.scrollWidth<=el.clientWidth && el.scrollHeight<=el.clientHeight,
        font:getComputedStyle(el).fontSize
      })))
      expect(boxes.every(box=>box.fits && box.font===font+'px')).toBe(true)
      expect(boxes.every(box=>box.width===width && box.height===height)).toBe(true)
      const available = await faces.first().evaluate(el=> {
        const region=el.closest('.hand-region')
        return region.clientWidth - 2*parseFloat(getComputedStyle(region).paddingInlineStart)
      })
      expect(boxes.filter(box=>box.top===boxes[0].top)).toHaveLength(available>=4*width+24?4:2)
      if (w===844) expect(new Set(boxes.map(box=>box.top)).size).toBe(1)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(w)
    }
    await choose(page,name==='Large'?'Extra Large':'Large')
    await expect(faces.first()).toHaveCSS('width',name==='Large'?'120px':'100px')
  })
}

for (const [name,width,height,font] of sizes) {
  for (const style of ['classic','angled','side-edge','isometric','book-open']) {
    test('152: '+name+' starter reveal and final card, '+style,async ({page})=>{
      await page.setViewportSize({width:390,height:844})
      await page.addInitScript(style=>localStorage.setItem('cribbage-deckcut-style',style),style)
      await resume(page,'computer','cutForStarter')
      await choose(page,name)
      await page.locator('.cursor-pointer').filter({hasText:'TAP TO CUT'}).last().click()
      const reveal = page.locator('.cut-face')
      await expect(reveal).toHaveCSS('width',width+'px')
      await expect(reveal).toHaveCSS('height',height+'px')
      await expect(reveal.locator('div > div').last()).toHaveCSS('font-size',font+'px')
      await expect.poll(async()=> {
        const box=await reveal.boundingBox()
        return box && Math.abs(box.x+box.width/2-195)<2 && Math.abs(box.height-height)<1
      },{intervals:[50,100],timeout:2000}).toBe(true)
      const starter = page.getByText('Cut Card:',{exact:true}).locator('..').locator('.hand-card')
      await expect(starter).toHaveCSS('width',width+'px')
      await expect(starter).toHaveCSS('height',height+'px')
      const box = await starter.boundingBox()
      expect(Math.abs(box.x + box.width / 2 - 195)).toBeLessThan(2)
    })
  }
}

test('152: computer cut uses the saved Large size', async ({page}) => {
  await resume(page)
  await choose(page,'Large')
  await resume(page,'player','cutForStarter')
  const reveal = page.locator('.cut-face')
  await expect(reveal).toHaveCSS('width','100px')
  await expect(reveal).toHaveCSS('height','140px')
  const starter = page.getByText('Cut Card:',{exact:true}).locator('..').locator('.hand-card')
  await expect(starter).toHaveCSS('width','100px')
  await expect(starter).toHaveCSS('height','140px')
})

test('153/154: counting stacks and centers the starter suit below its rank at every size', async ({page}) => {
  await page.setViewportSize({width:390,height:844})
  await resume(page,'computer','counting')
  const starter = page.getByText('Cut Card:',{exact:true}).locator('..').locator('.hand-card')
  for (const size of names) {
    await choose(page,size)
    const [card,rank,suit] = await starter.evaluate(el =>
      [el,...el.children].map(node => node.getBoundingClientRect().toJSON()))
    expect(suit.top, size).toBeGreaterThanOrEqual(rank.bottom - 0.5)
    for (const glyph of [rank,suit]) {
      expect(Math.abs(glyph.x + glyph.width/2 - card.x - card.width/2), size).toBeLessThan(1)
    }
    expect(Math.abs(rank.top - card.top - (card.bottom - suit.bottom)), size).toBeLessThan(1)
  }
})

test('Harvest preview shows the full cream margin above the counting controls', async ({page}) => {
  page.extra = {cardBackId:'tractor-benton'}
  await page.setViewportSize({width:1000,height:620})
  await resume(page,'computer','counting')
  const pile = page.locator('[data-crib-pile] [aria-label="Harvest"]')
  await expect(pile).toHaveCount(4)
  await pile.last().click()
  const close = page.getByRole('button',{name:'Close card preview'})
  const preview = close.locator('..')
  const painting = preview.getByRole('img',{name:'Harvest'})
  await expect(painting).toHaveAttribute('viewBox','0 0 400 575')
  for (const width of [1000,390]) {
    await page.setViewportSize({width,height:620})
    await expect(preview).toHaveCSS('background-color','rgb(0, 0, 0)')
    expect(await preview.evaluate(el => el.contains(document.elementFromPoint(innerWidth/2,innerHeight-10)))).toBe(true)
    await expect(painting).toBeInViewport({ratio:0.99})
    const box = await painting.boundingBox()
    expect(box.width/box.height).toBeCloseTo(400/575,2)
  }
  await preview.getByText('About the Style').click()
  await expect(preview.getByText(/In the style of Thomas Hart Benton/)).toBeVisible()
  await close.click()
  await expect(close).toHaveCount(0)
})

for (const phase of ['cribSelect','play','counting']) {
  test('switching sizes keeps both hands separated during '+phase, async ({page})=>{
    await page.setViewportSize({width:320,height:568})
    if (phase==='play') {
      const prior=['A','6','7'].map(rank=>({rank,suit:'♠',value:Number(rank)||1}))
      page.extra={playerPlayedCards:prior,computerPlayedCards:prior.map(c=>({...c,suit:'♦'}))}
    }
    await resume(page,'computer',phase)
    if (phase!=='counting') await page.locator(hand).first().click()
    for (const [name,w,h,,pw,ph] of [...sizes,sizes[0],sizes[2],sizes[0]]) {
      await choose(page,name)
      const rows=await page.locator('.hand-row:visible, .play-row:visible').evaluateAll(rows=>rows.map(row=>({
        played:row.classList.contains('play-row'),
        cards:Array.from(row.querySelectorAll('.hand-card,.played-card'),el=>el.getBoundingClientRect().toJSON())
      })))
      expect(rows.length).toBe(phase==='play'?4:2)
      for (const {played,cards} of rows) {
        expect(cards.length).toBeGreaterThan(1)
        for (const [i,card] of cards.entries()) {
          expect([card.width,card.height],name).toEqual(played?[pw,ph]:[w,h])
          for (const other of cards.slice(i+1)) {
            const gap=Math.max(other.left-card.right,card.left-other.right,other.top-card.bottom,card.top-other.bottom)
            expect(gap,name+' card clearance').toBeGreaterThanOrEqual(8)
          }
        }
      }
      if (phase!=='counting') await expect(page.locator(hand).first()).toHaveClass(/ring-cyan/)
    }
  })
}

test('a size change during the deal waits for the last card', async ({page})=>{
  await page.setViewportSize({width:390,height:844})
  await resume(page,'computer','cutting')
  await choose(page,'Extra Large')
  await page.getByText(/Deal the Cards|Let Computer Deal/).click()
  await page.locator(hand).first().waitFor({state:'attached'})
  await choose(page,'Standard Plus')
  await expect(page.getByText('Size changes after animation')).toBeVisible()
  await expect(page.locator(hand).first()).toHaveCSS('width','120px')
  await expect(page.getByText('Select 2 more cards',{exact:true})).toBeVisible({timeout:10000})
  await expect(page.locator(hand)).toHaveCount(6)
  await expect(page.locator(hand).first()).toHaveCSS('width','60px')
  await expect(page.getByText('Size changes after animation')).toHaveCount(0)
})
