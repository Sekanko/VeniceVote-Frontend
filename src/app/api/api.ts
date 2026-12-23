import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import type {
  AnnounceInput,
  DecisionInput,
  Discord,
  LogoutResult,
  Poll,
  PollInput,
  PollPage,
  Removal,
  Report,
  ReportInput,
  ReportReceipt,
  Template,
  TemplateInput,
  User,
} from './models';

/** `public` to cudze publiczne ankiety, do których można jeszcze dołączyć. */
export type Scope = 'owned' | 'assigned' | 'public';

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);

  me = () => send(this.http.get<User>('/api/me'));
  logout = () => send(this.http.post<LogoutResult>('/api/auth/logout', null));
  searchUsers = (q: string) => send(this.http.get<User[]>('/api/users', { params: { q } }));

  polls = (scope: Scope, before?: string) =>
    send(this.http.get<PollPage>('/api/polls', { params: before ? { scope, before } : { scope } }));
  activePolls = (scope: Scope) =>
    send(this.http.get<PollPage>('/api/polls', { params: { scope, active: true } }));
  poll = (id: string) => send(this.http.get<Poll>(`/api/polls/${id}`));
  createPoll = (input: PollInput) => send(this.http.post<Poll>('/api/polls', input));
  updatePoll = (id: string, input: PollInput) =>
    send(this.http.put<Poll>(`/api/polls/${id}`, input));
  vote = (id: string, optionIds: string[]) =>
    send(this.http.post<Poll>(`/api/polls/${id}/vote`, { optionIds }));
  joinPoll = (id: string) => send(this.http.post<Poll>(`/api/polls/${id}/join`, null));
  declinePoll = (id: string) => send(this.http.post<void>(`/api/polls/${id}/decline`, null));
  setEntries = (id: string, open: boolean) =>
    send(this.http.put<Poll>(`/api/polls/${id}/entries`, { open }));
  closePoll = (id: string) => send(this.http.post<Poll>(`/api/polls/${id}/close`, null));
  spinPoll = (id: string) => send(this.http.post<Poll>(`/api/polls/${id}/spin`, null));
  cancelPoll = (id: string) => send(this.http.post<Poll>(`/api/polls/${id}/cancel`, null));

  announcePoll = (id: string, input: AnnounceInput) =>
    send(this.http.post<Poll>(`/api/polls/${id}/discord`, input));

  discord = () => send(this.http.get<Discord>('/api/discord'));
  setDiscordChannel = (id: string, channelId: string) =>
    send(this.http.put<void>(`/api/discord/${id}`, { channelId }));
  testDiscord = (id: string) => send(this.http.post<void>(`/api/discord/${id}/test`, null));
  disconnectDiscord = (id: string) => send(this.http.delete<void>(`/api/discord/${id}`));

  report = (input: ReportInput) => send(this.http.post<ReportReceipt>('/api/reports', input));
  reports = () => send(this.http.get<Report[]>('/api/reports'));
  decideReport = (number: number, input: DecisionInput) =>
    send(this.http.post<void>(`/api/reports/${number}/decision`, input));
  removals = () => send(this.http.get<Removal[]>('/api/removals'));
  dismissRemoval = (number: number) => send(this.http.delete<void>(`/api/removals/${number}`));

  templates = () => send(this.http.get<Template[]>('/api/templates'));
  template = (id: string) => send(this.http.get<Template>(`/api/templates/${id}`));
  createTemplate = (input: TemplateInput) =>
    send(this.http.post<Template>('/api/templates', input));
  updateTemplate = (id: string, input: TemplateInput) =>
    send(this.http.put<Template>(`/api/templates/${id}`, input));
  deleteTemplate = (id: string) => send(this.http.delete<void>(`/api/templates/${id}`));
}

/** Błąd z komunikatem, który można pokazać użytkownikowi. */
export class ApiError extends Error {
  /** Gotowa strona ma skrócone nazwy klas; ta zostaje czytelna w konsoli. */
  override readonly name = 'ApiError';

  constructor(
    readonly status: number,
    message: string,
    readonly code = '',
  ) {
    super(message);
  }
}

async function send<T>(request: Observable<T>): Promise<T> {
  try {
    return await firstValueFrom(request);
  } catch (error) {
    if (!(error instanceof HttpErrorResponse)) throw error;
    const message: unknown = error.error?.message;
    throw new ApiError(
      error.status,
      typeof message === 'string' && error.status > 0
        ? message
        : 'Brak połączenia z serwerem. Spróbuj ponownie.',
      error.error?.code,
    );
  }
}

export function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Coś poszło nie tak. Spróbuj ponownie.';
}
