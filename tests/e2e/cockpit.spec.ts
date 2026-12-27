import { test, expect, type Page } from '@playwright/test'
import { Simulator } from '../../packages/simulation-engine/src'
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const warnings = new WeakMap<Page, string[]>()
test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  warnings.set(page, errors)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (!r.ok() && r.status() >= 400) errors.push(r.url())
  })
  await page.goto('/')
  await expect(page.locator('.g-value').first()).not.toHaveText('—')
})
test.afterEach(({ page }) => expect(warnings.get(page)).toEqual([]))
async function shot(p: Page, name: string) {
  if (!process.env.ECO_SHOTS) return
  await p.waitForTimeout(450)
  await p.screenshot({ path: 'assets/screenshots/' + name + '.png' })
}
test('tablet cockpit, live controls, stale and recovery', async ({ page }) => {
  await expect(page.locator('.twin canvas')).toBeVisible()
  await page.waitForTimeout(900)
  for (const [width, height] of [
    [1280, 800],
    [1920, 1200],
    [1024, 600],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    if (width === 1280 || width === 1920) await shot(page, 'cockpit-' + width)
    const boxes = await page
      .locator('.dial,.metric,header,nav')
      .evaluateAll((items) => items.map((el) => el.getBoundingClientRect().toJSON()))
    for (const b of boxes) {
      expect(b.left).toBeGreaterThanOrEqual(-1)
      expect(b.right).toBeLessThanOrEqual(width + 1)
      if (width > 760) expect(b.bottom).toBeLessThanOrEqual(height + 1)
    }
    if (width > 760) expect(boxes[0].bottom).toBeLessThanOrEqual(boxes[2].top + 2)
  }
  await page.setViewportSize({ width: 1280, height: 800 })
  await btn(page, 'Simulator').click()
  await page.getByRole('slider', { name: 'Speed', exact: true }).fill('42')
  await expect(page.locator('.g-value').first()).toHaveText('42')
  await btn(page, 'Front left').click()
  await expect(page.locator('.state-row')).toContainText('Open')
  await shot(page, 'simulator')
  await page.getByLabel('Scenario').selectOption('Connection lost')
  await expect(page.locator('.g-value').first()).toHaveText('—')
  await expect(page.locator('.connection')).toContainText('Offline')
  await page.getByLabel('Scenario').selectOption('Missing sensors')
  await expect(page.locator('.metric').nth(1)).toContainText('unavailable')
  await page.getByLabel('Scenario').selectOption('Stale samples')
  await expect(page.locator('.connection')).toContainText('Stale')
  await page.getByLabel('Scenario').selectOption('Urban cruise')
  await expect(page.locator('.connection')).toContainText('Connected')
})
test('inspection reuses the three-dimensional scene and exits to driving', async ({ page }) => {
  await btn(page, 'Simulator').click()
  await page.getByLabel('Scenario').selectOption('Open doors')
  await btn(page, 'Close panel').click()
  await btn(page, 'Inspect 3D').click()
  const canvas = await page.locator('.scene canvas').elementHandle()
  await btn(page, 'Isometric').click()
  await expect(page.locator('canvas')).toBeVisible()
  await page.waitForTimeout(950)
  await shot(page, 'twin')
  await btn(page, 'Rear').click()
  await btn(page, 'Thermal').click()
  await expect(btn(page, 'Thermal')).toHaveAttribute('aria-pressed', 'true')
  expect(await canvas?.evaluate((e) => e.isConnected)).toBe(true)
  await btn(page, 'Driving').click()
  await expect(btn(page, 'Simulator')).toHaveCount(0)
  await btn(page, 'Exit driving').click()
})
test('all engineering screens, trips, notes and session replay', async ({ page }) => {
  for (const n of ['Engine', 'Cooling', 'Electrical', 'Fuel', 'Diagnostics', 'Trips']) {
    await btn(page, n).click()
    await expect(page.getByRole('heading', { name: n, exact: true, level: 1 })).toBeVisible()
    if (n === 'Engine' || n === 'Cooling') await shot(page, n.toLowerCase())
  }
  await btn(page, 'Start trip').click()
  await page.waitForTimeout(650)
  await btn(page, 'Finish trip').click()
  await expect(page.locator('.log').first()).toContainText('average')
  const file = page.waitForEvent('download')
  await btn(page, 'CSV').click()
  expect((await file).suggestedFilename()).toBe('Trip.csv')
  for (const n of ['Analytics', 'Hardware', 'Maintenance', 'Telemetry Inspector']) {
    await btn(page, 'More').click()
    await page.getByRole('dialog').getByRole('button', { name: n }).click()
    await expect(page.locator('h1')).toHaveText(n)
    if (n === 'Maintenance') {
      await page.getByLabel('Odometer (km)').fill('1234')
      await page.getByLabel('Expense (BRL)').fill('100')
      await btn(page, 'Save service').click()
      await expect(page.locator('.log')).toContainText('Engine oil')
    }
  }
  await btn(page, 'Start recording').click()
  await page.waitForTimeout(1250)
  await btn(page, 'Stop and save').click()
  await expect(btn(page, 'Replay')).toBeVisible()
  await page.getByLabel('Observation').fill('Synthetic motion sample')
  await btn(page, 'Save note').click()
  await expect(page.locator('.ei-note')).toContainText('Synthetic motion sample')
  await page.locator('.detail').evaluate((el) => el.scrollTo(0, 0))
  await shot(page, 'inspector')
  await btn(page, 'Replay').click()
  await expect(page.locator('.source')).toContainText('Replay')
  await expect(page.locator('.connection')).toContainText('Replay ended', { timeout: 10000 })
})
test('production PWA reloads offline with a 3D asset and local preferences', async ({
  page,
  context,
}) => {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await btn(page, 'Settings').click()
  await page.getByLabel('Theme').selectOption('Graphite')
  await page.waitForTimeout(500)
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('main')).toHaveClass(/graphite/)
  await expect(page.locator('.twin canvas')).toBeVisible()
  await expect(page.locator('.g-value').first()).not.toHaveText('—')
  await btn(page, 'Engine').click()
  await expect(page.locator('.graph svg')).toBeVisible()
})
test('real speed locks the UI, simulator and stationary inputs release it safely', async ({ page }) => {
  let send: (speed: number) => void = () => {}
  const sim = new Simulator()
  await page.routeWebSocket('ws://127.0.0.1:9876/ws', (socket) => {
    send = (speed) => {
      const frame = sim.step(0.25, { 'vehicle.speed': speed })
      frame.source = 'gateway'
      frame.signals['vehicle.speed'].quality = 'real'
      socket.send(JSON.stringify(frame))
    }
    send(20)
  })
  await btn(page, 'Settings').click()
  await page.getByLabel('WebSocket address').fill('ws://127.0.0.1:9876/ws')
  await btn(page, 'Connect').click()
  await expect(btn(page, 'Driving locked')).toBeDisabled()
  await expect(btn(page, 'Settings')).toBeDisabled()
  send(0)
  await expect(btn(page, 'Settings')).toBeEnabled()
})
test('WebGL fallback uses an offline static rendering', async ({ page }) => {
  await page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (name: string, ...args: unknown[]) {
        return name === 'webgl2' ? null : Reflect.apply(orig, this, [name, ...args])
      },
    })
  })
  await page.reload()
  await expect(page.locator('.twin img')).toBeVisible()
  await expect
    .poll(() => page.locator('.twin img').evaluate((el) => (el as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(100)
})
