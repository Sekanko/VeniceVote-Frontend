import { Component } from '@angular/core';

/** Obraz laguny na całą szerokość okna, wsunięty pod arkady nagłówka. Treść leży na jego ciemnej części. */
@Component({
  selector: 'app-hero',
  host: {
    class:
      'dark-surface text-carta border-oro relative isolate mx-[calc(50%-50vw)] -mt-20 flex min-h-[34rem] flex-col justify-end border-b-2 bg-[#1c1712] sm:min-h-[31rem] sm:justify-center',
  },
  template: `
    <picture>
      <source media="(max-width: 639px)" srcset="venezia-small.webp" />
      <img
        src="venezia.webp"
        alt=""
        fetchpriority="high"
        class="absolute inset-0 -z-10 size-full object-cover object-top sm:object-[70%_60%]"
      />
    </picture>
    <div
      class="absolute inset-0 -z-10 bg-linear-to-t from-black/90 via-black/55 via-45% to-transparent to-80% sm:bg-linear-to-r sm:from-black/70 sm:via-black/40 sm:via-40% sm:to-70%"
      aria-hidden="true"
    ></div>
    <div class="mx-auto w-full max-w-6xl px-4 pt-20 pb-8 sm:pb-6">
      <div class="max-w-xl [&_p]:max-w-lg [&_p]:text-pretty"><ng-content /></div>
    </div>
  `,
})
export class Hero {}
