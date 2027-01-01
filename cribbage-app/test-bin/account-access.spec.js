// Exercise route ownership with a stubbed identity provider and disposable files.
// No Cognito connections, game server or real player data are involved.
const {test, expect} = require('@playwright/test')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {CognitoJwtVerifier} = require('aws-jwt-verify')
const {NextRequest} = require('next/server')

test('account files, personal reports and admin actions follow verified identity', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),'crib-account-'))
  const previous = process.cwd
  const original = CognitoJwtVerifier.create
  const routes = {
    game: require('../app/api/game-state/route'),
    stats: require('../app/api/game-stats/route'),
    create: require('../app/api/bug-report/route'),
    reports: require('../app/api/bug-reports/route'),
    seen: require('../app/api/bug-reports/[id]/seen/route'),
    archive: require('../app/api/bug-reports/[id]/archive/route'),
    reply: require('../app/api/bug-reports/[id]/reply/route'),
    admin: require('../app/api/admin/stats/route'),
  }
  const request = (actor, body) => new NextRequest('http://localhost/api/example', {
    method:body ? 'POST':'GET', headers:{authorization:'Bearer '+actor},
    body:body ? JSON.stringify(body) : undefined,
  })
  try {
    process.cwd = () => root
    CognitoJwtVerifier.create = ({tokenUse}) => {
      expect(tokenUse).toBe('id')
      return {verify:async sub=>{
        if(sub === 'expired') throw Error('Token expired')
        return {sub,exp:Math.floor(Date.now()/1000)+600,email_verified:true,
          email:sub === 'admin' ? 'chris@chrisk.com' : sub+'@example.com'}
      }}
    }
    expect((await routes.game.GET(request('expired'))).status).toBe(401)
    expect(fs.readdirSync(root)).toEqual([])
    expect((await routes.game.POST(request('one',{gameState:{playerScore:23}}))).ok).toBeTruthy()
    expect((await routes.stats.POST(request('one',{result:'win',difficulty:'expert'}))).ok).toBeTruthy()
    const own = await (await routes.game.GET(request('one'))).json()
    expect(own.gameState.playerScore).toBe(23)
    expect(own.expertStats.wins).toBe(1)
    const other = await (await routes.game.GET(request('two'))).json()
    expect(other.gameState).toBeNull()
    expect(other.expertStats.wins).toBe(0)
    const report = await (await routes.create.POST(request('one',{userEmail:'two@example.com',description:'test'}))).json()
    expect(report.id).toBeTruthy()
    expect((await (await routes.reports.GET(request('two'))).json()).reports).toEqual([])
    expect((await (await routes.reports.GET(request('one'))).json()).reports).toHaveLength(1)
    const context = {params:Promise.resolve({id:report.id})}
    for(const route of [routes.seen,routes.archive,routes.reply]){
      expect((await route.POST(request('two',{}),context)).status).toBe(403)
    }
    expect((await routes.admin.GET(request('one'))).status).toBe(403)
    expect((await routes.admin.GET(request('admin'))).ok).toBeTruthy()
    expect((await routes.reply.POST(request('admin',{message:'fixed'}),context)).ok).toBeTruthy()
    expect((await routes.seen.POST(request('one',{}),context)).ok).toBeTruthy()
    expect((await routes.archive.POST(request('one',{}),context)).ok).toBeTruthy()
  } finally {
    process.cwd = previous
    CognitoJwtVerifier.create = original
    fs.rmSync(root,{recursive:true,force:true})
  }
})
