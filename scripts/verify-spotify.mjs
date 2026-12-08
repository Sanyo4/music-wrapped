import puppeteer from 'puppeteer-core'
const url = process.argv[2]
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' })
const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
await p.goto(url, { waitUntil: 'networkidle0' })
for (const q of ['take care', 'whiplash']) {
  await p.goto(url, { waitUntil: 'networkidle0' })
  await p.evaluate(() => document.getElementById('shelf').scrollIntoView())
  await p.click('input[type=search]', { clickCount: 3 }); await p.keyboard.press('Backspace'); await p.type('input[type=search]', q)
  await p.click('.tile'); await new Promise(r => setTimeout(r, 300))
  console.log(q, '->', await p.$eval('dialog h3', e => e.textContent), '|', await p.$eval('a.spotify', a => a.getAttribute('href') + ' target=' + a.target + ' rel=' + a.rel))
  await p.keyboard.press('Escape')
}
await b.close()
