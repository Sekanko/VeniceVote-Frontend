import { defineConfig } from '@playwright/test';

/** Pełny przebieg na prawdziwym backendzie z ../VeniceVote i zastępczym serwerze logowania. */
const backend = process.env['BACKEND_DIR'] ?? '../VeniceVote';
const reuseExistingServer = !process.env['CI'];
/** Adres już działającej strony, np. sprawdzanej za Caddy; wtedy testy niczego nie uruchamiają. */
const running = process.env['BASE_URL'];

export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  workers: 4,
  use: {
    baseURL: running ?? 'http://localhost:4200',
    locale: 'pl-PL',
    trace: 'retain-on-failure',
    actionTimeout: 8_000,
  },
  webServer: running
    ? undefined
    : [
        { command: 'make auth', cwd: backend, port: 8090, reuseExistingServer, timeout: 180_000 },
        {
          // Backend przy starcie czyta konfigurację serwera logowania.
          command: 'until nc -z 127.0.0.1 8090; do sleep 0.5; done; make run',
          cwd: backend,
          port: 8082,
          reuseExistingServer,
          timeout: 180_000,
        },
        { command: 'npm start', port: 4200, reuseExistingServer, timeout: 180_000 },
      ],
});
