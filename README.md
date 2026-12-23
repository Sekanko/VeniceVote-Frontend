# VeniceVote: frontend

Angular 21 z sygnałami i Tailwindem. Po zbudowaniu to same pliki statyczne; API i pokoje na
WebSocketach obsługuje osobny backend z repozytorium `VeniceVote`.

## Uruchomienie

W `../VeniceVote` uruchom `make auth` (zastępcze logowanie) i w drugim terminalu `make run`. Potem tutaj:

```bash
npm ci
npm start
```

Strona działa na <http://localhost:4200>, a `/api` przechodzi przez proxy na port 8082.

## Polecenia

| Polecenie              | Co robi                                                                                        |
| ---------------------- | ---------------------------------------------------------------------------------------------- |
| `npm test`             | testy jednostkowe: podział i obrót koła, zegar, zasady głosowania                              |
| `npm run e2e`          | cała gra w trzech przeglądarkach; sam uruchamia backend z `../VeniceVote` lub z `$BACKEND_DIR` |
| `npm run build`        | wersja produkcyjna w `dist/venicevote-frontend/browser`                                        |
| `npm run size`         | pilnuje, by początkowy JS miał najwyżej 200 kB po gzip                                         |
| `npm run api:generate` | typy z `../VeniceVote/api/openapi.yaml`; uruchom po każdej zmianie kontraktu                   |

Przed pierwszym `e2e` zainstaluj przeglądarkę: `npx playwright install chromium`.

## Jak kręci się koło

Wynik losuje backend i przysyła gotowy opis obrotu: kąt końcowy, chwilę startu i czas trwania.
Przeglądarka liczy kąt z czasu serwera (`features/wheel/geometry.ts`), więc wszyscy widzą to samo,
także po odświeżeniu strony. Czas serwera pochodzi z kilku pingów (`features/room/clock.ts`) i nie
zależy od zegara urządzenia.

## Wdrożenie

Pliki trafiają do katalogu, z którego serwuje je wspólne Caddy. Node na serwerze nie jest potrzebny:

```bash
mkdir -p ../www/venicevote && chmod 755 ../www/venicevote && docker build --output ../www/venicevote .
```

Nagłówki bezpieczeństwa (CSP) i pamięć podręczną ustawia blok `venicevote.sekankodev.pl` w `../Caddyfile`.
Strona „Prywatność” obiecuje kopie zapasowe przez 14 dni: zmieniając `BACKUP_RETENTION_DAYS` w backendzie,
popraw też ją.
