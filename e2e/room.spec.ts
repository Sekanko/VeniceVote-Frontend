import { expect, type Page, test } from '@playwright/test';
import { addPerson, ANNA, BARTEK, CELINA, expectNoSidewaysScroll, login } from './helpers';

const shots = process.env['SHOTS'];

/** Cały pokój mieści się na ekranie, a widoczne kafelki kończą się równo. */
async function expectFits(page: Page, name: string): Promise<void> {
  await expectNoSidewaysScroll(page);
  const size = await page.evaluate(() => {
    const boxes = [...document.querySelectorAll('app-room .sheet:not(dialog)')]
      .map((sheet) => sheet.getBoundingClientRect())
      .filter((box) => box.height);
    const columns = new Map<number, number>();
    for (const box of boxes)
      columns.set(box.left, Math.max(columns.get(box.left) ?? 0, box.bottom));
    return {
      page: document.documentElement.scrollHeight - innerHeight,
      bottoms: [...columns.values()],
      wheel: document.querySelector('app-wheel canvas')!.clientWidth,
    };
  });
  if (shots) await page.screenshot({ path: `${shots}/${name}.png` });
  console.log(name, JSON.stringify(size));
  expect(size.page, `${name}: strona się nie przewija`).toBeLessThanOrEqual(0);
  expect(Math.max(...size.bottoms) - Math.min(...size.bottoms), name).toBeLessThan(1);
  if (size.wheel) expect(size.wheel, `${name}: koło`).toBeGreaterThan(160);
}

test('pokój mieści się na ekranie, a na telefonie dzieli się na zakładki', async ({ browser }) => {
  const anna = await login(browser, ANNA);
  const bartek = await login(browser, BARTEK, { width: 360, height: 740 });
  await login(browser, CELINA);
  await anna.goto('/polls/new');
  await anna.getByLabel('Pytanie').fill('Dokąd płyniemy na jesienną wycieczkę rady?');
  await anna.getByLabel('Opcja 1', { exact: true }).fill('Murano');
  await anna.getByLabel('Opcja 2', { exact: true }).fill('Burano');
  await anna.getByText('Publiczne', { exact: true }).click();
  await addPerson(anna, BARTEK);
  await addPerson(anna, CELINA);
  await anna.getByRole('button', { name: 'Rozpocznij głosowanie' }).click();
  await anna.getByText('Murano').click();
  await anna.getByRole('button', { name: 'Oddaj głos' }).click();
  await bartek.goto(anna.url());
  await bartek.getByText('Burano').click();
  await bartek.getByRole('button', { name: 'Oddaj głos' }).click();
  await expect(anna.getByRole('button', { name: 'Gotowość' })).toBeEnabled();
  // Serwer przyjmuje 5 wiadomości naraz, więc są długie.
  for (let i = 1; i <= 5; i++) {
    await anna
      .getByLabel('Wiadomość')
      .fill(`Wiadomość numer ${i}. ${'Płyńmy tam, gdzie wieje. '.repeat(8)}`);
    await anna.getByRole('button', { name: 'Wyślij' }).click();
    await expect(anna.getByLabel('Wiadomość')).toHaveValue('');
  }

  for (const [width, height] of [
    [1280, 720],
    [1440, 790],
    [1920, 1000],
  ]) {
    await anna.setViewportSize({ width, height });
    await anna.waitForTimeout(150);
    await expectFits(anna, `pokoj-${width}`);
  }
  await expect(anna.getByRole('navigation', { name: 'Widok pokoju' })).toBeHidden();

  // Telefon: nowe wiadomości liczy zakładka, a rozmowa otwiera się na ostatniej.
  await expectFits(bartek, 'telefon-kolo');
  const chat = bartek.getByRole('button', { name: 'Rozmowa' });
  await expect(chat).toContainText('5');
  await chat.click();
  await expect(bartek.getByText('Wiadomość numer 5')).toBeInViewport();
  await expect(chat).not.toContainText('5');
  await expectFits(bartek, 'telefon-rozmowa');
  await bartek.getByRole('button', { name: 'Rada', exact: true }).click();
  await expectFits(bartek, 'telefon-rada');
  for (const [width, height] of [
    [1024, 768],
    [768, 1024],
    [360, 740],
    [390, 664],
  ]) {
    await anna.setViewportSize({ width, height });
    for (const tab of ['Koło', 'Ankieta']) {
      await anna.getByRole('button', { name: tab, exact: true }).click();
      await anna.waitForTimeout(150);
      await expectFits(anna, `${tab === 'Koło' ? 'kolo' : 'ankieta'}-${width}`);
    }
  }

  // Start koła przenosi na nie z każdej zakładki, a rozmiar koła się przy tym nie zmienia.
  const wheel = bartek.locator('app-wheel canvas');
  await bartek.getByRole('button', { name: 'Koło', exact: true }).click();
  await expect(wheel).toBeVisible();
  const before = await wheel.evaluate((canvas) => canvas.clientWidth);
  await chat.click();
  await anna.getByRole('button', { name: 'Zakręć kołem teraz' }).click();
  await anna.getByRole('button', { name: 'Zakręć teraz' }).click();
  await expect(bartek.getByText('Ballottino sięga do urny')).toBeVisible();
  expect(await wheel.evaluate((canvas) => canvas.clientWidth)).toBe(before);
  if (shots) await bartek.screenshot({ path: `${shots}/telefon-odliczanie.png` });
});
