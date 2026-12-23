import { expect, test } from '@playwright/test';
import {
  addPerson,
  ANNA,
  BARTEK,
  CELINA,
  expectNoSidewaysScroll,
  fromProfile,
  login,
} from './helpers';

test.describe.configure({ mode: 'parallel' });

const shots = process.env['SHOTS'];

test('trzy osoby: ankieta, głosy, wspólne koło, historia i kopia', async ({ browser }) => {
  const anna = await login(browser, ANNA);
  const bartek = await login(browser, BARTEK, {
    width: 360,
    height: 740,
    clockSkew: 5 * 60_000,
  });
  const celina = await login(browser, CELINA, { clockSkew: -5 * 60_000 });
  const shot = async (page: typeof anna, name: string) => {
    if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true });
  };
  const title = `Co jemy? ${Date.now()}`;

  // Kreator z zasadą „1, 3 albo wszystkie” i opcją specjalną 10%
  await anna.getByRole('link', { name: 'Rozpocznij głosowanie' }).click();
  await anna.getByRole('link', { name: 'Pusta ankieta' }).click();
  await anna.getByLabel('Pytanie').fill(title);
  await anna.getByLabel('Opcja 1', { exact: true }).fill('Pizza');
  await anna.getByLabel('Opcja 1', { exact: true }).press('Enter');
  for (const [i, label] of ['Sushi', 'Burger', 'Kebab'].entries()) {
    const field = anna.getByLabel(`Opcja ${i + 2}`, { exact: true });
    await expect(field).toBeFocused();
    await field.fill(label);
    if (i < 2) await field.press('Enter');
  }
  await anna.getByText('Opcje dodatkowe').click();
  const rules = anna.getByRole('group', { name: 'Ile głosów można oddać' });
  await rules.getByText('3', { exact: true }).click();
  await rules.getByText('Wszystkie naraz').click();
  await anna.getByRole('button', { name: 'Dodaj opcję specjalną' }).click();
  await anna.getByLabel('Nazwa opcji specjalnej 1').fill('Dieta');
  await expect(anna.getByText('Głosy graczy stanowią 90% koła.')).toBeVisible();
  await addPerson(anna, BARTEK);
  await addPerson(anna, CELINA);
  await shot(anna, 'kreator');
  await anna.getByRole('button', { name: 'Zapisz jako szablon' }).click();
  await anna.getByLabel('Nazwa szablonu').fill(title);
  await anna.getByRole('button', { name: 'Zapisz szablon' }).click();
  await expect(anna.getByText('Zapisano szablon')).toBeVisible();
  await anna.getByRole('button', { name: 'Rozpocznij głosowanie' }).click();

  // Głosy: Anna 1, Bartek 3, Celina wszystkie
  await anna.getByText('Pizza').click();
  await anna.getByRole('button', { name: 'Oddaj głos' }).click();
  await expect(anna.getByRole('heading', { name: 'Rada' })).toBeVisible();

  await bartek.reload();
  await shot(bartek, 'pulpit-360');
  await bartek.getByRole('link', { name: `Zagłosuj: ${title}` }).click();
  await bartek.getByText('3', { exact: true }).click();
  for (const option of ['Sushi', 'Burger', 'Kebab']) await bartek.getByText(option).click();
  await expectNoSidewaysScroll(bartek);
  await shot(bartek, 'karta-360');
  await bartek.getByRole('button', { name: 'Oddaj głos' }).click();

  const legend = anna.getByRole('list', { name: 'Udziały w kole' });
  await expect(legend.getByRole('listitem').filter({ hasText: 'Pizza' })).toContainText('45%');
  await expect(legend.getByRole('listitem').filter({ hasText: 'Sushi' })).toContainText('15%');
  await expect(legend.getByRole('listitem').filter({ hasText: 'Dieta' })).toContainText('10%');
  await expect(anna.getByText(`Czekamy na głosy: ${CELINA}.`)).toBeVisible();

  await celina.goto(anna.url());
  await celina.getByText('Wszystkie (4)').click();
  await celina.getByRole('button', { name: 'Oddaj głos' }).click();

  // Czat
  await bartek.getByRole('button', { name: 'Rozmowa' }).click();
  await bartek.getByLabel('Wiadomość').fill('Byle nie dieta');
  await bartek.getByRole('button', { name: 'Wyślij' }).click();
  await expect(celina.getByText('Byle nie dieta')).toBeVisible();

  // Gotowość wszystkich uruchamia koło
  await anna.getByRole('button', { name: 'Gotowość' }).click();
  await bartek.getByRole('button', { name: 'Koło', exact: true }).click();
  await bartek.getByRole('button', { name: 'Gotowość' }).click();
  await expect(anna.getByText(`Czekamy na gotowość: ${CELINA}.`)).toBeVisible();
  await anna.waitForTimeout(shots ? 400 : 0); // ballotta wpada do otworu
  await shot(anna, 'pokoj');
  await shot(celina, 'pokoj-przed');
  await expectNoSidewaysScroll(bartek);
  await shot(bartek, 'pokoj-360');
  await celina.getByRole('button', { name: 'Gotowość' }).click();
  await expect(celina.getByText('Koło się kręci…')).toBeVisible();
  await bartek.reload(); // odświeżenie w trakcie obrotu nie gubi wyniku ani go nie zdradza
  await expect(bartek.getByText('Koło się kręci…')).toBeVisible();
  await expect(bartek.getByTestId('result')).toBeHidden();

  const winners = await Promise.all(
    [anna, bartek, celina].map(async (page) => {
      const heading = page.getByRole('dialog').getByRole('heading');
      await expect(heading).toBeVisible({ timeout: 20_000 });
      return heading.textContent();
    }),
  );
  expect(new Set(winners).size).toBe(1);
  await anna.waitForTimeout(400);
  if (shots) await anna.screenshot({ path: `${shots}/wynik.png` });

  // Start i wynik u wszystkich w odstępie poniżej 100 ms, mimo zegarów przestawionych o 5 minut
  const seen = await Promise.all([anna, bartek, celina].map((p) => p.evaluate(() => window.seen)));
  const spread = (times: number[]) => Math.max(...times) - Math.min(...times);
  const starts = spread([seen[0].spin!, seen[2].spin!]);
  const ends = spread(seen.map((s) => s.dialog!));
  test
    .info()
    .annotations.push({ type: 'sync', description: `start ${starts} ms, wynik ${ends} ms` });
  console.log(`Rozrzut: start ${starts} ms, wynik ${ends} ms`);
  expect(starts).toBeLessThan(100);
  expect(ends).toBeLessThan(100);

  // Historia i kopia
  await anna.keyboard.press('Escape');
  await expect(anna.getByRole('dialog')).toBeHidden();
  await fromProfile(anna, 'Historia');
  await shot(anna, 'historia');
  await anna.getByRole('link', { name: title }).click();
  await expect(anna.getByTestId('result')).toHaveText(winners[0]!);
  await expect(anna.getByRole('dialog')).toBeHidden(); // stary wynik bez okna
  await shot(anna, 'pokoj-po');
  await anna.getByRole('link', { name: 'Powtórz jako nową ankietę' }).click();
  await expect(anna.getByLabel('Pytanie')).toHaveValue(title);
  await expect(anna.getByLabel('Nazwa opcji specjalnej 1')).toHaveValue('Dieta');

  // Szablon: wybór na początku nowej ankiety, a potem lista w profilu
  await anna.getByRole('link', { name: 'Pulpit' }).click();
  await anna.getByRole('link', { name: 'Rozpocznij głosowanie' }).click();
  const useIt = anna.getByRole('link', { name: `Użyj szablonu ${title}` });
  await expect(useIt).toBeVisible();
  await shot(anna, 'wybor');
  if (shots) {
    await anna.setViewportSize({ width: 360, height: 740 });
    await shot(anna, 'wybor-360');
    await anna.setViewportSize({ width: 1280, height: 900 });
  }
  await useIt.click();
  await expect(anna.getByLabel('Opcja 4', { exact: true })).toHaveValue('Kebab');
  await expect(anna.getByLabel('Nazwa opcji specjalnej 1')).toHaveValue('Dieta');
  await fromProfile(anna, 'Szablony');
  await shot(anna, 'szablony');
  await anna.getByRole('link', { name: `Użyj szablonu ${title}` }).click();
  await expect(anna.getByLabel('Opcja 4', { exact: true })).toHaveValue('Kebab');
  await fromProfile(anna, 'Szablony');
  await anna.getByRole('button', { name: `Usuń szablon ${title}` }).click();
  await anna.getByRole('button', { name: 'Usuń na stałe' }).click();
  await expect(anna.getByRole('heading', { name: title })).toBeHidden();
});

