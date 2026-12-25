import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests-e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: 'line',
  use: {
    baseURL: 'http://127.0.0.1:5175',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    ...[24, 32].map(defaultFontSize => ({
      name: `chromium-font-${defaultFontSize}`,
      testMatch: ['site-projects.spec.ts', 'site-large-text.spec.ts'],
      metadata: { defaultFontSize },
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: { args: [`--blink-settings=defaultFontSize=${defaultFontSize}`] },
      },
    })),
    // Dialog/drawer pointer dismissal, focus return, standalone capture viewer sizing, the contents
    // list's details-content rules, and the task list's focus and edit sheet.
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
      testMatch: ['dialog.spec.ts', 'drawer.spec.ts', 'capture-viewer.spec.ts', 'site-contents.spec.ts', 'task-list.spec.ts', 'row-actions.spec.ts'],
    },
  ],
  webServer: {
    command: 'pnpm docs:dev --host 127.0.0.1 --port 5175',
    url: 'http://127.0.0.1:5175',
    reuseExistingServer: !process.env.CI,
  },
})
