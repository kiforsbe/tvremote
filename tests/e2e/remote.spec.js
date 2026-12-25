// tests/e2e/remote.spec.js
const path = require('path');
const { pathToFileURL } = require('url');
const { test, expect } = require('@playwright/test');

const PAGE_URL = pathToFileURL(path.join(__dirname, '../../app/index.html')).href;

test.beforeEach(async ({ page }) => {
  await page.goto(PAGE_URL);
});

// ── Layout: elements present ───────────────────────────────────────────────

test('page has correct title', async ({ page }) => {
  await expect(page).toHaveTitle('TV Remote');
});

test('status dot is present in the power row', async ({ page }) => {
  await expect(page.locator('#status-dot')).toBeAttached();
});

test('remote body is visible', async ({ page }) => {
  await expect(page.locator('.remote')).toBeVisible();
});

test('navigation ring is visible with all direction buttons', async ({ page }) => {
  await expect(page.locator('.nav-ring')).toBeVisible();
  await expect(page.locator('.nav-up')).toBeVisible();
  await expect(page.locator('.nav-down')).toBeVisible();
  await expect(page.locator('.nav-left')).toBeVisible();
  await expect(page.locator('.nav-right')).toBeVisible();
  await expect(page.locator('.nav-ok')).toBeVisible();
});

test('power button is visible', async ({ page }) => {
  await expect(page.locator('.btn-power')).toBeVisible();
});

test('first icon row has three buttons (Back, Home, Play)', async ({ page }) => {
  const icons = page.locator('.icon-row').first().locator('.btn-icon');
  await expect(icons).toHaveCount(3);
});

test('VOL and CH rockers are visible', async ({ page }) => {
  await expect(page.locator('.rockers')).toBeVisible();
  const rockerBtns = page.locator('.btn-rocker');
  await expect(rockerBtns).toHaveCount(4); // VOL+, VOL-, CH+, CH-
});

// ── Layout: sizing ─────────────────────────────────────────────────────────

test('remote body is narrower than 200px', async ({ page }) => {
  const box = await page.locator('.remote').boundingBox();
  expect(box.width).toBeLessThanOrEqual(200);
});

test('remote body is taller than it is wide (pill shape)', async ({ page }) => {
  const box = await page.locator('.remote').boundingBox();
  expect(box.height).toBeGreaterThan(box.width);
});
