import { defineConfig } from '@playwright/test';
import type { SerenityOptions } from '@serenity-js/playwright-test';
import base from './playwright.config';

const SCENARIOS = './e2e/serenity/scenarios';
const REPORT_DIR = 'target/site/serenity';
const PROJECTS = ['chromium', 'mobile-android'];
// Si TARGET_URL existe (ej. https://lugabiz.vercel.app) se prueba el sitio desplegado, sin levantar servidor local.
const TARGET_URL = process.env.VITE_TARGET_URL?.trim();

export default defineConfig<SerenityOptions>({
  ...base,
  testDir: SCENARIOS,
  outputDir: './target/playwright',
  timeout: 90_000, // la Home carga mapas/fuentes externos: `load` puede tardar con red lenta
  reporter: [
    [
      '@serenity-js/playwright-test',
      {
        crew: [
          '@serenity-js/console-reporter',
          ['@serenity-js/serenity-bdd', { specDirectory: SCENARIOS }],
          ['@serenity-js/core:ArtifactArchiver', { outputDirectory: REPORT_DIR }],
        ],
      },
    ],
  ],
  webServer: TARGET_URL ? undefined : base.webServer,
  use: {
    ...base.use,
    baseURL: TARGET_URL || base.use?.baseURL,
    defaultActorName: 'Ana',
    crew: [['@serenity-js/web:Photographer', { strategy: 'TakePhotosOfFailures' }]],
  },
  projects: base.projects?.filter((p) => PROJECTS.includes(p.name ?? '')),
});
