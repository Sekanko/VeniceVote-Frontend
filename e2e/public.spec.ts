import { expect, Page, test } from '@playwright/test';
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

async function fill(page: Page, title: string): Promise<void> {
  await page.getByRole('link', { name: 'Rozpocznij głosowanie' }).click();
  await page.getByRole('link', { name: 'Pusta ankieta' }).click();
  await page.getByLabel('Pytanie').fill(title);
  await page.getByLabel('Opcja 1', { exact: true }).fill('Murano');
  await page.getByLabel('Opcja 2', { exact: true }).fill('Burano');
}

test('publiczne głosowanie: dołączanie z pulpitu i z linku, blokada zapisów', async ({
  browser,
}) => {
  const anna = await login(browser, ANNA);
  const bartek = await login(browser, BARTEK);
  const celina = await login(browser, CELINA, { width: 360, height: 740 });
  const title = `Dokąd płyniemy? ${Date.now()}`;
  await fill(anna, title);
  await anna.getByText('Publiczne', { exact: true }).click();
  await expect(anna.getByText('Każdy zalogowany może dołączyć')).toBeVisible();
  if (shots) await anna.screenshot({ path: `${shots}/kreator-publiczne.png`, fullPage: true });
  await anna.getByRole('button', { name: `Usuń z ankiety: ${ANNA}` }).click();
  await anna.getByRole('button', { name: 'Rozpocznij głosowanie' }).click();
  await expect(anna.getByText('Czekamy, aż ktoś dołączy.')).toBeVisible();

  await bartek.reload();
  await bartek.getByRole('button', { name: `Dołącz: ${title}` }).click();
  await bartek.getByText('Murano').click();
  await bartek.getByRole('button', { name: 'Oddaj głos' }).click();
  await expect(anna.getByText('Frekwencja: 100% (1 z 1 uprawnionych)')).toBeVisible();

  // Blokada działa od razu, także dla kogoś, kto ma już otwarty link.
  await celina.goto(anna.url());
  const join = celina.getByRole('button', { name: 'Dołącz do głosowania' });
  await expect(join).toBeVisible();
  await anna.getByRole('button', { name: 'Zablokuj dołączanie' }).click();
  await expect(anna.getByText('Zapisy zablokowane.')).toBeVisible();
  if (shots) await anna.screenshot({ path: `${shots}/pokoj-publiczny.png`, fullPage: true });
  await join.click();
  await expect(celina.getByRole('heading', { name: 'Zapisy są zamknięte' })).toBeVisible();

  await anna.getByRole('button', { name: 'Odblokuj dołączanie' }).click();
  await expect(anna.getByRole('button', { name: 'Zablokuj dołączanie' })).toBeVisible();
  await celina.reload();
  await join.click();
  await expect(celina.getByRole('button', { name: 'Oddaj głos' })).toBeVisible();
  await expect(anna.getByText(`Czekamy na głosy: ${CELINA}.`)).toBeVisible();
});

