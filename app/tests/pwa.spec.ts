import { chromium, test, expect, devices } from '@playwright/test'
import { join } from 'node:path'

test('Chrome installs Atlas and preserves edits across the regular and standalone windows', async ({ baseURL }, info) => {
  // Chrome's disk cache adds long nested paths to its profile on Windows.
  const profile = join(info.project.outputDir, `profile-${info.parallelIndex}-${info.retry}`)
  const context = await chromium.launchPersistentContext(profile, { channel: 'chrome' })
  const manifestId = new URL('/', baseURL).href
  const page = context.pages()[0]
  const client = await context.newCDPSession(page)
  let installed = false
  try {
    await page.goto(manifestId)
    await expect(page.locator('.survey')).toBeVisible()
    await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller?.state)).toBe('activated')
    expect((await client.send('Page.getInstallabilityErrors')).installabilityErrors).toEqual([])
    await client.send('PWA.install', { manifestId })
    installed = true
    await client.send('PWA.changeAppUserSettings', { manifestId, displayMode: 'standalone' })
    const launched = context.waitForEvent('page')
    await client.send('PWA.launch', { manifestId })
    const app = await launched
    await expect(app.locator('.survey')).toBeVisible()
    expect(await app.evaluate(() => matchMedia('(display-mode: standalone)').matches)).toBe(true)

    await Promise.all([
      page.goto(manifestId + '#atlas/' + encodeURIComponent('codex/step-6-expansion/ex-04')),
      app.goto(manifestId + '#atlas/' + encodeURIComponent('codex/step-6-expansion/ex-03')),
    ])
    await Promise.all([page, app].map(async window => {
      await window.getByRole('button', { name: '保存する' }).click()
      await window.getByRole('button', { name: 'LABに追加' }).click()
    }))
    await page.getByRole('navigation').getByRole('button', { name: 'WORLDS' }).click()
    const verify = await context.newPage()
    await verify.goto(manifestId + '#collection')
    await expect(verify.locator('.saved-list')).toContainText('氷棚の下を測る')
    await expect(verify.locator('.saved-list')).toContainText('火山の内部を外から読む')
    await verify.getByRole('navigation').getByRole('button', { name: 'LAB' }).click()
    await expect(verify.getByText('2 ノード · 0 関係')).toBeVisible()

    const worldURL = manifestId + '#worlds/expedition'
    await Promise.all([page.goto(worldURL), app.goto(worldURL)])
    await Promise.all([
      page.getByLabel('面白さ').selectOption('A'),
      app.getByLabel('実現意欲').selectOption('実現したい'),
    ])
    await verify.goto(worldURL)
    await expect(verify.getByLabel('面白さ')).toHaveValue('A')
    await expect(verify.getByLabel('実現意欲')).toHaveValue('実現したい')
  } finally {
    if (installed) await client.send('PWA.uninstall', { manifestId }).catch(() => {})
    await context.close()
  }
})

test('Chrome manifest, offline relaunch and touch navigation through all spaces', async ({ browser, baseURL }, info) => {
  const context = await browser.newContext({ ...devices['Pixel 7'], baseURL, reducedMotion: 'reduce' })
  try {
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.locator('.survey')).toBeVisible()
    await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller?.state)).toBe('activated')

    const client = await context.newCDPSession(page)
    const manifest = await client.send('Page.getAppManifest')
    expect(manifest.errors.filter(error => error.critical)).toEqual([])
    expect(JSON.parse(manifest.data || '{}')).toMatchObject({
      id: '/', start_url: '/', scope: '/', display: 'standalone',
      icons: [
        expect.objectContaining({ src: '/icons/atlas-launcher-192.png', sizes: '192x192', purpose: 'any' }),
        expect.objectContaining({ src: '/icons/atlas-launcher-512.png', sizes: '512x512', purpose: 'any' }),
        expect.objectContaining({ src: '/icons/atlas-launcher-maskable-512.png', sizes: '512x512', purpose: 'maskable' }),
      ],
    })
    const cachedPaths = await page.evaluate(async () => {
      const key = (await caches.keys()).find(name => name.startsWith('frontier-atlas-v1-'))!
      return (await (await caches.open(key)).keys()).map(item => new URL(item.url).pathname)
    })
    expect(cachedPaths).toEqual(expect.arrayContaining(['/data/catalog.json', '/data/detail-17.json', '/manifest.webmanifest', '/icons/atlas-launcher-maskable-512.png']))
    expect(cachedPaths.some(path => path.includes('private'))).toBe(false)

    await context.setOffline(true)
    await page.close()
    const offline = await context.newPage()
    await offline.goto('/?source=qa#atlas')
    const dock = offline.getByRole('navigation', { name: 'メインナビゲーション' })
    const target = offline.locator('.survey-hit').first()
    await expect(target).toBeVisible()
    await offline.screenshot({ path: info.outputPath('atlas-touch-412.png') })
    await target.tap()
    await expect(offline.locator('.facet-label')).toBeVisible()
    await offline.getByRole('textbox', { name: 'カタログを検索' }).fill('Icefin')
    await offline.getByRole('button', { name: '条件を解除' }).tap()
    await offline.getByRole('button', { name: '氷棚の下を測る', exact: true }).tap()
    await expect(offline.getByRole('button', { name: /氷と海の境界/ })).toBeVisible()
    await offline.getByRole('button', { name: '保存する' }).tap()
    await expect(offline.getByRole('button', { name: '保存する' })).toHaveAttribute('aria-pressed', 'true')
    await offline.getByRole('button', { name: 'LABに追加' }).tap()
    await dock.getByRole('button', { name: 'LAB' }).tap()
    await expect(offline.getByText('1 ノード · 0 関係')).toBeVisible()
    await dock.getByRole('button', { name: 'WORLDS' }).tap()
    await expect(offline.getByRole('textbox', { name: '世界を検索' })).toBeVisible()
    await dock.getByRole('button', { name: 'COLLECTION' }).tap()
    await expect(offline.locator('.saved-list')).toContainText('氷棚の下を測る')
    await offline.reload()
    await expect(offline.locator('.saved-list')).toContainText('氷棚の下を測る')
    await offline.setViewportSize({ width: 320, height: 640 })
    await dock.getByRole('button', { name: 'ATLAS' }).tap()
    await expect(offline.getByRole('textbox', { name: 'カタログを検索' })).toBeVisible()
    expect(await offline.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy()
    await offline.getByRole('button', { name: '地図', exact: true }).tap()
    await offline.evaluate(() => scrollTo(0, 0))
    expect(await offline.locator('.survey-hit').evaluateAll(targets => Math.min(...targets.map(target => target.getBoundingClientRect().width)))).toBeGreaterThanOrEqual(44)
    await offline.screenshot({ path: info.outputPath('atlas-touch-320.png') })
    await offline.setViewportSize({ width: 844, height: 390 })
    await expect(offline.locator('.survey')).toBeVisible()
    expect(await offline.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy()
    await offline.screenshot({ path: info.outputPath('atlas-touch-landscape.png') })
  } finally {
    await context.close()
  }
})
