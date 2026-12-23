import { expect, Page, test } from '@playwright/test';
import {
  addPerson,
  ANNA,
  BARTEK,
  expectNoSidewaysScroll,
  faint,
  fromProfile,
  login,
} from './helpers';

test.describe.configure({ mode: 'parallel' });

const shots = process.env['SHOTS'];
const theme = (page: Page) => page.evaluate(() => document.documentElement.dataset['theme']);

test('tryb nocny: ustawienie systemu, przełącznik i zapamiętany wybór', async ({ browser }) => {
  const anna = await login(browser, ANNA);
  expect(await theme(anna)).toBe('day');
  const toggle = anna.getByRole('button', { name: 'Tryb nocny' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  expect(await theme(anna)).toBe('night');
  await expect(anna.locator('app-hero img[src="venezia-noc.webp"]')).toHaveCSS('opacity', '1');
  await expect(anna.locator('meta[name=theme-color]')).toHaveAttribute('content', '#080e1c');

  // Po odświeżeniu noc jest od pierwszego malowania, zanim ruszy aplikacja.
  await anna.route('**/main*.js', (route) => route.abort());
  await anna.goto('/', { waitUntil: 'commit' });
  await expect.poll(() => theme(anna)).toBe('night');
  await anna.unroute('**/main*.js');

  // Bez własnego wyboru strona idzie za systemem, także gdy ten się zmieni.
  const guest = await (await browser.newContext({ colorScheme: 'dark' })).newPage();
  await guest.goto('/');
  await expect(guest.getByRole('button', { name: 'Tryb nocny' })).toBeVisible();
  expect(await theme(guest)).toBe('night');
  if (shots) {
    await guest.waitForLoadState('networkidle');
    await guest.screenshot({ path: `${shots}/noc-logowanie.png` });
  }
  await guest.emulateMedia({ colorScheme: 'light' });
  await expect.poll(() => theme(guest)).toBe('day');
});

test('zmiana trybu przenika płynnie i nie blokuje strony', async ({ browser }) => {
  const anna = await login(browser, ANNA);
  const errors: string[] = [];
  anna.on('pageerror', (error) => errors.push(error.message));
  const toggle = anna.getByRole('button', { name: 'Tryb nocny' });
  const ground = () =>
    anna.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  const day = await ground();
  await toggle.click();
  // Zatrzymujemy przejście w połowie: barwy tła i nocny obraz są wtedy dokładnie pomiędzy.
  await anna.evaluate(async () => {
    const dusk = () =>
      document
        .getAnimations()
        .find((a) => a instanceof CSSTransition && a.transitionProperty === '--notte');
    while (!dusk()) await new Promise(requestAnimationFrame);
    dusk()!.pause();
    dusk()!.currentTime = 600;
  });
  await expect(anna.locator('app-hero img[src="venezia-noc.webp"]')).toHaveCSS('opacity', '0.5');
  const between = await ground();
  expect(between).not.toBe(day);
  if (shots) await anna.screenshot({ path: `${shots}/zmierzch.png` });

  // W trakcie przenikania strona reaguje, także na ponowne przełączenie.
  await toggle.click();
  await expect.poll(() => theme(anna)).toBe('day');
  await expect.poll(ground).toBe(day);
  await toggle.click();
  await anna.getByRole('link', { name: 'Rozpocznij głosowanie' }).click();
  await expect(anna.getByRole('heading', { name: 'Zacznij od zera' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('tryb nocny i dzienny: czytelny tekst na każdej stronie', async ({ browser }) => {
  const anna = await login(browser, ANNA);
  const phone = await login(browser, BARTEK, { width: 360, height: 740 });
  await phone.getByRole('button', { name: 'Profil:' }).click();
  await phone.getByRole('button', { name: 'Tryb nocny' }).click();
  await expect(phone.getByRole('button', { name: 'Tryb dzienny' })).toBeVisible();
  await expectNoSidewaysScroll(phone);
  await phone.keyboard.press('Escape');

  const check = async (name: string) => {
    for (const mode of ['day', 'night']) {
      if ((await theme(anna)) !== mode)
        await anna.getByRole('button', { name: 'Tryb nocny' }).click();
      await anna.waitForTimeout(1500); // zmierzch, świt i ruch kulek
      expect(await faint(anna), `${name}, ${mode}`).toEqual([]);
    }
    if (shots) await anna.screenshot({ path: `${shots}/noc-${name}.png`, fullPage: true });
  };
  const title = `Nocny rejs? ${Date.now()}`;
  await anna.getByRole('link', { name: 'Rozpocznij głosowanie' }).click();
  await expect(anna.getByText('Zacznij od zera')).toBeVisible();
  await check('wybor');
  await anna.getByRole('link', { name: 'Pusta ankieta' }).click();
  await anna.getByLabel('Pytanie').fill(title);
  await anna.getByLabel('Opcja 1', { exact: true }).fill('Murano');
  await anna.getByLabel('Opcja 2', { exact: true }).fill('Burano');
  await anna.getByText('Opcje dodatkowe').click();
  await anna.getByRole('button', { name: 'Dodaj opcję specjalną' }).click();
  await anna.getByRole('button', { name: 'Rozpocznij głosowanie' }).click();
  await expect(anna.getByRole('alert')).toBeVisible(); // brak nazwy opcji specjalnej
  await anna.getByLabel('Dodaj osobę').fill('Bartek');
  await expect(anna.getByRole('button', { name: `${BARTEK} Dodaj` })).toBeVisible();
  await check('kreator');
  await anna.getByLabel('Nazwa opcji specjalnej 1').fill('Los');
  await addPerson(anna, BARTEK);
  await anna.getByRole('button', { name: 'Rozpocznij głosowanie' }).click();
  await anna.getByText('Murano').click();
  await check('karta');
  await anna.getByRole('button', { name: 'Oddaj głos' }).click();
  await anna.getByLabel('Wiadomość').fill('Zabieram latarnię');
  await anna.getByRole('button', { name: 'Wyślij' }).click();
  await expect(anna.getByRole('log').getByText('Zabieram latarnię')).toBeVisible();
  await phone.goto(anna.url());
  await phone.getByText('Burano').click();
  await phone.getByRole('button', { name: 'Oddaj głos' }).click();
  await anna.getByRole('button', { name: 'Gotowość' }).click();
  await check('pokoj');
  await phone.getByRole('button', { name: 'Gotowość' }).click();
  await expect(anna.getByRole('dialog').getByRole('heading')).toBeVisible({ timeout: 20_000 });
  expect(await faint(anna)).toEqual([]);
  if (shots) {
    await anna.waitForTimeout(1200);
    await anna.screenshot({ path: `${shots}/noc-wynik.png` });
  }
  await anna.keyboard.press('Escape');
  await fromProfile(anna, 'Historia');
  await expect(anna.getByRole('link', { name: title })).toBeVisible();
  await check('historia');
  await anna.locator('footer').getByRole('link', { name: 'Prywatność' }).click();
  await check('prywatnosc');
  await anna.locator('footer').getByRole('link', { name: 'Regulamin' }).click();
  await check('regulamin');
  await anna.locator('footer').getByRole('link', { name: 'Zgłoś treść' }).click();
  await expect(anna.getByLabel('Dlaczego')).toBeVisible();
  await check('zgloszenie');
  await anna.getByRole('link', { name: 'Pulpit' }).click();
  await expect(anna.getByRole('heading', { name: 'Publiczne głosowania' })).toBeVisible();
  await check('pulpit');
  if (shots) {
    await phone.goto('/');
    await expect(phone.getByRole('heading', { name: 'Publiczne głosowania' })).toBeVisible();
    await phone.waitForLoadState('networkidle');
    await phone.screenshot({ path: `${shots}/noc-360.png` });
  }
});
