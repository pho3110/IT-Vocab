import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

// STUDY4 light/dark screenshots + Question Palette verification + theme toggle cycle.
await mkdir('qa', { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const errors = [];
  for (const theme of ['light', 'dark']) {
    for (const [w, h, mobile] of [[390, 844, true], [1440, 1000, false]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile });
      await ctx.addInitScript(t => localStorage.setItem('it-words-theme-v1', t), theme);
      const page = await ctx.newPage();
      page.on('pageerror', e => errors.push(e.message));
      await page.goto('http://localhost:4173/');
      await expect(page.locator('.s4-home-banner')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(theme);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `qa/study4-${theme}-home-${w}.png` });

      if (!mobile && theme === 'light') {
        await page.getByRole('button', { name: 'Đề thi', exact: true }).click();
        await page.getByRole('button', { name: 'Tạo đề trộn & bắt đầu' }).click();
        const palette = page.getByRole('complementary', { name: 'Bảng câu hỏi trắc nghiệm' });
        await expect(palette).toBeVisible();
        await expect(palette.getByRole('button')).toHaveCount(30);
        await page.locator('.exam-question').first().getByRole('radio').first().check();
        await expect(palette.getByRole('button', { name: 'Câu 6', exact: true })).toHaveClass(/answered/);
        await palette.getByRole('button', { name: 'Câu 22', exact: true }).click();
        await page.waitForTimeout(300);
        await page.screenshot({ path: 'qa/study4-exam-desktop.png' });
      }

      if (mobile && theme === 'light') {
        await page.getByRole('button', { name: 'Các unit', exact: true }).click();
        await page.getByRole('button', { name: /UNIT 01/ }).click();
        await page.getByRole('button', { name: 'Học flashcard', exact: true }).first().click();
        await page.waitForTimeout(250);
        await page.screenshot({ path: 'qa/study4-flashcard-mobile.png' });
      }

      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) {
        errors.push(`overflow ${theme} ${w}`);
      }
      await ctx.close();
    }
  }

  // Default theme is STUDY4 Light -> cycles Light -> Dark -> Auto
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
  const page = await ctx.newPage();
  await page.goto('http://localhost:4173/');
  const toggle = page.locator('.theme-toggle');
  await expect(toggle).toHaveAttribute('aria-label', 'Giao diện: Sáng');
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await toggle.click();
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBeUndefined();
  await page.reload();
  expect(await page.evaluate(() => localStorage.getItem('it-words-theme-v1'))).toBe('auto');
  await ctx.close();

  if (errors.length) throw new Error(errors.join('\n'));
  console.log('STUDY4 theme & exam palette check passed: light/dark screenshots, 30-item Question Palette, no overflow.');
} finally {
  await browser.close();
}
