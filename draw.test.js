import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draw } from './lib/draw.js';
import { createKeys, sealFor, openResult, authKey } from './lib/keys.js';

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

test('chave de acesso: mesma senha e e-mail dão a mesma chave; senha, e-mail ou grupo diferente não', async () => {
  const k = await authKey('senha-forte-123', 'g1', 'ana@x.com');
  assert.equal(await authKey('senha-forte-123', 'g1', ' Ana@X.com '), k);
  assert.notEqual(await authKey('senha-errada', 'g1', 'ana@x.com'), k);
  assert.notEqual(await authKey('senha-forte-123', 'g2', 'ana@x.com'), k);
  assert.notEqual(await authKey('senha-forte-123', 'g1', 'bia@x.com'), k);
});
