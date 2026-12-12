import { defineConfig, devices } from "@playwright/test";

// E2E-tests draaien tegen een productiebuild met de meegeleverde snapshot (VRIJSTAAN_OFFLINE=1), zodat ze
// zonder netwerk en zonder Supabase reproduceerbaar zijn. Eerst bouwen: `npm run build:offline`.
const PORT = Number(process.env.PORT ?? 3100);
const chromiumPath = process.env.PW_CHROMIUM_PATH;
// E2E_BASE_URL (bijvoorbeeld https://camperdashboard.vercel.app) draait dezelfde tests tegen een draaiende site, zonder
// eigen server en zonder momentopname: bedoeld voor lezen op productie (LANCERING 3.1). Specs die schrijven of inloggen
// slaan zich dan over via `skipOnRemote` (fixtures.ts), met reden.
const REMOTE_URL = process.env.E2E_BASE_URL?.replace(/\/$/, "");

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: REMOTE_URL ?? `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    // page.route onderschept geen verzoeken van de service worker; die cachet /api/places en zou nagemaakte data omzeilen
    serviceWorkers: "block",
    launchOptions: chromiumPath ? { executablePath: chromiumPath } : undefined,
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: REMOTE_URL
    ? undefined
    : {
        command: `npx next start -p ${PORT}`,
        url: `http://localhost:${PORT}/api/places`,
        env: { VRIJSTAAN_OFFLINE: "1" },
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
});
