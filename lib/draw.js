import { randomInt } from 'node:crypto';

// Embaralha (Fisher-Yates com RNG criptográfico) e fecha um ciclo: cada um tira o próximo.
// Assim ninguém tira a si mesmo e todos dão e recebem exatamente uma vez.
export function draw(ids) {
  const a = [...ids];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.map((giver, i) => [giver, a[(i + 1) % a.length]]);
}