test('właściciel zamyka głosowanie wcześniej, a ograniczony ruch zatrzymuje koło do wyniku', async ({
  browser,
}) => {
  const anna = await login(browser, ANNA, { reducedMotion: 'reduce' });
  await login(browser, BARTEK);
  await anna.goto('/polls/new');
  await anna.getByLabel('Pytanie').fill('Film?');
  await anna.getByLabel('Opcja 1', { exact: true }).fill('Dramat');
  await anna.getByLabel('Opcja 2', { exact: true }).fill('Komedia');
  await addPerson(anna, BARTEK);
  await anna.getByRole('button', { name: 'Rozpocznij głosowanie' }).click();
  await anna.getByText('Komedia').click();
  await anna.getByRole('button', { name: 'Oddaj głos' }).click();
  await anna.getByRole('button', { name: 'Gotowość' }).click();
  await expect(anna.getByText(`Czekamy na głosy: ${BARTEK}.`)).toBeVisible();

  await anna.getByRole('button', { name: 'Zamknij głosowanie wcześniej' }).click();
  await anna.getByRole('button', { name: 'Zamknij głosowanie', exact: true }).click();
  await expect(anna.getByText('Koło się kręci…')).toBeVisible();
  await anna.waitForTimeout(2000);
  expect(await anna.locator('app-wheel canvas').getAttribute('data-angle')).toBe('0.0000');
  await expect(anna.getByRole('dialog').getByRole('heading')).toHaveText('Komedia', {
    timeout: 20_000,
  });
});

