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
import { Motion } from '../../core/motion';
import { formatShare } from '../../shared/poll';
import { angleAt, ARCHES, endOf } from './geometry';

/** Barwy strony, a dalej marmury i pigmenty w tej samej tonacji: tło wycinka i kolor napisu. */
const PAINTS: [string, string][] = [
  ['#8b1e2d', '#fbf6ea'],
  ['#d8b24c', '#1e1a17'],
  ['#1f4e4a', '#fbf6ea'],
  ['#ead9b0', '#1e1a17'],
  ['#6a5846', '#fbf6ea'],
  ['#c98f72', '#1e1a17'],
  ['#3a4a63', '#fbf6ea'],
  ['#a9b08c', '#1e1a17'],
];
const TURN = 2 * Math.PI;

export function paintOf(index: number, count: number): [string, string] {
  // Ostatni wycinek sąsiaduje z pierwszym, więc nie może mieć jego koloru.
  const clash = index === count - 1 && index > 0 && index % PAINTS.length === 0;
  return PAINTS[clash ? 3 : index % PAINTS.length];
}

@Component({
  selector: 'app-wheel',
  host: { class: 'grid place-items-center [container-type:size]' },
  template: `
    <!-- Największe koło, jakie mieści się w miejscu od rodzica -->
    <div class="relative aspect-square w-[min(100cqw,100cqh)]">
      <canvas
        #canvas
        class="size-full rounded-full shadow-[0_6px_18px_rgb(90_18_32/0.35)]"
        role="img"
        [attr.aria-label]="description()"
      ></canvas>
      <!-- Piasta i wskaźnik stoją, obraca się tylko tarcza. -->
      <img
        src="logo.svg"
        alt=""
        class="absolute top-1/2 left-1/2 w-[17%] -translate-1/2 rounded-full shadow-md"
      />
      <!-- Wskaźnik: odwrócony ośli łuk z trójliściem, jak w arkadzie nagłówka -->
      <svg
        viewBox="0 0 40 70"
        class="absolute -top-[2.5%] left-1/2 w-[11%] -translate-x-1/2 drop-shadow-md"
        aria-hidden="true"
      >
        <g fill="#e3c25a" stroke="#5a1220" stroke-width="2" stroke-linejoin="round">
          <circle cx="13" cy="12" r="5" />
          <circle cx="27" cy="12" r="5" />
          <circle cx="20" cy="7" r="5" />
          <path
            d="M20 68c-2-11-6-15-10-20-3-4-5-8-5-14 0-10 6-18 15-18s15 8 15 18c0 6-2 10-5 14-4 5-8 9-10 20z"
          />
        </g>
        <path
          d="M20 55c-2-6-10-11-10-21 0-7 4-12 10-12s10 5 10 12c0 10-8 15-10 21z"
          fill="#8b1e2d"
        />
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
  private readonly motion = inject(Motion);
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
      const still = this.motion.reduced();
      cancelAnimationFrame(this.frame);
      if (!pixels) return;
      const canvas = this.canvas().nativeElement;
      canvas.width = canvas.height = pixels;
      this.face = paintFace(slices, pixels);
      const tick = () => {
        if (!spin) return this.draw(canvas, 0);
        const time = now();
        const running = time < endOf(spin);
        this.draw(canvas, running && still ? 0 : angleAt(spin, time));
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
  const band = size * 0.035;
  const radius = half - band;
  c.translate(half, half);

  c.fillStyle = '#ead9b0';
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
      c.strokeStyle = '#c9a227';
      c.lineWidth = Math.max(1, size * 0.004);
      c.stroke();
    }
    label(c, slice, (start + end) / 2, end - start, radius, ink);
    start = end;
  });

  // Lekkie zaciemnienie ku brzegowi, żeby tarcza nie była płaska
  const shade = c.createRadialGradient(0, 0, radius * 0.45, 0, 0, radius);
  shade.addColorStop(0, 'rgb(30 26 23 / 0)');
  shade.addColorStop(1, 'rgb(30 26 23 / 0.22)');
  c.fillStyle = shade;
  circle(c, radius);

  arcade(c, half, radius);
  return face;
}

/** Arkada z nagłówka strony zwinięta w pierścień: ośle łuki na kolumnach, a nad każdym trójliść. */
function arcade(c: CanvasRenderingContext2D, outer: number, radius: number): void {
  const bay = TURN / ARCHES;
  const unit = (radius * bay) / 48; // przęsło w public/arcade.svg ma 48 jednostek
  const at = (x: number, y: number): [number, number] => {
    const angle = (x / 48) * bay - Math.PI / 2;
    const r = radius - y * unit;
    return [r * Math.cos(angle), r * Math.sin(angle)];
  };

  // Jeden ciągły kontur, bo między osobnymi przęsłami prześwitywałyby szczeliny.
  const contour = new Path2D();
  contour.moveTo(...at(3, 41));
  for (let i = 0; i < ARCHES; i++) {
    const p = (x: number, y: number) => at(x + i * 48, y);
    contour.lineTo(...p(3, 32));
    contour.bezierCurveTo(...p(3, 23), ...p(8, 22), ...p(11, 18));
    contour.bezierCurveTo(...p(17, 12), ...p(22, 10), ...p(24, 3));
    contour.bezierCurveTo(...p(26, 10), ...p(31, 12), ...p(37, 18));
    contour.bezierCurveTo(...p(40, 22), ...p(45, 23), ...p(45, 32));
    contour.lineTo(...p(45, 41));
    contour.lineTo(...p(51, 41));
  }
  contour.closePath();

  const ring = new Path2D();
  ring.arc(0, 0, outer - 1, 0, TURN);
  ring.addPath(contour);
  c.fillStyle = '#5a1220';
  c.fill(ring, 'evenodd');

  c.strokeStyle = '#c9a227';
  c.lineJoin = 'round';
  c.lineWidth = Math.max(1, unit * 1.3);
  c.stroke(contour);
  c.beginPath();
  c.arc(0, 0, outer - 1.5 * c.lineWidth, 0, TURN);
  c.stroke();

  c.fillStyle = '#e3c25a';
  for (let i = 0; i < ARCHES; i++) {
    for (const [x, y] of [
      [21.2, -3.4],
      [26.8, -3.4],
      [24, -7.6],
    ]) {
      c.beginPath();
      c.arc(...at(x + i * 48, y), unit * 2.5, 0, TURN);
      c.fill();
    }
  }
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
  const room = radius * 0.52; // między piastą a wskaźnikiem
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
    c.fillText(text, -radius * 0.73, 0);
  } else {
    c.fillText(text, radius * 0.73, 0);
  }
  c.restore();
}
