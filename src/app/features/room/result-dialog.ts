import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { DestroyRef } from '@angular/core';
import confetti from 'canvas-confetti';
import type { Slice } from '../../api/models';
import { Motion } from '../../core/motion';
import { formatShare } from '../../shared/poll';

@Component({
  selector: 'app-result-dialog',
  template: `
    <dialog
      #dialog
      class="sheet w-[min(34rem,calc(100vw-2rem))] overflow-visible px-6! py-10! text-center backdrop:bg-black/70"
      aria-labelledby="winner"
      (close)="closed.emit()"
    >
      <!-- Okno modalne przykrywa resztę strony, więc confetti musi sypać się w nim. -->
      <canvas
        #canvas
        class="pointer-events-none fixed inset-0 size-full"
        aria-hidden="true"
      ></canvas>
      <p class="text-seppia text-xl italic">Los rozstrzygnął</p>
      <h2 id="winner" class="text-porpora mt-2 text-4xl! wrap-anywhere">{{ winner().label }}</h2>
      <p class="mt-3">Udział w kole: {{ share() }}</p>
      <p>Frekwencja: {{ turnout() }}</p>
      <button type="button" class="btn btn-primary mt-7 px-8!" (click)="dialog.close()">
        Zamknij
      </button>
    </dialog>
  `,
})
export class ResultDialog {
  readonly winner = input.required<Slice>();
  readonly turnout = input.required<string>();
  readonly closed = output<void>();
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  private readonly motion = inject(Motion);

  protected share = () => formatShare(this.winner().weight);

  constructor() {
    const destroyed = inject(DestroyRef);
    afterNextRender(() => {
      // Inne okno (np. nazwa szablonu) nie może zasłonić wyniku.
      document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((d) => d.close());
      this.dialog().nativeElement.showModal();
      if (this.motion.reduced()) return;
      const fire = confetti.create(this.canvas().nativeElement, { resize: true });
      const colors = ['#c9a227', '#e3c25a', '#8b1e2d', '#fbf6ea'];
      const burst = (x: number, angle: number) =>
        fire({
          particleCount: 90,
          spread: 70,
          startVelocity: 55,
          angle,
          origin: { x, y: 0.75 },
          colors,
        });
      void burst(0, 60);
      void burst(1, 120);
      const encore = setTimeout(() => void burst(0.5, 90), 600);
      destroyed.onDestroy(() => {
        clearTimeout(encore);
        fire.reset();
      });
    });
  }
}
