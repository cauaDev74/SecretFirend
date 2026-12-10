'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { openResult } from '../../../lib/keys.js';

export default function Reveal() {
  const { pid } = useParams();
  const [data, setData] = useState(null);
  const [friend, setFriend] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { fetch(`/api/p/${pid}`).then((r) => r.json()).then(setData); }, [pid]);

  async function open(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      setFriend(await openResult(data, new FormData(e.target).get('password')));
    } catch {
      setError('Senha incorreta');
    } finally { setBusy(false); }
  }

  if (!data) return <p>Carregando...</p>;
  if (data.error) return <p className="error">{data.error}</p>;

  return (
    <>
      <h1>{data.groupName}</h1>
      <p>Olá, {data.name}! Impressão digital da sua chave: <code>{data.fingerprint}</code></p>
      {!data.result ? (
        <section><p>O sorteio ainda não aconteceu. Você receberá um e-mail quando acontecer.</p></section>
      ) : friend ? (
        <section><p>Você tirou:</p><p className="big">{friend}</p></section>
      ) : (
        <section>
          <form onSubmit={open}>
            <label htmlFor="password">Sua senha</label>
            <input id="password" name="password" type="password" required autoComplete="current-password" />
            <button disabled={busy}>{busy ? 'Abrindo...' : 'Ver quem eu tirei'}</button>
            {error && <p className="error" role="alert">{error}</p>}
          </form>
        </section>
      )}
    </>
  );
}
