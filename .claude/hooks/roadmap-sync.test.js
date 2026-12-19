// @vitest-environment node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const { parseRoadmapRows, rowsToCheck, applyDone, isDoneList, formatReport, checkCards, run, resolveRoadmapPath } =
  require('./roadmap-sync.cjs');

// Recorte de la tabla real de docs/roadmap.md, con texto antes y después.
const ROADMAP = [
  '# Roadmap',
  '',
  '| Columna | Otra tabla sin ID ni Estado |',
  '|---|---|',
  '| x | y |',
  '',
  '## Tabla',
  '',
  '| Orden | ID | Repo | Versión | Ticket | Tipo | Depende de | Trello | Estado |',
  '|---|---|---|---|---|---|---|---|---|',
  '| 1 | B1 | backend | Antes de v1 | [Web] Extraer `@juanbrk/kakebot-shared` | techdebt | — | https://trello.com/c/UizkGEGO | Hecho |',
  '| 3 | F4 | frontend | Antes de v1 | Actualizar dependencias | techdebt | F1 | https://trello.com/c/QgxcUKRU | Pendiente |',
  '| 7 | B2 | backend | v1 | T1 Fundación | feature | — | [Familia] https://trello.com/c/g5kk4nuY | Pendiente |',
  '| 8 | B3 | backend | v1 | T2 Acceso | feature | B2 | [Familia] checklist | Pendiente |',
  '| 9 | B4 | backend | v1 | [E01 Acceso] `/vincular` | feature | B2 | https://trello.com/c/GiGpW4Ua | Pendiente |',
  '| — | E03 | frontend | Después de v1 | Épica: Vencimientos | feature | E01 | — | Sin partir |',
  '',
  'Texto después de la tabla | con un pipe suelto.',
  '',
].join('\n');

describe('parseRoadmapRows', () => {
  it('lee ID, shortLink y Estado de cada fila con link de Trello', () => {
    expect(parseRoadmapRows(ROADMAP)).toEqual([
      { lineIndex: 10, id: 'B1', shortLink: 'UizkGEGO', estado: 'Hecho' },
      { lineIndex: 11, id: 'F4', shortLink: 'QgxcUKRU', estado: 'Pendiente' },
      { lineIndex: 14, id: 'B4', shortLink: 'GiGpW4Ua', estado: 'Pendiente' },
    ]);
  });

  it('saltea filas sin link, con [Familia] o con checklist', () => {
    const ids = parseRoadmapRows(ROADMAP).map((r) => r.id);
    expect(ids).not.toContain('B2');
    expect(ids).not.toContain('B3');
    expect(ids).not.toContain('E03');
  });

  it('ubica las columnas por nombre, no por posición', () => {
    const md = ['| Estado | Trello | ID |', '|---|---|---|', '| Pendiente | https://trello.com/c/abc123 | Z9 |'].join('\n');
    expect(parseRoadmapRows(md)).toEqual([{ lineIndex: 2, id: 'Z9', shortLink: 'abc123', estado: 'Pendiente' }]);
  });

  it('sin la tabla del roadmap devuelve una lista vacía', () => {
    expect(parseRoadmapRows('# Nada\n\n| a | b |\n|---|---|\n| 1 | 2 |\n')).toEqual([]);
  });
});

describe('rowsToCheck', () => {
  it('se queda solo con las filas en Pendiente', () => {
    expect(rowsToCheck(parseRoadmapRows(ROADMAP)).map((r) => r.id)).toEqual(['F4', 'B4']);
  });
});

describe('isDoneList', () => {
  it('reconoce HECHO sin importar mayúsculas ni espacios', () => {
    expect(isDoneList('HECHO')).toBe(true);
    expect(isDoneList(' Hecho ')).toBe(true);
    expect(isDoneList('HACIENDO')).toBe(false);
    expect(isDoneList(undefined)).toBe(false);
  });
});

