import { Component, inject } from '@angular/core';
import { Theme } from '../core/theme';

/** Obraz laguny na całą szerokość okna, wsunięty pod arkady nagłówka. Treść leży na jego ciemnej części. */
@Component({
  selector: 'app-hero',
  host: {
    class:
      'dark-surface text-avorio border-oro relative isolate mx-[calc(50%-50vw)] -mt-20 flex min-h-[34rem] flex-col justify-end border-b-2 bg-portico sm:min-h-[clamp(31rem,36vw,52rem)] sm:justify-center',
  },
  template: `
    <!-- Nocny obraz leży na dziennym i odsłania się razem ze zmianą barw. -->
    @for (scene of scenes; track scene.src) {
      <picture>
        <source media="(max-width: 639px)" [attr.srcset]="scene.src + '-small.webp'" />
        <img
          [src]="scene.src + '.webp'"
          alt=""
          [attr.fetchpriority]="scene.night === theme.night() ? 'high' : 'low'"
          [style.opacity]="scene.night ? 'var(--notte)' : null"
          class="absolute inset-0 -z-10 h-4/5 w-full mask-b-from-75% object-cover object-[31%_0] sm:h-full sm:mask-none sm:object-[70%_25%]"
        />
      </picture>
    }
    <div
      class="absolute inset-0 -z-10 bg-linear-to-t from-black/90 via-black/60 via-75% to-transparent opacity-[calc(1-0.4*var(--notte))] sm:bg-linear-to-r sm:from-black/70 sm:via-black/60 sm:via-65% sm:to-transparent lg:via-black/45 lg:via-45% lg:to-75%"
      aria-hidden="true"
    ></div>
    <div class="mx-auto w-full max-w-6xl px-4 pt-20 pb-8 sm:pb-6">
      <div class="max-w-xl [&_p]:max-w-lg [&_p]:text-pretty"><ng-content /></div>
    </div>
  `,
})
export class Hero {
  protected readonly theme = inject(Theme);
  protected readonly scenes = [
    { src: 'venezia', night: false },
    { src: 'venezia-noc', night: true },
  ];
}
