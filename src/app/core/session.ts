import { HttpInterceptorFn } from '@angular/common/http';
import { inject, Injectable, Injector, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { tap } from 'rxjs';
import { Api, ApiError } from '../api/api';
import type { User } from '../api/models';

@Injectable({ providedIn: 'root' })
export class Session {
  private readonly api = inject(Api);
  readonly user = signal<User | null>(null);

  async load(): Promise<User | null> {
    if (!this.user()) {
      try {
        this.user.set(await this.api.me());
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) throw error;
      }
    }
    return this.user();
  }

  async logout(): Promise<void> {
    const { logoutUrl } = await this.api.logout();
    location.assign(logoutUrl); // kończy też sesję w SekankoAuth
  }
}

export const signedIn: CanActivateFn = async (_, state) => {
  const router = inject(Router);
  const user = await inject(Session).load();
  return user ? true : router.createUrlTree(['/login'], { queryParams: { returnTo: state.url } });
};

/** Sesja może wygasnąć w trakcie pracy: wracamy do logowania, a potem na tę samą stronę. */
export const sessionExpired: HttpInterceptorFn = (request, next) => {
  const router = inject(Router);
  const injector = inject(Injector); // Session używa HttpClient, więc pobieramy ją dopiero przy błędzie
  return next(request).pipe(
    tap({
      error: (error) => {
        const session = injector.get(Session);
        if (error.status === 401 && session.user()) {
          session.user.set(null);
          void router.navigate(['/login'], { queryParams: { returnTo: router.url } });
        }
      },
    }),
  );
};
