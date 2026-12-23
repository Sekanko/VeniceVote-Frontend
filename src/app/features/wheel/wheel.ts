import {
  afterRenderEffect,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import type { Slice, Spin } from '../../api/models';
import { angleAt, endOf, formatShare } from './geometry';

/** Pigmenty weneckich malarzy: tło wycinka i czytelny na nim kolor napisu. */
const PAINTS: [string, string][] = [
  ['#8b1e2d', '#fbf6ea'],
  ['#e3c25a', '#1e1a17'],
  ['#1f4e4a', '#fbf6ea'],
  ['#d98f6c', '#1e1a17'],
  ['#2b3f73', '#fbf6ea'],
  ['#b9c08a', '#1e1a17'],
  ['#6b3a5b', '#fbf6ea'],
  ['#8fb5bd', '#1e1a17'],
];
const TURN = 2 * Math.PI;

export function paintOf(index: number, count: number): [string, string] {
  // Ostatni wycinek sąsiaduje z pierwszym, więc nie może mieć jego koloru.
  const clash = index === count - 1 && index > 0 && index % PAINTS.length === 0;
  return PAINTS[clash ? 3 : index % PAINTS.length];
}

@Component({
  selector: 'app-wheel',
  host: { class: 'block' },
  template: `
    <div class="relative mx-auto aspect-square w-full max-w-lg">
      <canvas #canvas class="size-full" role="img" [attr.aria-label]="description()"></canvas>
      <!-- Wskaźnik: ostrze żeliwnego dziobu gondoli -->
      <svg
        viewBox="0 0 40 56"
        class="absolute top-0 left-1/2 w-[8%] -translate-x-1/2 drop-shadow-lg"
        aria-hidden="true"
      >
        <path
          d="M20 55 9 24C5 12 11 2 20 2s15 10 11 22z"
          fill="#fbf6ea"
          stroke="#5a1220"
          stroke-width="2.5"
        />
        <circle cx="20" cy="16" r="5.500" fill="#c9a227" stroke="#5a1220" stroke-width="1.500" />
      </svg>
    </div>
  `,
})
export class Wheel {
  readonly slices = input.required<Slice[]>();
  readonly spin = input<Spin>();
  /** Bieżący czas serwera w ms. */
  readonly now = input.required<() => number>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly size = signal(0);
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private face?: HTMLCanvasElement;
  private frame = 0;

  protected readonly description = computed(() => {
    const slices = this.slices();
    if (!slices.length) return 'Koło jest puste.';
    return 'Koło: ' + slices.map((s) => `${s.label} ${formatShare(s.weight)}`).join(', ');
  });

  constructor() {
    const destroyed = inject(DestroyRef);
    const observer = new ResizeObserver(([entry]) => this.size.set(entry.contentRect.width));
    destroyed.onDestroy(() => {
      observer.disconnect();
      cancelAnimationFrame(this.frame);
    });
    afterRenderEffect(() => {
      observer.observe(this.canvas().nativeElement);
    });
    afterRenderEffect(() => {
      const pixels = Math.round(this.size() * Math.min(devicePixelRatio, 2));
      const slices = this.slices();
      const spin = this.spin();
      const now = this.now();
      cancelAnimationFrame(this.frame);
      if (!pixels) return;
      const canvas = this.canvas().nativeElement;
      canvas.width = canvas.height = pixels;
      this.face = paintFace(slices, pixels);
      const tick = () => {
        const time = now();
        const running = !!spin && time < endOf(spin);
        const still = this.reducedMotion && running;
        this.draw(canvas, spin && !still ? angleAt(spin, time) : 0);
        if (running) this.frame = requestAnimationFrame(tick);
      };
      tick();
      // Font mógł się jeszcze wczytywać; po nim malujemy tarczę od nowa.
      void document.fonts.load('600 20px "EB Garamond"', 'ż').then(() => {
        this.face = paintFace(slices, pixels);
        if (!spin || now() >= endOf(spin)) tick();
      });
    });
  }

  private draw(canvas: HTMLCanvasElement, angle: number): void {
    const context = canvas.getContext('2d');
    if (!context || !this.face) return;
    const half = canvas.width / 2;
    context.resetTransform();
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.translate(half, half);
    context.rotate(angle);
    context.drawImage(this.face, -half, -half);
    canvas.dataset['angle'] = angle.toFixed(4); // do testów synchronizacji
  }
}

/** Maluje tarczę raz; w animacji tylko obracamy gotowy obraz. */
function paintFace(slices: Slice[], size: number): HTMLCanvasElement {
  const face = document.createElement('canvas');
  face.width = face.height = size;
  const c = face.getContext('2d');
  if (!c) return face;
  const half = size / 2;
  const rim = size * 0.035;
  const radius = half - rim;
  c.translate(half, half);

  c.fillStyle = '#5a1220';
  circle(c, half - 1);
  c.fillStyle = '#10302e';
  circle(c, radius);

  let start = -Math.PI / 2;
  slices.forEach((slice, i) => {
    const end = start + slice.weight * TURN;
    const [paint, ink] = paintOf(i, slices.length);
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, radius, start, end);
    c.closePath();
    c.fillStyle = paint;
    c.fill();
    if (slices.length > 1) {
      c.strokeStyle = '#e3c25a';
      c.lineWidth = Math.max(1, size * 0.004);
      c.stroke();
    }
    label(c, slice, (start + end) / 2, end - start, radius, ink);
    start = end;
  });

  // Złote kulki na obręczy i piasta
  c.fillStyle = '#c9a227';
  for (let i = 0; i < 24; i++) {
    c.save();
    c.rotate((i / 24) * TURN);
    c.translate(0, -half + rim / 2);
    circle(c, rim * 0.24);
    c.restore();
  }
  circle(c, size * 0.06);
  c.fillStyle = '#5a1220';
  circle(c, size * 0.045);
  return face;
}

function circle(c: CanvasRenderingContext2D, radius: number): void {
  c.beginPath();
  c.arc(0, 0, radius, 0, TURN);
  c.fill();
}

function label(
  c: CanvasRenderingContext2D,
  slice: Slice,
  middle: number,
  width: number,
  radius: number,
  ink: string,
): void {
  // Napis musi zmieścić się w wycinku; w bardzo wąskim go nie ma, ale jest na liście obok.
  const height = Math.min(radius * 0.11, 2 * Math.tan(Math.min(width, 2.5) / 2) * radius * 0.5);
  if (height < radius * 0.035) return;
  const room = radius * 0.62; // między piastą a wskaźnikiem
  c.save();
  c.rotate(middle);
  c.fillStyle = ink;
  c.font = `600 ${height}px "EB Garamond", serif`;
  c.textAlign = 'right';
  c.textBaseline = 'middle';
  let text = (slice.kind === 'special' ? '✦ ' : '') + slice.label;
  if (c.measureText(text).width > room) {
    const letters = [...text];
    while (letters.length && c.measureText(letters.join('') + '…').width > room) letters.pop();
    text = letters.join('').trimEnd() + '…';
  }
  // W lewej połowie odwracamy napis, żeby nie stał do góry nogami.
  if (Math.cos(middle) < -0.001) {
    c.rotate(Math.PI);
    c.textAlign = 'left';
    c.fillText(text, -radius * 0.78, 0);
  } else {
    c.fillText(text, radius * 0.78, 0);
  }
  c.restore();
}
