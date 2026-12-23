import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, inject, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  provideRouter,
  TitleStrategy,
  withComponentInputBinding,
  withInMemoryScrolling,
  withNavigationErrorHandler,
} from '@angular/router';
import { routes } from './app.routes';
import { NavigationFailure } from './core/navigation-failure';
import { sessionExpired } from './core/session';
import { timeLimit } from './core/time-limit';
import { VeniceTitle } from './core/title';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([sessionExpired, timeLimit])),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
      withNavigationErrorHandler((error) => {
        console.error(error.error);
        inject(NavigationFailure).url.set(error.url);
      }),
    ),
    { provide: TitleStrategy, useClass: VeniceTitle },
  ],
};
