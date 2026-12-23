import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Logowanie',
    loadComponent: () => import('./features/auth/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'privacy',
    title: 'Prywatność',
    loadComponent: () => import('./features/privacy/privacy.page').then((m) => m.PrivacyPage),
  },
];
