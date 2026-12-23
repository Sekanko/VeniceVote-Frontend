import { expect, Page, test } from '@playwright/test';
import { addPerson, ANNA, BARTEK, faint, login } from './helpers';

test.describe.configure({ mode: 'parallel' });

const pages = [
  { path: '/', api: '**/api/polls?*', ready: 'Zaproszenia' },
  { path: '/polls/start', api: '**/api/templates', ready: 'Zacznij od zera' },
  { path: '/templates', api: '**/api/templates', ready: 'Szablony' },
  { path: '/discord', api: '**/api/discord', ready: 'Discord' },
  { path: '/polls/new', api: '**/api/discord', ready: 'Wynik na Discordzie' },
  { path: '/polls/brak', api: '**/api/polls/brak', ready: 'Nie ma takiej ankiety' },
];

async function expectFailure(page: Page) {
  await expect(page.getByRole('button', { name: 'Spróbuj ponownie' })).toBeVisible();
  await expect(page.getByText('Wczytuję…')).toHaveCount(0);
}

test('brak połączenia: każda strona mówi o tym i daje się ponowić', async ({ browser }) => {
  const anna = await login(browser, ANNA);
  for (const { path, api, ready } of pages) {
    await test.step(path, async () => {
      await anna.route(api, (route) => route.abort());
      await anna.goto(path);
      await expectFailure(anna);
      await expect(anna.getByText('Brak połączenia z serwerem.')).toBeVisible();
      expect(await faint(anna)).toEqual([]);
      await anna.unroute(api);
      await anna.getByRole('button', { name: 'Spróbuj ponownie' }).click();
      await expect(anna.getByRole('button', { name: 'Spróbuj ponownie' })).toHaveCount(0);
      await expect(anna.getByRole('heading', { name: ready }).first()).toBeVisible();
      await expect(anna.getByText('Wczytuję…')).toHaveCount(0);
    });
  }
});

test('serwer milczy: po 10 sekundach komunikat zamiast wczytywania', async ({ browser }) => {
  const anna = await login(browser, ANNA);
  await anna.route('**/api/discord', () => {}); // żądanie zawisa
  await anna.goto('/discord');
  await expect(anna.getByText('Wczytuję…')).toBeVisible();
  await expect(anna.getByText('Serwer nie odpowiada.')).toBeVisible({ timeout: 13_000 });
  await expectFailure(anna);
});

test('zawieszone wejście do pokoju: komunikat, a potem samo się łączy', async ({ browser }) => {
  const anna = await login(browser, ANNA);
  await login(browser, BARTEK);
  await anna.goto('/polls/new');
  await anna.getByLabel('Pytanie').fill('Czy woda opadnie?');
  await anna.getByLabel('Opcja 1', { exact: true }).fill('Tak');
  await anna.getByLabel('Opcja 2', { exact: true }).fill('Nie');
  await addPerson(anna, BARTEK);
  await anna.getByRole('button', { name: 'Rozpocznij głosowanie' }).click();
  // Pierwsze połączenie nigdy się nie otwiera.
  await anna.addInitScript(() => {
    const Real = window.WebSocket;
    let first = true;
    window.WebSocket = new Proxy(Real, {
      construct(target, args) {
        if (!String(args[0]).includes('/room') || !first) return Reflect.construct(target, args);
        first = false;
        const stuck = { readyState: 0, close: () => stuck.onclose({ code: 1006 }) } as never as {
          onclose: (event: { code: number }) => void;
        };
        return stuck;
      },
    });
  });
  await anna.getByText('Tak').click();
  await anna.getByRole('button', { name: 'Oddaj głos' }).click();
  await expect(anna.getByRole('heading', { name: 'Rada' })).toBeVisible();
  await anna.reload();
  await expect(anna.getByRole('button', { name: 'Gotowość' })).toBeDisabled();
  await expect(anna.getByText('Połączenie przerwane.')).toBeVisible({ timeout: 13_000 });
  await expect(anna.getByRole('button', { name: 'Gotowość' })).toBeEnabled({ timeout: 10_000 });
  await expect(anna.getByText('Połączenie przerwane.')).toBeHidden();
});
