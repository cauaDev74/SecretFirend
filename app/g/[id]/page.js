'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { authKey, createKeys, openResult } from '../../../lib/keys.js';

export default function Group() {
  const { id } = useParams();
  const [group, setGroup] = useState(null);
  const [adminToken, setAdminToken] = useState('');
  const [joined, setJoined] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [drawMsg, setDrawMsg] = useState('');
  const [friend, setFriend] = useState('');

  const load = () => fetch(`/api/groups/${id}`).then((r) => r.json()).then(setGroup);
  useEffect(() => {
    load();
    setAdminToken(new URLSearchParams(location.hash.slice(1)).get('admin') || '');
  }, [id]);

  async function join(e) {
    e.preventDefault();
    setError('');
    const f = new FormData(e.target);
    if (f.get('password') !== f.get('confirm')) return setError('As senhas não conferem');
    setBusy('Gerando suas chaves...');
    try {
      const keys = await createKeys(f.get('password'));
      const access = await authKey(f.get('password'), id, f.get('email'));
      const res = await fetch(`/api/groups/${id}/join`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: f.get('name'), email: f.get('email'), ...keys, authKey: access, fingerprint: undefined }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error);
      setJoined(data);
      load();
    } finally { setBusy(''); }
  }

  async function reveal(e) {
    e.preventDefault();
    setError('');
    const f = new FormData(e.target);
    setBusy('Abrindo...');
    try {
      const res = await fetch(`/api/groups/${id}/me`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: f.get('email'), authKey: await authKey(f.get('password'), id, f.get('email')) }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error);
      setFriend(await openResult(data, f.get('password')));
    } catch {
      setError('Não foi possível abrir o resultado. Tente de novo.');
    } finally { setBusy(''); }
  }

  async function runDraw() {
    if (!confirm('Fazer o sorteio agora? Depois disso ninguém mais entra e não dá para sortear de novo.')) return;
    setBusy('Sorteando...');
    const res = await fetch(`/api/groups/${id}/draw`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ adminToken }),
    });
    const data = await res.json();
    setBusy('');
    setDrawMsg(res.ok
      ? `Sorteio feito! Avise o pessoal para abrir ${location.origin}/g/${id} e entrar com e-mail e senha.`
      : data.error);
    load();
  }

  if (!group) return <p>Carregando...</p>;
  if (group.error) return <p className="error">{group.error}</p>;

  return (
    <>
      <h1>{group.name}</h1>

      {group.drawn ? (
        <section>
          {friend ? (
            <><p>Você tirou:</p><p className="big">{friend}</p></>
          ) : (
            <>
              <h2>Ver quem eu tirei</h2>
              <p>O sorteio já aconteceu. Entre com o e-mail e a senha que você cadastrou.</p>
              <form onSubmit={reveal}>
                <label htmlFor="email">Seu e-mail</label>
                <input id="email" name="email" type="email" required autoComplete="email" />
                <label htmlFor="password">Sua senha</label>
                <input id="password" name="password" type="password" required autoComplete="current-password" />
                <button disabled={!!busy}>{busy || 'Ver quem eu tirei'}</button>
                {error && <p className="error" role="alert">{error}</p>}
              </form>
            </>
          )}
        </section>
      ) : joined ? (
        <section>
          <h2>Você está no grupo!</h2>
          <p>Sua impressão digital de chave: <strong>{joined.fingerprint}</strong>. Confira que ela aparece igual na lista abaixo.</p>
          <p><strong>Depois do sorteio, volte a este link</strong> e entre com seu e-mail e senha para ver quem você tirou:</p>
          <p><code>{`${location.origin}/g/${id}`}</code></p>
          <p><strong>Anote sua senha.</strong> Sem ela ninguém, nem o organizador, consegue abrir o seu resultado.</p>
        </section>
      ) : (
        <section>
          <h2>Entrar no grupo</h2>
          <form onSubmit={join}>
            <label htmlFor="name">Seu nome</label>
            <input id="name" name="name" required maxLength={40} />
            <label htmlFor="email">Seu e-mail</label>
            <input id="email" name="email" type="email" required />
            <label htmlFor="password">Crie uma senha (mínimo 8 caracteres)</label>
            <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
            <label htmlFor="confirm">Repita a senha</label>
            <input id="confirm" name="confirm" type="password" required minLength={8} autoComplete="new-password" />
            <button disabled={!!busy}>{busy || 'Entrar'}</button>
            {error && <p className="error" role="alert">{error}</p>}
          </form>
        </section>
      )}

      <section>
        <h2>Participantes ({group.participants.length})</h2>
        <ul>{group.participants.map((p, i) => <li key={i}>{p.name} <code>{p.fingerprint}</code></li>)}</ul>
      </section>

      {adminToken && !group.drawn && (
        <section>
          <h2>Organizador</h2>
          <p>São necessários pelo menos 3 participantes.</p>
          <button onClick={runDraw} disabled={!!busy || group.participants.length < 3}>Fazer o sorteio</button>
        </section>
      )}
      {drawMsg && <p role="status">{drawMsg}</p>}
    </>
  );
}
