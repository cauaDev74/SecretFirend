import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sendResultMail } from './lib/mail.js';

const mail = { to: 'a@x.com', name: 'Ana', groupName: 'G', link: 'https://x/r/1', fingerprint: 'AAAA-BBBB' };

test('publicado sem Gmail configurado: o envio falha em vez de fingir sucesso', async () => {
  process.env.VERCEL = '1';
  delete process.env.GMAIL_APP_PASSWORD;
  await assert.rejects(sendResultMail(mail), /GMAIL_APP_PASSWORD/);
  delete process.env.VERCEL;
});
