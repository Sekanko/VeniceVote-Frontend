import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Hero } from '../../shared/hero';

const ERRORS: Record<string, string> = {
  access_denied: 'Logowanie zostało przerwane.',
  expired: 'Logowanie trwało zbyt długo. Spróbuj jeszcze raz.',
  unavailable: 'Serwer logowania nie odpowiada. Spróbuj za chwilę.',
};

@Component({
  imports: [Hero, RouterLink],
  selector: 'app-login-page',
  template: `
    <app-hero>
      <h1 class="text-4xl! sm:text-5xl!">Głosuje rada, rozstrzyga los</h1>
      <p class="mt-4 text-xl">
        Od 1268 roku Wenecja wybierała dożę, przeplatając głosowanie z losowaniem. Zrób to samo z
        obiadem, filmem albo planem na weekend: każdy głos powiększa wycinek koła, a koło kręci się
        u wszystkich naraz.
      </p>
      @if (errorText(); as text) {
        <p role="alert" class="bg-lacca mt-6 px-4 py-2 font-semibold">{{ text }}</p>
      }
      <a class="btn btn-primary border-oro! mt-7 px-8! text-xl" [href]="loginUrl()"
        >Zaloguj się przez SekankoAuth</a
      >
      <p class="mt-4">
        Logując się, akceptujesz
        <a routerLink="/terms" class="underline">regulamin</a>. Zobacz też, co robimy z
        <a routerLink="/privacy" class="underline">Twoimi danymi</a>.
      </p>
    </app-hero>
  `,
})
export class LoginPage {
  readonly returnTo = input<string>();
  readonly error = input<string>();

  protected readonly errorText = computed(() => {
    const code = this.error();
    return code ? (ERRORS[code] ?? 'Nie udało się zalogować. Spróbuj ponownie.') : '';
  });
  protected readonly loginUrl = computed(
    () => '/api/auth/login?returnTo=' + encodeURIComponent(this.returnTo() ?? '/'),
  );
}
