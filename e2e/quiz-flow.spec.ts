import { test, expect } from '@playwright/test';

test.describe('Pokemon Quiz Battle — v5 flow', () => {
  test('E2E-01: タイトルから設定画面へ遷移', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('press-start')).toBeVisible();
    await page.getByTestId('press-start').click();
    await expect(page).toHaveURL(/\/setup/);
    await expect(page.getByText('プレイヤー設定')).toBeVisible();
  });

  test('E2E-02: 設定→ゲーム→操作説明閉→早押し→手動⭕→図鑑モーダル', async ({ page }) => {
    await page.goto('/setup');
    await expect(page.getByTestId('start-game')).toBeVisible();
    await page.getByTestId('start-game').click();
    await expect(page).toHaveURL(/\/game/);

    // 操作説明オーバーレイを閉じる（Enter でも可）
    await expect(page.getByTestId('howtoplay-close')).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('howtoplay-close').click();

    // シルエットキャンバスが表示される
    await expect(page.getByTestId('silhouette-canvas')).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(500);

    // P1 早押し
    await page.keyboard.press('q');

    // JUDGING フェーズで「⭕ P1 正解」ボタンが有効
    await expect(page.getByRole('button', { name: /⭕ P1 正解/ })).toBeEnabled({ timeout: 5_000 });
    await page.getByRole('button', { name: /⭕ P1 正解/ }).click();

    // 図鑑モーダルが出て、次の問題ボタンが表示される
    await expect(page.getByRole('button', { name: /次の問題へ/ })).toBeVisible({ timeout: 5_000 });
  });

  test('E2E-03: 誤答ロックアウト→P2 が早押しできる', async ({ page }) => {
    await page.goto('/setup');
    await page.getByTestId('start-game').click();
    await expect(page).toHaveURL(/\/game/);
    await page.getByTestId('howtoplay-close').click();
    await page.waitForTimeout(500);

    // P1 早押し → 手動で ❌ 判定
    await page.keyboard.press('q');
    await expect(page.getByRole('button', { name: /⭕ P1 正解/ })).toBeEnabled({ timeout: 5_000 });
    // ❌ P1 不正解ボタン
    await page.locator('button', { hasText: /^❌$/ }).first().click();

    // ロックアウト表示が出る（v6.1: 文言変更）
    await expect(page.getByText(/P1 はロックアウト/)).toBeVisible({ timeout: 3_000 });

    // P2 は早押しできる
    await page.keyboard.press('p');
    await expect(page.getByRole('button', { name: /⭕ P2 正解/ })).toBeEnabled({ timeout: 5_000 });
  });
});
