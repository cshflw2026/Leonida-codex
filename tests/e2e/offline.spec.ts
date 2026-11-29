import {expect, test} from '@playwright/test';

test('renders interactive Leonida map, filters, detail sheet, and works offline in airplane mode', async ({
  page,
  context,
}) => {
  const externalRequests: string[] = [];

  page.on('request', (req) => {
    const url = req.url();
    if (
      !url.startsWith('http://127.0.0.1:4173') &&
      !url.startsWith('http://localhost:4173') &&
      !url.startsWith('data:') &&
      !url.startsWith('blob:')
    ) {
      externalRequests.push(url);
    }
  });

  await page.goto('/');

  // Map canvas and cluster/tile layers load
  await expect(page.locator('.leaflet-container')).toBeVisible();
  await expect(page.locator('.leaflet-tile-loaded').first()).toBeVisible({timeout: 15000});

  // Open filters sheet
  await page.getByRole('button', {name: /FILTERI|FILTERS/i}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', {name: /Prikaži|Show/i}).click();

  // Switch to List view, open a non-spoiler item, toggle Found
  await page.getByRole('button', {name: /Popis|List/i}).click();
  await page.getByPlaceholder(/Pretraži|Search/i).fill('Michael');
  await page.getByText(/Michaelov brod|Michael De Santa/i).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', {name: /^Pronađeno$|^Found$/i}).click();
  await page.getByRole('button', {name: /Zatvori|Close/i}).click();

  // Wait for Service Worker precache
  await page.evaluate(async () => {
    if ('serviceWorker' in navigator) {
      await navigator.serviceWorker.ready;
    }
  });

  // Switch to offline airplane mode and reload
  await context.setOffline(true);
  await page.reload();

  await expect(page.locator('.leaflet-container')).toBeVisible();
  await expect(page.getByRole('status')).toContainText(/Izvanmrežni način|Offline mode/i);
  expect(externalRequests).toEqual([]);
});
