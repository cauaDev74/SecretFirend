'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { createKeys, openResult } from '../../../lib/keys.js';

export default function Group() {
  const { id } = useParams();
  const [group, setGroup] = useState(null);
  const [adminToken, setAdminToken] = useState('');
  const [me, setMe] = useState(null); // quem entrou neste aparelho: { pid, secret, name }
  const [friend, setFriend] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [drawMsg, setDrawMsg] = useState('');

  const load = () => fetch(`/api/groups/${id}`).then((r) => r.json()).then(setGroup).catch(() => {});
  useEffect(() => {
    load();
    setAdminToken(new URLSearchParams(location.hash.slice(1)).get('admin') || '');
    setMe(JSON.parse(localStorage.getItem(`amigo:${id}`)));
  }, [id]);

  // Atualiza sozinho para o botão aparecer quando o sorteio acontecer.
  useEffect(() => {
    if (group?.drawn) return;
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [id, group?.drawn]);

  async function join(e) {
    e.preventDefault();
    setError('');
    const name = new FormData(e.target).get('name').trim();
    setBusy('Entrando...');
    try {
      // A chave que abre o resultado nasce e fica neste aparelho; o servidor nunca a recebe.
      const secret = crypto.randomUUID();
      const res = await fetch(`/api/groups/${id}/join`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, ...(await createKeys(secret)) }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error);
      const mine = { pid: data.participantId, secret, name };
      localStorage.setItem(`amigo:${id}`, JSON.stringify(mine));
      setMe(mine);
      load();
    } catch {
      setError('Não foi possível entrar. Tente de novo.');
    } finally { setBusy(''); }
  }

  async function reveal() {
    setError('');
    setBusy('Abrindo...');
    try {
      const res = await fetch(`/api/p/${me.pid}`);
      setFriend(await openResult(await res.json(), me.secret));
    } catch {
      setError('Não foi possível abrir o resultado. Tente de novo.');
    } finally { setBusy(''); }
  }

  // Menu de compartilhar do celular: o link não passa por nenhum endereço de terceiros.
  async function saveLink(url) {
    try {
      if (navigator.share) return await navigator.share({ title: `Meu amigo secreto: ${group.name}`, url });
      await navigator.clipboard.writeText(url);
      setNote('Link copiado! Cole numa conversa só sua no WhatsApp.');
    } catch { /* a pessoa fechou o menu; o link continua na tela */ }
  }

  async function runDraw() {
    if (!confirm('Fazer o sorteio agora? Depois disso ninguém mais entra e não dá para sortear de novo.')) return;
    setBusy('Sorteando...');
    const res = await fetch(`/api/groups/${id}/draw`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ adminToken }),
    });
    const data = await res.json();
    setBusy('');
    setDrawMsg(res.ok ? 'Sorteio feito! O botão para ver o resultado já apareceu para cada participante.' : data.error);
    load();
  }

  if (!group) return <p>Carregando...</p>;
  if (group.error) return <p className="error">{group.error}</p>;

  const myLink = me && `${location.origin}/r/${me.pid}#k=${me.secret}`;

  return (
    <>
      <h1>{group.name}</h1>

      {me ? (
        <>
          <section>
            {friend ? (
              <><p>Você tirou:</p><p className="big">{friend}</p></>
            ) : group.drawn ? (
              <>
                <h2>O sorteio saiu, {me.name}!</h2>
                <button onClick={reveal} disabled={!!busy}>{busy || 'Ver quem eu tirei'}</button>
                {error && <p className="error" role="alert">{error}</p>}
              </>
            ) : (
              <>
                <h2>Você está no grupo, {me.name}!</h2>
                <p>Quando o sorteio acontecer, o botão para ver o resultado aparece aqui.</p>
              </>
            )}
          </section>
          <section>
            <h2>Guarde seu link reserva</h2>
            <p>Se trocar de celular ou de navegador, é por ele que você vê o resultado. <strong>Não mande para ninguém.</strong></p>
            <p><code>{myLink}</code></p>
            <button onClick={() => saveLink(myLink)}>Guardar meu link</button>
            {note && <p role="status">{note}</p>}
          </section>
        </>
      ) : group.drawn ? (
        <section>
          <p>O sorteio já aconteceu. Para ver seu resultado, abra este convite no mesmo celular e navegador em que você entrou, ou use o link reserva que você guardou.</p>
        </section>
      ) : (
        <section>
          <h2>Entrar no grupo</h2>
          <form onSubmit={join}>
            <label htmlFor="name">Seu nome</label>
            <input id="name" name="name" required maxLength={40} />
            <button disabled={!!busy}>{busy || 'Entrar'}</button>
            {error && <p className="error" role="alert">{error}</p>}
          </form>
        </section>
      )}

      <section>
        <h2>Participantes ({group.participants.length})</h2>
        <ul>{group.participants.map((p, i) => <li key={i}>{p.name}</li>)}</ul>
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
