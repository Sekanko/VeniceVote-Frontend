import { expect, Page, test } from '@playwright/test';
import {
  CELINA,
  expectEvenColumns,
  expectNoSidewaysScroll,
  faint,
  fromProfile,
  login,
} from './helpers';

const shots = process.env['SHOTS'];
/** Zastępczy Discord z `make auth`. */
const discord = process.env['DISCORD_URL'] ?? 'http://localhost:8090/discord';

async function look(page: Page, name: string) {
  for (const [mode, width] of [
    ['day', 1280],
    ['night', 1280],
    ['night', 360],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate((theme) => (document.documentElement.dataset['theme'] = theme), mode);
    await page.waitForTimeout(1400); // zmierzch
    const tab = page.getByRole('button', { name: 'Ankieta', exact: true });
    if (await tab.isVisible()) await tab.click();
    expect(await faint(page), `${name}, ${mode}, ${width}`).toEqual([]);
    await expectNoSidewaysScroll(page);
    if (shots)
      await page.screenshot({ path: `${shots}/${name}-${mode}-${width}.png`, fullPage: true });
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}

test('bot na serwerze, wynik wysłany sam i ponownie z pokoju', async ({ browser, request }) => {
  test.setTimeout(90_000);
  const sent = async (text: string): Promise<{ channel: string; content: string }[]> => {
    const all = await (await request.get(`${discord}/messages`)).json();
    return all.filter((m: { content: string }) => m.content.includes(text));
  };
  const celina = await login(browser, CELINA);
  await fromProfile(celina, 'Discord');
  await expect(celina.getByRole('heading', { name: 'Discord' })).toBeVisible();
  const servers = celina.getByRole('listitem').filter({ hasText: 'Rada Dziesięciu' });
  if (await servers.isVisible()) {
    await servers.getByRole('button', { name: 'Odłącz serwer' }).click();
    await servers.getByRole('button', { name: 'Odłącz serwer' }).click();
  }
  await expect(celina.getByText('Nie masz jeszcze żadnego serwera z botem.')).toBeVisible();

  // Kreator podpowiada dodanie bota i sam zauważa, że już jest.
  const title = `Kto prowadzi gondolę? ${Date.now()}`;
  const creator = await celina.context().newPage();
  await creator.goto('/polls/new');
  await creator.getByLabel('Pytanie').fill(title);
  await creator.getByLabel('Opcja 1', { exact: true }).fill('Marco');
  await creator.getByLabel('Opcja 2', { exact: true }).fill('Polo');
  await expect(creator.getByRole('link', { name: 'Dodaj bota' })).toBeVisible();

  const add = celina.getByRole('link', { name: 'Dodaj bota do serwera' });
  await add.click();
  await celina.getByRole('link', { name: 'Anuluj' }).click();
  await expect(celina.getByRole('alert')).toContainText('anulowane');
  await add.click();
  await celina.getByRole('link', { name: 'Rada Dziesięciu' }).click();
  await expect(celina.getByText('Bot już tu jest. Wybierz jeszcze kanał.')).toBeVisible();
  await celina.getByLabel('Domyślny kanał').selectOption('#wyniki');
  await expect(celina.getByText('Zapisano.')).toBeVisible();
  await celina.getByRole('button', { name: 'Wyślij próbną wiadomość' }).click();
  await expect(celina.getByText('Wysłano.')).toBeVisible();
  await look(celina, 'discord');

  await creator.evaluate(() => window.dispatchEvent(new Event('focus')));
  await creator.getByText('Wyślij automatycznie').click();
  await expect(creator.getByLabel('Kanał')).toHaveValue('101/202'); // domyślny
  const preview = creator.getByTestId('discord-preview');
  await expect(preview).toContainText('Wygrywa: Marco (66,7%)');
  await creator.getByText('Własna', { exact: true }).click();
  const message = creator.getByLabel('Treść wiadomości na Discorda');
  await message.fill(`${title}: płynie **{wynik}**! `);
  await creator.getByRole('button', { name: '{link}' }).click();
  await expect(message).toHaveValue(`${title}: płynie **{wynik}**! {link}`);
  await expect(preview).toContainText('płynie Marco! http');
  await expectEvenColumns(creator);
  await creator.evaluate(() => scrollTo(0, 0));
  await look(creator, 'discord-kreator');
  await creator.getByRole('button', { name: 'Rozpocznij głosowanie' }).click();

  await expect(creator.getByText('Wynik może trafić na Discorda.')).toBeVisible();
  await creator.getByText('Marco').click();
  await creator.getByRole('button', { name: 'Oddaj głos' }).click();
  await expect(creator.getByText('bot wyśle wynik na #wyniki')).toBeVisible();
  await creator.getByRole('button', { name: 'Gotowość' }).click();
  await expect(creator.getByText('Koło się kręci…')).toBeVisible({ timeout: 10_000 });
  expect(await sent(title)).toEqual([]);
  await expect(creator.getByRole('dialog')).toBeVisible({ timeout: 20_000 });
  await creator.keyboard.press('Escape');
  await expect(creator.getByText('Wysłano na #wyniki (Rada Dziesięciu)')).toBeVisible();
  const [first, ...rest] = await sent(title);
  expect(rest).toEqual([]);
  expect(first.channel).toBe('wyniki');
  expect(first.content).toContain('płynie **Marco**! http');
  expect(first.content).toContain(new URL(creator.url()).pathname);

  // Ponownie, najpierw tam, gdzie bot nie może pisać.
  await creator.getByRole('button', { name: 'Wyślij ponownie' }).click();
  await creator.getByLabel('Kanał').selectOption('#tylko-do-odczytu');
  const send = creator.getByRole('button', { name: 'Wyślij na Discorda' });
  await send.click();
  await expect(creator.getByRole('alert')).toContainText('Bot nie może pisać na tym kanale');
  await expect(creator.getByText('Wysłano na #wyniki (Rada Dziesięciu)')).toBeVisible();
  await creator.getByLabel('Kanał').selectOption('#ogólny');
  await creator.getByText('Gotowa', { exact: true }).click();
  await look(creator, 'discord-pokoj');
  const spare = await creator.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  expect(spare, 'formularz przewija się w kafelku').toBeLessThanOrEqual(0);
  await send.click();
  await expect(creator.getByText('Wysłano na #ogólny (Rada Dziesięciu)')).toBeVisible();
  await expect(creator.getByRole('alert')).toHaveCount(0);
  expect((await sent('Kto prowadzi gondolę?')).at(-1)).toMatchObject({
    channel: 'ogólny',
    content: expect.stringContaining('Wygrywa: **Marco** (100%)'),
  });

  // Kopia ankiety pamięta ustawienia, a odłączony serwer nie blokuje jej zapisania.
  await creator.getByRole('link', { name: 'Powtórz jako nową ankietę' }).click();
  await expect(creator.getByLabel('Kanał')).toHaveValue('101/201');
  await celina.getByRole('button', { name: 'Odłącz serwer Rada Dziesięciu' }).click();
  await celina.getByRole('button', { name: 'Odłącz serwer' }).click();
  await expect(celina.getByText('Nie masz jeszcze żadnego serwera z botem.')).toBeVisible();
  await creator.reload();
  await expect(creator.getByRole('link', { name: 'Dodaj bota' })).toBeVisible();
  await creator.getByRole('button', { name: 'Rozpocznij głosowanie' }).click();
  await expect(creator.getByRole('button', { name: 'Oddaj głos' })).toBeVisible();
});
