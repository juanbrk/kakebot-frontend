import { describe, expect, it } from 'vitest';

// Los tests corren en UTC (bloque `test` de vite.config.ts). Si esto falla, los
// tests de fechas dependen del reloj de la máquina.
describe('zona horaria de los tests', () => {
  it('corre en UTC', () => {
    expect(new Date(0).getTimezoneOffset()).toBe(0);
  });
});
