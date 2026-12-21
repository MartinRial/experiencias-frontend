import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import config from '../vite.config.js';

test('la compilación exige una API HTTPS sin Vercel, localhost ni credenciales', () => {
    const plugin = config.plugins.find(p => p.name === 'validate-api-url');
    const validate = (value, command = 'build') =>
        plugin.configResolved({ command, env: { VITE_API_URL: value } });
    validate('https://demo.azurewebsites.net/api/v1');
    validate('http://localhost:3100/api/v1', 'serve');
    for (const bad of [undefined, 'http://localhost:3100/api/v1', 'https://127.0.0.1/api/v1',
        'https://[::1]/api/v1', 'https://anterior.vercel.app/api/v1', 'https://demo.example.invalid/v1',
        'https://usuario@demo.example.invalid/api/v1', 'https://demo.example.invalid/api/v1?debug=true']) {
        assert.throws(() => validate(bad));
    }
});

test('el fallback de Static Web Apps entrega la SPA y excluye la API y los recursos', async () => {
    const { navigationFallback } = JSON.parse(await readFile(
        new URL('../public/staticwebapp.config.json', import.meta.url), 'utf8'));
    assert.equal(navigationFallback.rewrite, '/index.html');
    assert.ok(navigationFallback.exclude.includes('/assets/*'));
    assert.ok(navigationFallback.exclude.includes('/api/*'));
});