describe('applyDone', () => {
  it('cambia solo la celda Estado de las filas pedidas', () => {
    const { content, changed } = applyDone(ROADMAP, new Set(['B4']));
    expect(changed).toEqual(['B4']);
    const before = ROADMAP.split('\n');
    const after = content.split('\n');
    expect(after).toHaveLength(before.length);
    after.forEach((line, i) => {
      if (i === 14) expect(line).toBe(before[14].replace('| Pendiente |', '| Hecho |'));
      else expect(line).toBe(before[i]);
    });
  });

  it('es idempotente: la segunda corrida no cambia nada', () => {
    const first = applyDone(ROADMAP, new Set(['F4', 'B4'])).content;
    const second = applyDone(first, new Set(['F4', 'B4']));
    expect(second.changed).toEqual([]);
    expect(second.content).toBe(first);
  });

  it('no toca las filas de la tarjeta Familia aunque se pidan', () => {
    const { content, changed } = applyDone(ROADMAP, new Set(['B2', 'B3']));
    expect(changed).toEqual([]);
    expect(content).toBe(ROADMAP);
  });

  it('respeta los finales de línea CRLF', () => {
    const crlf = ROADMAP.replace(/\n/g, '\r\n');
    const { content } = applyDone(crlf, new Set(['F4']));
    expect(content).toBe(crlf.replace('QgxcUKRU | Pendiente |', 'QgxcUKRU | Hecho |'));
  });
});

describe('formatReport', () => {
  it('una línea por fila cambiada', () => {
    expect(formatReport(['B4', 'F4'])).toBe(
      'B4 pasó a Hecho: pedí revisión de impacto\nF4 pasó a Hecho: pedí revisión de impacto'
    );
  });

  it('sin cambios devuelve texto vacío', () => {
    expect(formatReport([])).toBe('');
  });
});

describe('resolveRoadmapPath', () => {
  const REAL = '/repo/docs/roadmap.md';

  it('sin ROADMAP_PATH usa el roadmap del checkout principal', () => {
    expect(resolveRoadmapPath({}, () => REAL)).toEqual({ roadmapPath: REAL });
  });

  it('con ROADMAP_PATH usa la copia y no busca el real', () => {
    let located = false;
    const result = resolveRoadmapPath({ ROADMAP_PATH: '/tmp/copia.md' }, () => {
      located = true;
      return REAL;
    });
    expect(result).toEqual({ roadmapPath: '/tmp/copia.md' });
    expect(located).toBe(false);
  });

  it('con ROADMAP_PATH vacío avisa y nunca cae al roadmap real', () => {
    for (const empty of ['', '   ']) {
      let located = false;
      const result = resolveRoadmapPath({ ROADMAP_PATH: empty }, () => {
        located = true;
        return REAL;
      });
      expect(result).toEqual({ error: 'roadmap-sync: ROADMAP_PATH está vacío; no se tocó ningún roadmap' });
      expect(located).toBe(false);
    }
  });
});

// Trello falso: shortLink → nombre de lista, o un número = status HTTP de error,
// o 'red' = fetch que tira (sin red). Guarda cada pedido para revisarlo.
function fakeTrello(cards) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url: String(url), init });
    const shortLink = /\/cards\/([^?]+)/.exec(String(url))[1];
    const answer = cards[shortLink];
    if (answer === 'red') throw new TypeError('fetch failed');
    if (typeof answer === 'number') return { ok: false, status: answer, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => ({ id: 'x', list: { id: 'l', name: answer } }) };
  };
  return { fetchImpl, calls };
}

const CREDS = { key: 'clave-falsa', token: 'token-falso' };

describe('checkCards', () => {
  const pending = rowsToCheck(parseRoadmapRows(ROADMAP)); // F4, B4

  it('devuelve las filas cuya tarjeta está en HECHO', async () => {
    const { fetchImpl } = fakeTrello({ QgxcUKRU: 'HACIENDO', GiGpW4Ua: 'HECHO' });
    expect(await checkCards(pending, { ...CREDS, fetchImpl })).toEqual({ doneIds: ['B4'], errors: [] });
  });

  it('manda las credenciales en el header, nunca en la URL', async () => {
    const { fetchImpl, calls } = fakeTrello({ QgxcUKRU: 'HECHO', GiGpW4Ua: 'HECHO' });
    await checkCards(pending, { ...CREDS, fetchImpl });
    for (const { url, init } of calls) {
      expect(url).not.toContain('clave-falsa');
      expect(url).not.toContain('token-falso');
      expect(init.headers.Authorization).toBe('OAuth oauth_consumer_key="clave-falsa", oauth_token="token-falso"');
    }
  });

  it('nombra la fila de cada error, sin datos del pedido', async () => {
    const { fetchImpl } = fakeTrello({ QgxcUKRU: 404, GiGpW4Ua: 'red' });
    const { errors } = await checkCards(pending, { ...CREDS, fetchImpl });
    expect(errors).toEqual(['F4: HTTP 404', 'B4: sin red']);
  });
});

