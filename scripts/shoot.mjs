// usage: node scripts/shoot.mjs <url> <outDir> <w> <h> <tag>
import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
const [url, out, w, h, tag] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' })
const p = await b.newPage()
await p.setViewport({ width: +w, height: +h, deviceScaleFactor: 1, isMobile: +w < 600, hasTouch: +w < 600 })
const errs = []
p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()))
await p.goto(url, { waitUntil: 'networkidle0' })
await new Promise(r => setTimeout(r, 800))
const ids = await p.$$eval('[data-card]', els => els.map(e => e.id))
for (const id of ids) {
  await p.evaluate(i => document.getElementById(i).scrollIntoView({ behavior: 'instant' }), id)
  await new Promise(r => setTimeout(r, 1700))
  await p.screenshot({ path: `${out}/${tag}-${id}.png` })
}
console.log(ids.join(','), 'errors:', JSON.stringify(errs))
const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
console.log('horizontal overflow px:', overflow)
await b.close()
