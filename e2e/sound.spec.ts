import { expect, Page, test } from '@playwright/test';
import { ANNA, login } from './helpers';

const shots = process.env['SHOTS'];

/** Najgłośniejsza próbka, która dotarła do głośników przez najbliższe milisekundy. */
async function loudness(page: Page, ms: number): Promise<number> {
  await page.evaluate(() => ((window as unknown as { peak: number }).peak = 0));
  await page.waitForTimeout(ms);
  return page.evaluate(() => (window as unknown as { peak: number }).peak);
}

test('dźwięki koła: odliczanie, terkot i dzwony, a po wyciszeniu cisza', async ({ browser }) => {
  const anna = await login(browser, ANNA);
  await anna.addInitScript(() => {
    const heard = window as unknown as { peak: number };
    heard.peak = 0;
    const connect = AudioNode.prototype.connect as (this: AudioNode, to: AudioNode) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, to: AudioNode) {
      if (to instanceof AudioDestinationNode) {
        const probe = new AnalyserNode(this.context, { fftSize: 2048 });
        const samples = new Float32Array(probe.fftSize);
        connect.call(this, probe);
        setInterval(() => {
          if (this.context.state !== 'running') return;
          probe.getFloatTimeDomainData(samples);
          for (const s of samples) heard.peak = Math.max(heard.peak, Math.abs(s));
        }, 15);
      }
      return connect.call(this, to);
    } as typeof AudioNode.prototype.connect;
  });
  await anna.goto('/polls/new');
  await anna.getByLabel('Pytanie').fill('Czy słychać dzwony?');
  await anna.getByLabel('Opcja 1', { exact: true }).fill('Tak');
  await anna.getByLabel('Opcja 2', { exact: true }).fill('Nie');
  await anna.getByRole('button', { name: 'Rozpocznij głosowanie' }).click();
  await anna.getByText('Tak', { exact: true }).click();
  await anna.getByRole('button', { name: 'Oddaj głos' }).click();
  const toggle = anna.getByRole('button', { name: 'Dźwięki' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await anna.getByRole('button', { name: 'Gotowość' }).click();
  await expect(anna.getByText('Ballottino sięga do urny')).toBeVisible();
  expect(await loudness(anna, 1200), 'odliczanie').toBeGreaterThan(0.05);

  await expect(anna.getByText('Koło się kręci…')).toBeVisible();
  const spinning = await loudness(anna, 1000);
  expect(spinning, 'koło').toBeGreaterThan(0.05);
  expect(spinning, 'bez przesterowania').toBeLessThan(1);

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  if (shots) await anna.screenshot({ path: `${shots}/dzwiek-wyciszony.png` });
  await anna.waitForTimeout(150);
  expect(await loudness(anna, 1000), 'wyciszone').toBe(0);

  // Włączony w trakcie wraca w to samo miejsce, w którym jest koło.
  await toggle.click();
  await expect(anna.getByRole('dialog').getByRole('heading')).toBeVisible({ timeout: 20_000 });
  const result = await loudness(anna, 700);
  expect(result, 'wynik').toBeGreaterThan(0.05);
  expect(result, 'bez przesterowania').toBeLessThan(1);
  await anna.keyboard.press('Escape');

  await toggle.click();
  await anna.reload();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await anna.setViewportSize({ width: 360, height: 700 });
  await anna.getByRole('button', { name: 'Profil:' }).click();
  await expect(anna.getByRole('button', { name: 'Włącz dźwięki' })).toBeVisible();
  if (shots) await anna.screenshot({ path: `${shots}/dzwiek-menu.png` });
});
