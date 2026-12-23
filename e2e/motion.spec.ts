import { expect, test } from '@playwright/test';
import { ANNA, expectNoSidewaysScroll, login } from './helpers';

test('kto ma w systemie wyłączone animacje, może je włączyć w pokoju', async ({ browser }) => {
  const anna = await login(browser, ANNA, { reducedMotion: 'reduce', width: 390, height: 844 });
  const motion = () => anna.evaluate(() => document.documentElement.dataset['motion']);
  await expect.poll(motion).toBe('off');

  await anna.goto('/polls/new');
  await anna.getByLabel('Pytanie').fill('Ruch?');
  await anna.getByLabel('Opcja 1', { exact: true }).fill('Tak');
  await anna.getByLabel('Opcja 2', { exact: true }).fill('Nie');
  await anna.getByText('Publiczne', { exact: true }).click();
  await anna.getByRole('button', { name: 'Rozpocznij głosowanie' }).click();
  await expect(anna).toHaveURL(/\/polls\/(?!new)/);
  await anna.getByText('Tak', { exact: true }).click();
  await anna.getByRole('button', { name: 'Oddaj głos' }).click();

  const notice = anna.getByText('Twoje urządzenie wyłącza animacje');
  await expect(notice).toBeVisible();
  await expectNoSidewaysScroll(anna);
  if (process.env['SHOTS']) {
    await anna.screenshot({ path: `${process.env['SHOTS']}/ruch-telefon.png` });
    await anna.setViewportSize({ width: 1280, height: 800 });
    await anna.screenshot({ path: `${process.env['SHOTS']}/ruch-komputer.png` });
    await anna.setViewportSize({ width: 390, height: 844 });
  }
  await anna.getByRole('button', { name: 'Włącz animacje' }).click();
  await expect(notice).toBeHidden();
  await expect.poll(motion).toBe('on');

  await anna.reload(); // wybór zostaje w przeglądarce
  await anna.getByRole('button', { name: 'Ankieta', exact: true }).click();
  await anna.getByRole('button', { name: 'Zakręć kołem teraz' }).click();
  await anna.getByRole('button', { name: 'Zakręć teraz' }).click();
  await expect(anna.getByText('Koło się kręci…')).toBeVisible({ timeout: 15_000 });
  const angle = () => anna.locator('app-wheel canvas').getAttribute('data-angle').then(Number);
  await expect.poll(angle).toBeGreaterThan(0.5);
  await expect(anna.getByRole('dialog')).toBeVisible({ timeout: 20_000 });
  const confetti = () =>
    anna.locator('app-result-dialog canvas').evaluate((canvas: HTMLCanvasElement) => {
      const { width, height } = canvas;
      const pixels = canvas.getContext('2d')?.getImageData(0, 0, width, height).data ?? [];
      return pixels.some((value) => value > 0);
    });
  await expect.poll(confetti).toBe(true);
  await anna.getByRole('button', { name: 'Zamknij' }).click();

  await anna.getByRole('button', { name: 'Profil:' }).click();
  if (process.env['SHOTS'])
    await anna.screenshot({ path: `${process.env['SHOTS']}/ruch-menu.png` });
  await anna.getByRole('button', { name: 'Wyłącz animacje' }).click();
  await expect.poll(motion).toBe('off');
});