test('właściciel dopisany do głosujących dostaje kartę w otwartym pokoju', async ({ browser }) => {
  await login(browser, BARTEK);
  const anna = await login(browser, ANNA);
  await anna.goto('/polls/new');
  await anna.getByLabel('Pytanie').fill('Dokąd?');
  await anna.getByLabel('Opcja 1', { exact: true }).fill('Murano');
  await anna.getByLabel('Opcja 2', { exact: true }).fill('Burano');
  await anna.getByRole('button', { name: `Usuń z ankiety: ${ANNA}` }).click();
  await expect(anna.getByLabel('Dodaj osobę')).toBeFocused();
  await addPerson(anna, BARTEK);
  await anna.getByRole('button', { name: 'Rozpocznij głosowanie' }).click();
  await expect(anna.getByText(`Czekamy na głosy: ${BARTEK}.`)).toBeVisible();

  const editor = await anna.context().newPage();
  await editor.goto(anna.url() + '/edit');
  await addPerson(editor, ANNA);
  await editor.getByRole('button', { name: 'Zapisz zmiany' }).click();
  await expect(anna.getByRole('button', { name: 'Oddaj głos' })).toBeVisible();
});

test('niedostępny serwer: komunikat i ponowienie zamiast pustej strony', async ({ browser }) => {
  const anna = await login(browser, ANNA);
  await anna.route('**/api/me', (route) => route.fulfill({ status: 502 }));
  await anna.goto('/history');
  await expect(anna.getByText('Nie udało się otworzyć strony.')).toBeVisible();
  await anna.unroute('**/api/me');
  await anna.getByRole('link', { name: 'Spróbuj ponownie' }).click();
  await expect(anna.getByRole('heading', { name: 'Historia' })).toBeVisible();
  await anna.getByRole('link', { name: 'Pulpit' }).click();
  await anna.getByRole('main').getByRole('link').last().focus();
  await anna.keyboard.press('Tab');
  await anna.keyboard.press('Shift+Tab');
  const outline = await anna.evaluate(() => getComputedStyle(document.activeElement!).outlineWidth);
  expect(outline).toBe('3px');
});

