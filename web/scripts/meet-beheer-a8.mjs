// Lab-meting A8 (docs/lab-meting-2026-12-09-beheer.md). Gebruik vanuit web/: node scripts/meet-beheer-a8.mjs http://localhost:3100 na
// Lab-meting A8: /admin en /admin/reviews op 390 px, nagemaakte Supabase met vaste vertraging per verzoek.
// Telt admin_dashboard-aanroepen, meet LCP en TBT (som van long tasks boven 50 ms tot 3 s na laden).
import { chromium } from "playwright";

const [base, label] = process.argv.slice(2);
const SUPABASE = "https://qkrmthrhwmmmwswmfgwc.supabase.co";
const VERTRAGING = 300;
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const exp = Math.floor(Date.now() / 1000) + 3600;
const USER = { id: "11111111-1111-4111-8111-111111111111", aud: "authenticated", role: "authenticated", email: "k@example.com", app_metadata: {}, user_metadata: {}, created_at: "2026-10-01T00:00:00Z",
  factors: [{ id: "22222222-2222-4222-8222-222222222222", friendly_name: "B", factor_type: "totp", status: "verified", created_at: "2026-11-24T00:00:00Z", updated_at: "2026-11-24T00:00:00Z" }] };
const SESSION = { access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: USER.id, exp, role: "authenticated", aud: "authenticated", aal: "aal2" })}.sig`, refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: exp, user: USER };
const iso = (m) => new Date(Date.now() - m * 60000).toISOString();
const DASHBOARD = { generated_at: iso(0), core: { published: 2500, departure: 1717, free: 640, price: 1491, goal: 0.9 }, drafts: 1076,
  queues: [{ key: "triage", count: 12, oldest: iso(600) }, { key: "reviews", count: 3, oldest: iso(90) }], triage_sources: {}, incoming: [], apis: [], jobs: [],
  errors: { by_source: [], latest: [] }, decided_24h: { approved: 0, rejected: 0 }, activity: [], updates: [],
  status: { web_last: iso(60), stealth_last: null, scrape_paused: false, rem_paused_at: null, backup: null, deploy: null } };
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH || undefined });
const uit = { admin: [], reviews: [] };
for (const pad of ["/admin", "/admin/reviews"]) {
  for (let i = 0; i < 5; i++) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, serviceWorkers: "block" });
    const page = await ctx.newPage();
    let n = 0;
    await page.addInitScript((s) => {
      localStorage.setItem("vrijstaan-auth", JSON.stringify(s));
      window.__lcp = 0; window.__tbt = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__tbt += Math.max(0, e.duration - 50); }).observe({ type: "longtask", buffered: true });
    }, SESSION);
    await page.route(`${SUPABASE}/**`, async (r) => {
      const u = r.request().url();
      await wacht(VERTRAGING);
      if (u.includes("/auth/v1/user")) return r.fulfill({ json: USER });
      if (u.includes("rpc/is_admin")) return r.fulfill({ json: true });
      if (u.includes("rpc/admin_dashboard")) { n++; return r.fulfill({ json: DASHBOARD }); }
      if (u.includes("rpc/admin_autopilot")) return r.fulfill({ json: { generated_at: iso(0), runs: [] } });
      if (u.includes("rpc/admin_plekken_zone")) return r.fulfill({ status: 500, json: { message: "x" } });
      return r.fulfill({ json: [] });
    });
    await page.goto(base + pad, { waitUntil: "load" });
    await page.waitForSelector("main h1", { timeout: 15000 });
    await wacht(3000);
    const m = await page.evaluate(() => ({ lcp: window.__lcp, tbt: window.__tbt }));
    uit[pad === "/admin" ? "admin" : "reviews"].push({ ...m, aanroepen: n });
    await ctx.close();
  }
}
await browser.close();
const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
for (const [k, rij] of Object.entries(uit))
  console.log(`${label} ${k}: LCP mediaan ${Math.round(med(rij.map((r) => r.lcp)))} ms, TBT mediaan ${Math.round(med(rij.map((r) => r.tbt)))} ms, admin_dashboard per lading ${[...new Set(rij.map((r) => r.aanroepen))].join("/")}`);
