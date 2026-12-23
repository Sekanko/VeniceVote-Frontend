import { HttpInterceptorFn } from '@angular/common/http';
import { throwError, timeout } from 'rxjs';
import { ApiError } from '../api/api';

/** Bez limitu przeglądarka potrafi czekać na odpowiedź kilka minut, a strona razem z nią. */
export const timeLimit: HttpInterceptorFn = (request, next) => {
  const reading = request.method === 'GET';
  const message = reading
    ? 'Serwer nie odpowiada. Spróbuj ponownie.'
    : 'Serwer nie odpowiada. Odśwież stronę i sprawdź, czy zmiana się zapisała.';
  return next(request).pipe(
    timeout({
      each: reading ? 10_000 : 30_000, // zapis może czekać na Discorda
      with: () => throwError(() => new ApiError(0, message)),
    }),
  );
};