test('właściciel wymusza koło bez brakującego głosu i bez gotowości', async ({ browser }) => {
  const anna = await login(browser, ANNA);
  const bartek = await login(browser, BARTEK, { width: 360, height: 740 });
  await login(browser, CELINA);
  await anna.goto('/polls/new');
  await anna.getByLabel('Pytanie').fill('Kto zmywa?');
  await anna.getByLabel('Opcja 1', { exact: true }).fill('Doża');
  await anna.getByLabel('Opcja 2', { exact: true }).fill('Gondolier');
  await anna.getByRole('button', { name: `Usuń z ankiety: ${ANNA}` }).click();
  await addPerson(anna, BARTEK);
  await addPerson(anna, CELINA);
  await anna.getByRole('button', { name: 'Rozpocznij głosowanie' }).click();
  const force = anna.getByRole('button', { name: 'Zakręć kołem teraz' });
  await expect(force).toBeDisabled(); // nikt jeszcze nie zagłosował

  await bartek.goto(anna.url());
  await bartek.getByText('Gondolier').click();
  await bartek.getByRole('button', { name: 'Oddaj głos' }).click();
  await expect(bartek.getByRole('button', { name: 'Gotowość' })).toBeVisible();
  await expect(bartek.getByRole('button', { name: 'Zakręć kołem teraz' })).toBeHidden();

  await force.click();
  await expect(anna.getByText(`Bez głosu zostaną: ${CELINA}.`)).toBeVisible();
  if (shots) await anna.screenshot({ path: `${shots}/wymuszenie.png`, fullPage: true });
  await anna.getByRole('button', { name: 'Zakręć teraz' }).click();
  for (const page of [anna, bartek])
    await expect(page.getByRole('dialog').getByRole('heading')).toHaveText('Gondolier', {
      timeout: 20_000,
    });
  await expect(anna.getByRole('dialog').getByText('50% (1 z 2 uprawnionych)')).toBeVisible();
  await anna.keyboard.press('Escape');
  await expect(anna.getByRole('listitem').filter({ hasText: CELINA })).toContainText('Bez głosu');
  if (shots) await anna.screenshot({ path: `${shots}/pokoj-frekwencja.png`, fullPage: true });
});

test('menu profilu: klawiatura, kliknięcie obok i wylogowanie', async ({ browser }) => {
  const anna = await login(browser, ANNA, { width: 360, height: 740 });
  const profile = anna.getByRole('button', { name: `Profil: ${ANNA}` });
  const history = anna.getByRole('link', { name: 'Historia', exact: true });
  await expect(history).toBeHidden();
  const logo = await anna.getByRole('link', { name: 'VeniceVote' }).boundingBox();
  expect((await profile.boundingBox())!.y).toBeLessThan(logo!.y + logo!.height); // jeden wiersz
  await profile.focus();
  await anna.keyboard.press('Enter');
  await expect(history).toBeVisible();
  await expectNoSidewaysScroll(anna);
  if (shots) await anna.screenshot({ path: `${shots}/profil-360.png` });
  await anna.keyboard.press('Tab');
  await expect(history).toBeFocused();
  await anna.keyboard.press('Escape');
  await expect(history).toBeHidden();
  await expect(profile).toBeFocused();

  await profile.click();
  // Menu zasłania na telefonie prawą część nagłówka, więc klikamy jego początek.
  await anna.getByRole('heading', { level: 1 }).click({ position: { x: 5, y: 5 } });
  await expect(history).toBeHidden();

  await fromProfile(anna, 'Historia');
  await expect(anna.getByRole('heading', { name: 'Historia' })).toBeVisible();
  await expect(history).toBeHidden();

  await profile.click();
  await anna.getByRole('button', { name: 'Wyloguj' }).click();
  await expect(anna.getByRole('link', { name: 'Zaloguj się przez SekankoAuth' })).toBeVisible();
});
