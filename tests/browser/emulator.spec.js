import { expect, test } from '@playwright/test';

test('Live Arena loads its server clock from the local Functions emulator', async ({ page }) => {
    const productionRequests = [];
    await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.hostname === '127.0.0.1') return route.continue();
        if (/\.cloudfunctions\.net$|^(firestore|identitytoolkit|securetoken)\.googleapis\.com$/.test(url.hostname)) {
            productionRequests.push(url.hostname);
        }
        return route.abort();
    });
    const clock = page.waitForResponse(response =>
        response.url() === 'http://127.0.0.1:5001/demo-ztypers/asia-south1/getCompetitionClock'
        && response.request().method() === 'POST'
    );
    await page.goto('/live');
    const response = await clock;
    expect(response.ok()).toBeTruthy();
    expect(Number.isFinite((await response.json()).result.serverTimeMs)).toBeTruthy();
    expect(productionRequests).toEqual([]);
    await expect(page.locator('body')).toBeVisible();
});
