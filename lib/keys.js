// Usado no navegador e no servidor (Node 24 tem crypto.subtle, atob e btoa globais).
const RSA = { name: 'RSA-OAEP', hash: 'SHA-256' };
const PBKDF2_ITERATIONS = 600_000;
const enc = new TextEncoder();

export const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
export const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function passwordKey(password, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
  );
}

// Prova que a pessoa sabe a senha sem enviá-la. O sal é diferente do usado para cifrar a chave privada.
export async function authKey(password, groupId, email) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = enc.encode(`auth:${groupId}:${email.trim().toLowerCase()}`);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' }, base, 256));
}

export async function fingerprint(publicKeyB64) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', unb64(publicKeyB64)));
  const hex = [...h.slice(0, 4)].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `${hex.slice(0, 4)}-${hex.slice(4)}`;
}

// Navegador: gera o par de chaves; a privada só sai do aparelho cifrada pela senha.
export async function createKeys(password) {
  const kp = await crypto.subtle.generateKey(
    { ...RSA, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ['encrypt', 'decrypt'],
  );
  const publicKey = b64(await crypto.subtle.exportKey('spki', kp.publicKey));
  const pkcs8 = await crypto.subtle.exportKey('pkcs8', kp.privateKey);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encPrivateKey = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await passwordKey(password, salt), pkcs8);
  return { publicKey, encPrivateKey: b64(encPrivateKey), salt: b64(salt), iv: b64(iv), fingerprint: await fingerprint(publicKey) };
}

export const importPublicKey = (publicKeyB64) =>
  crypto.subtle.importKey('spki', unb64(publicKeyB64), RSA, false, ['encrypt']);

// Servidor: cifra o nome sorteado para a chave pública de quem tirou.
export async function sealFor(publicKeyB64, text) {
  const key = await importPublicKey(publicKeyB64);
  return b64(await crypto.subtle.encrypt(RSA, key, enc.encode(text)));
}

// Navegador: senha errada faz o AES-GCM lançar erro.
export async function openResult({ encPrivateKey, salt, iv, result }, password) {
  const pkcs8 = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: unb64(iv) }, await passwordKey(password, unb64(salt)), unb64(encPrivateKey),
  );
  const priv = await crypto.subtle.importKey('pkcs8', pkcs8, RSA, false, ['decrypt']);
  return new TextDecoder().decode(await crypto.subtle.decrypt(RSA, priv, unb64(result)));
}
