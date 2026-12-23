import { expect, test } from '@playwright/test';
import { ANNA, addPerson, BARTEK, expectNoSidewaysScroll, fromProfile, login } from './helpers';

const shots = process.env['SHOTS'];

test('zgłoszona wiadomość znika u wszystkich, a autor dostaje uzasadnienie', async ({
  browser,
}) => {
  const bartek = await login(browser, BARTEK);
  const anna = await login(browser, ANNA);
  const marco = await login(browser, 'Marco Foscari', { width: 390, height: 800 });
  const question = `Zgłoszenia ${Date.now()}`;

  await anna.goto('/polls/new');
  await anna.getByLabel('Pytanie').fill(question);
  await anna.getByLabel('Opcja 1', { exact: true }).fill('Tak');
  await anna.getByLabel('Opcja 2', { exact: true }).fill('Nie');
  await addPerson(anna, BARTEK);
  await anna.getByRole('button', { name: 'Rozpocznij głosowanie' }).click();
  await expect(anna).toHaveURL(/\/polls\/[0-9a-f-]{36}$/);
  await bartek.goto(anna.url());
  for (const page of [anna, bartek]) {
    await page.getByText('Tak', { exact: true }).click();
    await page.getByRole('button', { name: 'Oddaj głos' }).click();
  }
  const insult = 'Obelga, której nie chcemy';
  await bartek.getByLabel('Wiadomość').fill(insult);
  await bartek.getByRole('button', { name: 'Wyślij' }).click();
  await expect(anna.getByText(insult)).toBeVisible();
  // Własnej wiadomości się nie zgłasza.
  await expect(bartek.getByRole('link', { name: /Zgłoś wiadomość/ })).toHaveCount(0);
  if (shots) await anna.screenshot({ path: `${shots}/zgloszenia-pokoj.png` });

  // Formularz otwiera się w nowej karcie, a pokój zostaje.
  const opened = anna.waitForEvent('popup');
  await anna.getByRole('link', { name: `Zgłoś wiadomość: ${BARTEK}` }).click();
  const form = await opened;
  await expect(form.getByText('Zgłaszasz wiadomość na czacie.')).toBeVisible();
  await form.getByRole('button', { name: 'Wyślij zgłoszenie' }).click();
  await expect(form.getByRole('alert')).toHaveText('Wybierz, czego dotyczy zgłoszenie.');
  await form.getByLabel('Czego dotyczy').selectOption({ label: 'Rasizm, nienawiść lub obrażanie' });
  await form.getByLabel('Dlaczego').fill('Obraża ludzi ze względu na pochodzenie.');
  await form.getByLabel('E-mail').fill('anna@example.com');
  await form.getByLabel(/Oświadczam/).check();
  if (shots) await form.screenshot({ path: `${shots}/zgloszenia-formularz.png`, fullPage: true });
  await form.getByRole('button', { name: 'Wyślij zgłoszenie' }).click();
  await expect(form.getByRole('heading', { name: /Zgłoszenie nr \d+ przyjęte/ })).toBeFocused();

  // Tylko administrator ma w profilu listę zgłoszeń.
  await anna.getByRole('button', { name: 'Profil:' }).click();
  await expect(anna.getByRole('link', { name: 'Zgłoszenia treści' })).toHaveCount(0);
  await fromProfile(marco, 'Zgłoszenia treści');
  const card = marco.locator('app-report-card').filter({ hasText: insult });
  await expect(card).toContainText(BARTEK);
  await expect(card.getByRole('button', { name: 'Usuń treść' })).toBeDisabled();
  await card.getByLabel('Uzasadnienie').fill('Mowa nienawiści, § 3 regulaminu.');
  await expectNoSidewaysScroll(marco);
  if (shots) await marco.screenshot({ path: `${shots}/zgloszenia-panel.png`, fullPage: true });
  await card.getByRole('button', { name: 'Usuń treść' }).click();
  await card.getByRole('button', { name: 'Tak, usuń' }).click();
  await expect(card).toContainText('Treść usunięta');

  await expect(anna.getByText(insult)).toHaveCount(0);
  await expect(bartek.getByText(insult)).toHaveCount(0);

  await bartek.goto('/');
  const notice = bartek.getByRole('region', { name: 'Usunęliśmy Twoją wiadomość' });
  await expect(notice).toContainText('Mowa nienawiści, § 3 regulaminu.');
  await expect(notice).toContainText('Prezesa UKE');
  if (shots) await bartek.screenshot({ path: `${shots}/zgloszenia-autor.png`, fullPage: true });
  await notice.getByRole('button', { name: 'Zamknij' }).click();
  await expect(notice).toHaveCount(0);
});

test('regulamin, prywatność i zgłoszenie działają bez logowania', async ({ browser }) => {
  const page = await (
    await browser.newContext({ viewport: { width: 360, height: 740 } })
  ).newPage();
  await page.goto('/');
  await expect(page.getByText('Logując się, akceptujesz')).toBeVisible();
  if (shots) await page.screenshot({ path: `${shots}/prawo-logowanie.png` });
  for (const [link, heading] of [
    ['Regulamin', 'Regulamin VeniceVote'],
    ['Prywatność', 'Polityka prywatności VeniceVote'],
    ['Zgłoś treść', 'Zgłoś treść'],
  ]) {
    await page.locator('footer').getByRole('link', { name: link }).click();
    await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeInViewport();
    await expectNoSidewaysScroll(page);
    if (shots) await page.screenshot({ path: `${shots}/prawo-${link[0]}.png`, fullPage: true });
  }
  await page.getByLabel('Gdzie jest ta treść?').fill('Publiczna ankieta „Test”');
  await page.getByLabel('Czego dotyczy').selectOption('spam');
  await page.getByLabel('Dlaczego').fill('Reklama w pytaniu.');
  await page.getByLabel(/Oświadczam/).check();
  await page.getByRole('button', { name: 'Wyślij zgłoszenie' }).click();
  await expect(page.getByText('Nie podano adresu e-mail')).toBeVisible();
});
