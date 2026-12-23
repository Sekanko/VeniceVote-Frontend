import { Browser, expect, Page } from '@playwright/test';

export const ANNA = 'Anna Contarini';
export const BARTEK = 'Bartek Dandolo';
export const CELINA = 'Celina Łoredan';

declare global {
  interface Window {
    seen: { spin?: number; dialog?: number };
  }
}

interface Options {
  width?: number;
  height?: number;
  /** O ile zegar urządzenia się spieszy. */
  clockSkew?: number;
  reducedMotion?: 'reduce';
}

/** Nowa przeglądarka z zalogowaną osobą. Zapisuje prawdziwy czas ruszenia koła i pokazania wyniku. */
export async function login(browser: Browser, name: string, options: Options = {}): Promise<Page> {
  const { width = 1280, height = 900, clockSkew = 0, reducedMotion } = options;
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion });
  await context.addInitScript((skew) => {
    const now = Date.now.bind(Date);
    Date.now = () => now() + skew;
    window.seen = {};
    const watch = () => {
      const angle = Number(document.querySelector('canvas')?.dataset['angle'] ?? 0);
      if (angle > 0) window.seen.spin ??= now();
      if (document.querySelector('app-result-dialog dialog[open]')) window.seen.dialog ??= now();
      requestAnimationFrame(watch);
    };
    watch();
  }, clockSkew);
  const page = await context.newPage();
  page.on('console', (message) => {
    if (message.text().includes('Content Security Policy')) throw new Error(message.text());
  });
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.goto('/');
  await page.getByRole('link', { name: 'Zaloguj się przez SekankoAuth' }).click();
  await page.getByRole('link', { name }).click();
  await expect(page.getByRole('heading', { name: 'Zaproszenia' })).toBeVisible();
  return page;
}

/** Otwiera stronę z menu pod awatarem. */
export async function fromProfile(page: Page, link: string): Promise<void> {
  await page.getByRole('button', { name: 'Profil:' }).click();
  await page.getByRole('navigation', { name: 'Profil' }).getByRole('link', { name: link }).click();
}

export async function addPerson(page: Page, name: string): Promise<void> {
  await page.getByLabel('Dodaj osobę').fill(name);
  await page.getByRole('button', { name: `${name} Dodaj` }).click();
}

export async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}
