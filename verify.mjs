import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/chromium' })
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
page.setDefaultTimeout(8000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const base = process.env.APP_URL || 'http://localhost:3000/'
const query = (locator) => page.locator(locator)
const ready = () => page.waitForFunction(() => document.querySelector('#bottles')?.width > 300)
const flavor = async (text) => {
  await page.waitForFunction(
    (text) =>
      document.querySelector('h2')?.innerText.replace('\n', ' ') === text &&
      getComputedStyle(document.querySelector('#copy')).opacity === '1' &&
      !document.querySelector('#details').inert,
    text,
  )
}
const lineup = () =>
  page.waitForFunction(
    () => scrollY === 0 && getComputedStyle(document.querySelector('h1')).opacity === '1',
  )
try {
  await page.goto(base)
  await ready()
  await page.mouse.wheel(0, 105)
  await flavor('Fruit Punch')
  assert.equal(await query('#details button:not(#swatches button)').count(), 0)
  assert.equal(await query('#swatches button').count(), 6)
  await page.getByRole('button', { name: 'Lemon Lime', exact: true }).click()
  await flavor('Lemon Lime')
  await page.getByRole('button', { name: 'Fruit Punch', exact: true }).click()
  await flavor('Fruit Punch')
  await query('#explore').click()
  await lineup()
  console.log('Wheel, flavor dots and return passed')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const name of [
    'Fruit Punch',
    'Lemon Lime',
    'Pink Lemonade',
    'Blue Raspberry',
    'Citrus Burst',
    'Orange Mango',
  ]) {
    await page.getByRole('button', { name: 'Explore ' + name, exact: true }).click()
    await flavor(name)
    await query('nav a').click()
    await lineup()
  }
  await query('#explore').focus()
  await page.keyboard.press('Enter')
  await flavor('Fruit Punch')
  await query('#swatches button').last().click()
  await flavor('Orange Mango')
  await page.keyboard.press('Home')
  await lineup()
  console.log('Direct selection, reduced motion, swatches and keyboard passed')
  for (const button of await page.locator('[data-page]').all()) {
    await button.click()
    assert(await query('dialog').isVisible())
    if ((await button.getAttribute('data-page')) === 'stores') {
      await page.evaluate(() => {
        window.open = (url) => (window.testUrl = url)
      })
      await query('#location').fill('San Diego')
      await page.keyboard.press('Enter')
      const url = await page.evaluate(() => window.testUrl)
      assert.equal(new URL(url).searchParams.get('query'), 'ACTIVATE vitamin water near San Diego')
    }
    await page.keyboard.press('Escape')
    assert(await query('dialog').isHidden())
  }
  console.log('Navigation, dialogs and maps URL passed')
  await page.setViewportSize({ width: 390, height: 844 })
  await query('#toggle').click()
  await query('[data-page="faq"]').click()
  await query('summary').first().click()
  assert((await query('details').first().getAttribute('open')) !== null)
  await query('#close').click()
  assert(await query('nav').isHidden())
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : get.call(this, type, ...args)
    }
  })
  await page.reload()
  await ready()
  await query('#explore').click()
  await flavor('Fruit Punch')
  assert.equal(await query('#details button').count(), 6)
  await query('#swatches button').nth(2).click()
  await flavor('Pink Lemonade')
  assert.deepEqual(errors, [])
  console.log('Mobile menu and WebGL fallback passed')
} finally {
  await browser.close()
}
