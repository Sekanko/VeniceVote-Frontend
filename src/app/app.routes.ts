import { Routes } from '@angular/router';
import { signedIn } from './core/session';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Logowanie',
    loadComponent: () => import('./features/auth/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'privacy',
    title: 'Prywatność',
    loadComponent: () => import('./features/legal/privacy.page').then((m) => m.PrivacyPage),
  },
  {
    path: 'terms',
    title: 'Regulamin',
    loadComponent: () => import('./features/legal/terms.page').then((m) => m.TermsPage),
  },
  {
    path: 'report',
    title: 'Zgłoś treść',
    loadComponent: () => import('./features/reports/report.page').then((m) => m.ReportPage),
  },
  {
    path: '',
    canActivate: [signedIn],
    children: [
      {
        path: '',
        title: 'Pulpit',
        loadComponent: () => import('./features/polls/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: 'polls/start',
        title: 'Nowa ankieta',
        loadComponent: () => import('./features/polls/start.page').then((m) => m.StartPage),
      },
      {
        path: 'polls/new',
        title: 'Nowa ankieta',
        loadComponent: () => import('./features/polls/editor.page').then((m) => m.EditorPage),
      },
      {
        path: 'polls/:id',
        title: 'Ankieta',
        loadComponent: () => import('./features/polls/poll.page').then((m) => m.PollPage),
      },
      {
        path: 'polls/:id/edit',
        title: 'Edycja ankiety',
        loadComponent: () => import('./features/polls/editor.page').then((m) => m.EditorPage),
      },
      {
        path: 'templates',
        title: 'Szablony',
        loadComponent: () =>
          import('./features/templates/templates.page').then((m) => m.TemplatesPage),
      },
      {
        path: 'templates/new',
        title: 'Nowy szablon',
        loadComponent: () =>
          import('./features/templates/template-editor.page').then((m) => m.TemplateEditorPage),
      },
      {
        path: 'templates/:id/edit',
        title: 'Edycja szablonu',
        loadComponent: () =>
          import('./features/templates/template-editor.page').then((m) => m.TemplateEditorPage),
      },
      {
        path: 'discord',
        title: 'Discord',
        loadComponent: () => import('./features/discord/discord.page').then((m) => m.DiscordPage),
      },
      {
        path: 'reports',
        title: 'Zgłoszenia treści',
        loadComponent: () => import('./features/reports/reports.page').then((m) => m.ReportsPage),
      },
      {
        path: 'history',
        title: 'Historia',
        loadComponent: () => import('./features/history/history.page').then((m) => m.HistoryPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
