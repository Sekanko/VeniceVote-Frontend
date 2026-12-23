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
    // „ERROR” na początku wypisuje Angular, gdy coś wywróci się w trakcie rysowania strony.
    if (/Content Security Policy|^ERROR (?!ApiError)/.test(message.text()))
      throw new Error(message.text());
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

/** Teksty o kontraście poniżej WCAG AA. Tło liczymy z przodków; tekst na obrazie pomijamy. */
export function faint(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const context = document
      .createElement('canvas')
      .getContext('2d', { willReadFrequently: true })!;
    const rgba = (color: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = (top: number[], below: number[]) =>
      [0, 1, 2].map((i) => top[i] * top[3] + below[i] * (1 - top[3]));
    const light = (color: number[]) => {
      const [r, g, b] = color.map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const found: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const element = walker.currentNode.parentElement!;
      const text = walker.currentNode.textContent!.trim();
      if (!text || !element.checkVisibility({ visibilityProperty: true })) continue;
      if (element.closest('app-hero, [aria-hidden=true], :disabled, .sr-only, script')) continue;
      const layers: number[][] = [];
      for (let e: Element | null = element; e; e = e.parentElement)
        layers.unshift(rgba(getComputedStyle(e).backgroundColor));
      const ground = layers.reduce((below, top) => over(top, below), [255, 255, 255]);
      const style = getComputedStyle(element);
      const a = light(over(rgba(style.color), ground));
      const b = light(ground);
      const contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      const large = parseFloat(style.fontSize) >= 24;
      if (contrast < (large ? 3 : 4.5)) found.push(`${text.slice(0, 40)}: ${contrast.toFixed(2)}`);
    }
    return found;
  });
}

/** Obie kolumny kreatora zaczynają się i kończą na tej samej wysokości. */
export async function expectEvenColumns(page: Page): Promise<void> {
  const columns = await page.locator('app-poll-form > form > .flex').evaluateAll((all) =>
    all.map((column) => {
      const sheets = [...column.querySelectorAll('.sheet:not(dialog)')];
      const boxes = sheets.map((sheet) => sheet.getBoundingClientRect());
      return { top: boxes[0].top, bottom: boxes.at(-1)!.bottom };
    }),
  );
  expect(columns).toHaveLength(2);
  expect(columns[0].top).toBeCloseTo(columns[1].top, 0);
  expect(columns[0].bottom).toBeCloseTo(columns[1].bottom, 0);
}
