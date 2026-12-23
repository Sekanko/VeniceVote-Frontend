import { expect, test } from '@playwright/test';
import { ANNA, expectEvenColumns, expectNoSidewaysScroll, faint, login } from './helpers';

const shots = process.env['SHOTS'];

test('kreator: przyciski są obok nagłówka i zostają na ekranie', async ({ browser }) => {
  const anna = await login(browser, ANNA);
  for (const { path, heading, buttons } of [
    {
      path: '/polls/new',
      heading: 'Nowa ankieta',
      buttons: ['Zapisz jako szablon', 'Rozpocznij głosowanie'],
    },
    { path: '/templates/new', heading: 'Nowy szablon', buttons: ['Zapisz szablon'] },
  ]) {
    await anna.setViewportSize({ width: 1280, height: 700 });
    await anna.goto(path);
    const title = (await anna.getByRole('heading', { name: heading }).boundingBox())!;
    const middle = title.y + title.height / 2;
    for (const name of buttons) {
      const box = (await anna.getByRole('button', { name }).boundingBox())!;
      expect(Math.abs(box.y + box.height / 2 - middle), name).toBeLessThan(6);
    }
    for (const [mode, width] of [
      ['day', 1280],
      ['night', 1280],
      ['night', 360],
    ] as const) {
      await anna.setViewportSize({ width, height: 700 });
      await anna.evaluate((theme) => (document.documentElement.dataset['theme'] = theme), mode);
      await anna.evaluate(() => scrollTo(0, 0));
      await anna.waitForTimeout(1400);
      const shot = `${shots}/${path.split('/')[1]}-${mode}-${width}`;
      if (shots) await anna.screenshot({ path: `${shot}.png` });
      // Błąd widać obok przycisku także na dole formularza.
      await anna.evaluate(() => scrollTo(0, document.body.scrollHeight));
      await anna.getByRole('button', { name: buttons.at(-1), exact: true }).click();
      await expect(anna.getByRole('alert')).toBeInViewport({ ratio: 1 });
      for (const name of buttons)
        await expect(anna.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
      expect(await faint(anna)).toEqual([]);
      await expectNoSidewaysScroll(anna);
      if (shots) await anna.screenshot({ path: `${shot}-dol.png` });
    }
  }
});

test('kreator: kolumny kończą się równo, a tytuł bierze się z nazwy szablonu', async ({
  browser,
}) => {
  const anna = await login(browser, ANNA);
  const name = `Piątkowy obiad ${Date.now()}`;
  await anna.goto('/templates/new');
  await anna.getByLabel('Nazwa szablonu').fill(name);
  for (const [i, option] of ['Pizza', 'Sushi'].entries())
    await anna.getByLabel(`Opcja ${i + 1}`, { exact: true }).fill(option);
  await anna.getByRole('button', { name: 'Zapisz szablon' }).click();
  await anna.getByRole('link', { name: `Użyj szablonu ${name}` }).click();
  await expect(anna.getByLabel('Pytanie')).toHaveValue(name);

  await expect(anna.getByRole('heading', { name: 'Wynik na Discordzie' })).toBeVisible();
  await expectEvenColumns(anna); // dłuższa prawa
  if (shots) await anna.screenshot({ path: `${shots}/rowne-start.png`, fullPage: true });
  for (let i = 0; i < 4; i++)
    await anna.getByRole('button', { name: 'Dodaj opcję', exact: true }).click();
  await anna.getByText('Opcje dodatkowe').click();
  await anna.getByRole('button', { name: 'Dodaj opcję specjalną' }).click();
  await expectEvenColumns(anna); // dłuższa lewa
  await anna.evaluate(() => scrollTo(0, 0));
  if (shots) await anna.screenshot({ path: `${shots}/rowne.png`, fullPage: true });

  await anna.goto('/templates');
  await anna.getByRole('button', { name: `Usuń szablon ${name}` }).click();
  await anna.getByRole('button', { name: 'Usuń na stałe' }).click();
});
