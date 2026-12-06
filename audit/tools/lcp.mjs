// Mesure simple du LCP et du CLS sur téléphone simulé (CPU ×4, réseau 4G lent) : node lcp.mjs BASE /chemin…
import { chromium, devices } from "playwright"

const [base, ...paths] = process.argv.slice(2)
const browser = await chromium.launch({ channel: "chrome" })
const out = {}
for (const p of paths.length ? paths : ["/"]) {
  const ctx = await browser.newContext({ ...devices["iPhone 13"] })
  const page = await ctx.newPage()
  const cdp = await ctx.newCDPSession(page)
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 })
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 })
  await page.addInitScript(() => {
    window.__lcp = 0
    window.__cls = 0
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime }).observe({ type: "largest-contentful-paint", buffered: true })
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value }).observe({ type: "layout-shift", buffered: true })
  })
  await page.goto(base + p, { waitUntil: "load" })
  await page.waitForTimeout(3000)
  out[p] = await page.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: +window.__cls.toFixed(3) }))
  await ctx.close()
}
await browser.close()
console.log(JSON.stringify(out))
