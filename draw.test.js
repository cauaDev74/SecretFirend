import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draw } from './lib/draw.js';
import { createKeys, sealFor, openResult } from './lib/keys.js';

test('sorteio: ninguém tira a si mesmo e todos dão e recebem uma vez', () => {
  for (let n = 3; n <= 30; n++) {
    const ids = Array.from({ length: n }, (_, i) => `p${i}`);
    for (let k = 0; k < 200; k++) {
      const pairs = draw(ids);
      assert.equal(pairs.length, n);
      assert.ok(pairs.every(([g, r]) => g !== r));
      assert.deepEqual(new Set(pairs.map(([g]) => g)).size, n);
      assert.deepEqual(new Set(pairs.map(([, r]) => r)).size, n);
    }
  }
});

test('cifra: só a senha certa abre o resultado', async () => {
  const keys = await createKeys('senha-forte-123');
  const result = await sealFor(keys.publicKey, 'Joãozinho 🎁 com nome longo de quarenta');
  assert.equal(await openResult({ ...keys, result }, 'senha-forte-123'), 'Joãozinho 🎁 com nome longo de quarenta');
  await assert.rejects(openResult({ ...keys, result }, 'senha-errada'));
});