test('odrzucenie zaproszenia znika z pulpitu, a właściciel o nim wie', async ({ browser }) => {
  const bartek = await login(browser, BARTEK, { width: 360, height: 740 });
  const celina = await login(browser, CELINA);
  const anna = await login(browser, ANNA);
  const title = `Bal maskowy? ${Date.now()}`;
  await fill(anna, title);
  await addPerson(anna, BARTEK);
  await addPerson(anna, CELINA);
  await anna.getByRole('button', { name: 'Rozpocznij głosowanie' }).click();
  await anna.getByText('Murano').click();
  await anna.getByRole('button', { name: 'Oddaj głos' }).click();

  await bartek.reload();
  const decline = bartek.getByRole('button', { name: `Odrzuć zaproszenie: ${title}` });
  await decline.click();
  await bartek.getByRole('button', { name: 'Wróć' }).click();
  await expect(decline).toBeFocused();
  await decline.click();
  await expectNoSidewaysScroll(bartek);
  if (shots) await bartek.screenshot({ path: `${shots}/odrzucanie-360.png`, fullPage: true });
  await bartek.getByRole('button', { name: 'Tak, odrzuć' }).click();
  await expect(bartek.getByText(`Odrzucono zaproszenie: ${title}.`)).toBeVisible();
  await expect(decline).toBeHidden();
  await expect(anna.getByText(`Zaproszenie odrzucili: ${BARTEK}`)).toBeVisible();
  await expect(anna.getByText(`Czekamy na głosy: ${CELINA}.`)).toBeVisible();

  // Odrzucić można też z karty do głosowania.
  await celina.goto(anna.url());
  await celina.getByRole('button', { name: `Odrzuć zaproszenie: ${title}` }).click();
  await celina.getByRole('button', { name: 'Tak, odrzuć' }).click();
  await expect(celina.getByRole('heading', { name: 'Zaproszenia' })).toBeVisible();
  await expect(anna.getByText('Czekamy na gotowość')).toBeVisible();

  // Odrzucone zaproszenia obniżają frekwencję: w pokoju, w oknie z wynikiem i w historii.
  const turnout = 'Frekwencja: 33,3% (1 z 3 uprawnionych)';
  await expect(anna.getByText(turnout)).toBeVisible();
  await anna.getByRole('button', { name: 'Gotowość' }).click();
  await expect(anna.getByRole('dialog').getByText(turnout)).toBeVisible({ timeout: 20_000 });
  if (shots) {
    await anna.waitForTimeout(2500);
    await anna.screenshot({ path: `${shots}/wynik-frekwencja.png` });
  }
  await anna.keyboard.press('Escape');
  await fromProfile(anna, 'Historia');
  const card = anna.getByRole('link', { name: title });
  await expect(card).toContainText(turnout);
  if (shots) await anna.screenshot({ path: `${shots}/historia-frekwencja.png` });
});

test('strona startowa: baner, zaproszenia i publiczne głosowania', async ({ browser }) => {
  const anna = await login(browser, ANNA);
  const bartek = await login(browser, BARTEK);
  const phone = await login(browser, BARTEK, { width: 360, height: 740 });
  for (const [title, open] of [
    ['Co gramy w sobotę?', false],
    ['Gdzie jedziemy na majówkę?', false],
    ['Najlepszy film roku', true],
  ] as const) {
    await anna.goto('/');
    await fill(anna, title);
    if (open) await anna.getByText('Publiczne', { exact: true }).click();
    else await addPerson(anna, BARTEK);
    await anna.getByRole('button', { name: 'Rozpocznij głosowanie' }).click();
    await expect(anna.getByRole('button', { name: 'Oddaj głos' })).toBeVisible();
  }
  for (const page of [bartek, phone]) {
    await page.reload();
    await expect(
      page.getByRole('button', { name: 'Dołącz: Najlepszy film roku' }).first(),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Zagłosuj: Co gramy' }).first()).toBeVisible();
    const images = page.locator('app-hero img'); // dzień i noc
    await expect
      .poll(() =>
        images.evaluateAll((all: HTMLImageElement[]) => all.map((i) => i.naturalWidth > 0)),
      )
      .toEqual([true, true]);
    await expectNoSidewaysScroll(page);
  }
  if (shots) {
    await bartek.screenshot({ path: `${shots}/start.png`, fullPage: true });
    await phone.screenshot({ path: `${shots}/start-360.png`, fullPage: true });
    await anna.goto('/');
    await expect(anna.getByRole('heading', { name: 'Twoje głosowania w toku' })).toBeVisible();
    await anna.screenshot({ path: `${shots}/start-wlasciciel.png`, fullPage: true });
    const guest = await (await browser.newContext()).newPage();
    await guest.goto('/');
    await guest.waitForLoadState('networkidle');
    await guest.screenshot({ path: `${shots}/logowanie.png` });
  }
  await phone.getByRole('button', { name: 'Publiczne głosowania' }).click();
  await expect(phone.getByRole('heading', { name: 'Publiczne głosowania' })).toBeInViewport();
});