describe('run', () => {
  let dir;
  let roadmapPath;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'roadmap-sync-'));
    roadmapPath = path.join(dir, 'roadmap.md');
    fs.writeFileSync(roadmapPath, ROADMAP);
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  const read = () => fs.readFileSync(roadmapPath, 'utf8');

  it('pasa a Hecho la fila cuya tarjeta está en HECHO y lo informa', async () => {
    const { fetchImpl } = fakeTrello({ QgxcUKRU: 'HACIENDO', GiGpW4Ua: 'HECHO' });
    const message = await run({ roadmapPath, ...CREDS, fetchImpl });
    expect(message).toBe('B4 pasó a Hecho: pedí revisión de impacto');
    expect(read()).toBe(applyDone(ROADMAP, new Set(['B4'])).content);
    expect(fs.readdirSync(dir)).toEqual(['roadmap.md']); // sin archivos temporales sueltos
  });

  it('la segunda corrida no cambia nada ni dice nada', async () => {
    const { fetchImpl } = fakeTrello({ QgxcUKRU: 'HACIENDO', GiGpW4Ua: 'HECHO' });
    await run({ roadmapPath, ...CREDS, fetchImpl });
    const after = read();
    expect(await run({ roadmapPath, ...CREDS, fetchImpl })).toBeNull();
    expect(read()).toBe(after);
  });

  it('nunca consulta las tarjetas de Familia', async () => {
    const { fetchImpl, calls } = fakeTrello({ QgxcUKRU: 'HECHO', GiGpW4Ua: 'HECHO' });
    await run({ roadmapPath, ...CREDS, fetchImpl });
    expect(calls.map((c) => c.url).join(' ')).not.toContain('g5kk4nuY');
  });

  it('sin credenciales avisa en una línea y no toca el roadmap', async () => {
    const { fetchImpl, calls } = fakeTrello({});
    const message = await run({ roadmapPath, key: '', token: undefined, fetchImpl });
    expect(message).toMatch(/^roadmap-sync: faltan TRELLO_KEY\/TRELLO_TOKEN/);
    expect(message).not.toContain('\n');
    expect(calls).toHaveLength(0);
    expect(read()).toBe(ROADMAP);
  });

  it('con un error de la API avisa en una línea y no toca nada, aunque otra tarjeta esté en HECHO', async () => {
    const { fetchImpl } = fakeTrello({ QgxcUKRU: 401, GiGpW4Ua: 'HECHO' });
    const message = await run({ roadmapPath, ...CREDS, fetchImpl });
    expect(message).toBe('roadmap-sync: Trello falló (F4: HTTP 401); no se tocó el roadmap');
    expect(read()).toBe(ROADMAP);
  });

  it('sin red avisa en una línea y no toca nada', async () => {
    const { fetchImpl } = fakeTrello({ QgxcUKRU: 'red', GiGpW4Ua: 'red' });
    const message = await run({ roadmapPath, ...CREDS, fetchImpl });
    expect(message).toBe('roadmap-sync: Trello falló (F4: sin red, B4: sin red); no se tocó el roadmap');
    expect(read()).toBe(ROADMAP);
  });

  it('sin la tabla ID/Trello/Estado (columna renombrada) avisa en una línea y no consulta Trello', async () => {
    fs.writeFileSync(roadmapPath, ROADMAP.replace('| Trello | Estado |', '| Tarjeta | Estado |'));
    const { fetchImpl, calls } = fakeTrello({ QgxcUKRU: 'HECHO', GiGpW4Ua: 'HECHO' });
    const message = await run({ roadmapPath, ...CREDS, fetchImpl });
    expect(message).toBe(
      'roadmap-sync: el roadmap no tiene una tabla con columnas ID, Trello y Estado; no se revisó nada'
    );
    expect(calls).toHaveLength(0);
  });

  it('con la tabla pero sin filas Pendiente sale en silencio', async () => {
    fs.writeFileSync(roadmapPath, applyDone(ROADMAP, new Set(['F4', 'B4'])).content);
    const { fetchImpl, calls } = fakeTrello({});
    expect(await run({ roadmapPath, ...CREDS, fetchImpl })).toBeNull();
    expect(calls).toHaveLength(0);
  });

  it('sin roadmap sale en silencio', async () => {
    const { fetchImpl, calls } = fakeTrello({});
    expect(await run({ roadmapPath: path.join(dir, 'no-existe.md'), ...CREDS, fetchImpl })).toBeNull();
    expect(calls).toHaveLength(0);
  });
});
