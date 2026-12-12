'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { openResult } from '../../../lib/keys.js';

export default function Reveal() {
  const { pid } = useParams();
  const [data, setData] = useState(null);
  const [secret, setSecret] = useState('');
  const [friend, setFriend] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSecret(new URLSearchParams(location.hash.slice(1)).get('k') || '');
    fetch(`/api/p/${pid}`).then((r) => r.json()).then(setData)
      .catch(() => setData({ error: 'Não foi possível carregar. Recarregue a página.' }));
  }, [pid]);

  async function open(key) {
    setError('');
    setBusy(true);
    try {
      setFriend(await openResult(data, key));
    } catch {
      setError(secret ? 'Link incompleto. Confira se copiou ele inteiro.' : 'Senha incorreta');
    } finally { setBusy(false); }
  }

  if (!data) return <p className="lead">Carregando...</p>;
  if (data.error) return <p className="error">{data.error}</p>;

  return (
    <div className="narrow">
      <h1>{data.groupName}</h1>
      <p className="lead">Olá, {data.name}!</p>
      {!data.result ? (
        <section><p>O sorteio ainda não aconteceu. Volte a este link depois.</p></section>
      ) : friend ? (
        <section className="slip" role="status"><p className="muted">Você tirou</p><p className="name">{friend}</p></section>
      ) : secret ? (
        <section>
          <button className="wide" onClick={() => open(secret)} disabled={busy}>{busy ? 'Abrindo...' : 'Ver quem eu tirei'}</button>
          {error && <p className="error" role="alert">{error}</p>}
        </section>
      ) : (
        // Grupos antigos, criados com senha.
        <section>
          <form onSubmit={(e) => { e.preventDefault(); open(new FormData(e.target).get('password')); }}>
            <label htmlFor="password">Sua senha</label>
            <input id="password" name="password" type="password" required autoComplete="current-password" />
            <button disabled={busy}>{busy ? 'Abrindo...' : 'Ver quem eu tirei'}</button>
            {error && <p className="error" role="alert">{error}</p>}
          </form>
        </section>
      )}
    </div>
  );
}
