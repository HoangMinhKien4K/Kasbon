import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

async function main() {
  const baseUrl = process.env.BASE_URL ?? 'http://localhost:3002';
  const outputDir = 'screen-shot';
  await mkdir(outputDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${outputDir}/01-landing.png`, fullPage: true });

  await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'domcontentloaded' });
  await page.getByText('PT Batik Nusantara').first().waitFor();
  await page.getByText('PT Batik Nusantara').first().click();
  await page.getByText('Rizki Fauzan').first().waitFor();
  await page.screenshot({ path: `${outputDir}/02-dashboard.png`, fullPage: true });

  await page.getByRole('button', { name: 'Tarik Kasbon' }).first().click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${outputDir}/03-pull-advance.png`, fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'domcontentloaded' });
  await page.getByText('PT Batik Nusantara').first().waitFor();
  await page.screenshot({ path: `${outputDir}/04-mobile-dashboard.png`, fullPage: true });

  await browser.close();
  console.log(`Screenshots saved to ${outputDir}/`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
