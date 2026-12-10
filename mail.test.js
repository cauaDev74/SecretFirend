import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sendResultMail } from './lib/mail.js';

const mail = { to: 'a@x.com', name: 'Ana', groupName: 'G', link: 'https://x/r/1', fingerprint: 'AAAA-BBBB' };

test('publicado sem Resend configurado: o envio falha em vez de fingir sucesso', async () => {
  process.env.VERCEL = '1';
  delete process.env.RESEND_API_KEY;
  await assert.rejects(sendResultMail(mail), /RESEND_API_KEY/);
  delete process.env.VERCEL;
});
