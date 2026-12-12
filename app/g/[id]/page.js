'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import CopyButton from '../../CopyButton.js';
import { createKeys, openResult } from '../../../lib/keys.js';

export default function Group() {
  const { id } = useParams();
  const [group, setGroup] = useState(null);
  const [adminToken, setAdminToken] = useState('');
  const [me, setMe] = useState(null); // quem entrou neste aparelho: { pid, secret, name }
  const [friend, setFriend] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [drawError, setDrawError] = useState('');

  // Se falhar antes da primeira resposta, avisa em vez de ficar em "Carregando..."; a próxima tentativa recupera.
  const load = () => fetch(`/api/groups/${id}`).then((r) => r.json()).then(setGroup)
    .catch(() => setGroup((g) => g || { error: 'Não foi possível carregar o grupo. Tentando de novo...' }));
  useEffect(() => {
    load();
    // O link de organizador traz o token depois do #; guardamos e tiramos da barra de endereço.
    const fromLink = new URLSearchParams(location.hash.slice(1)).get('admin');
    if (fromLink) {
      localStorage.setItem(`amigo-admin:${id}`, fromLink);
      history.replaceState(history.state, '', location.pathname);
    }
    setAdminToken(fromLink || localStorage.getItem(`amigo-admin:${id}`) || '');
    setMe(JSON.parse(localStorage.getItem(`amigo:${id}`)));
  }, [id]);

  // Atualiza sozinho para o botão aparecer quando o sorteio acontecer.
  useEffect(() => {
    if (group?.drawn) return;
    const timer = setInterval(() => { if (!document.hidden) load(); }, 5000);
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

  async function runDraw() {
    if (!confirm('Fazer o sorteio agora? Depois disso ninguém mais entra e não dá para sortear de novo.')) return;
    setDrawError('');
    setBusy('Sorteando...');
    try {
      const res = await fetch(`/api/groups/${id}/draw`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ adminToken }),
      });
      if (!res.ok) setDrawError((await res.json()).error);
      await load();
    } catch {
      setDrawError('Não foi possível sortear. Tente de novo.');
    } finally { setBusy(''); }
  }

  // Menu de compartilhar do celular: o link não passa por nenhum endereço de terceiros.
  async function shareMyLink(url) {
    try { await navigator.share({ title: `Meu amigo secreto: ${group.name}`, url }); } catch { /* menu fechado */ }
  }

  if (!group) return <p className="lead">Carregando...</p>;
  if (group.error) return <p className="error">{group.error}</p>;

  const admin = !!adminToken;
  const count = group.participants.length;
  const invite = `${location.origin}/g/${id}`;
  const myLink = me && `${location.origin}/r/${me.pid}#k=${me.secret}`;

  // O link pessoal nunca aparece na tela: só dá para copiar ou enviar.
  const keepLink = me && (
    <>
      <p className="muted">Se trocar de celular ou de navegador, é por ele que você vê o resultado. <strong>Não mande para ninguém.</strong></p>
      <div className="actions">
        <CopyButton text={myLink} label="Copiar meu link" className="secondary" />
        {navigator.share && <button className="secondary" onClick={() => shareMyLink(myLink)}>Enviar para mim</button>}
      </div>
    </>
  );

  if (group.drawn) {
    return (
      <div className="narrow">
        <h1>{group.name}</h1>
        {admin && <p className="lead">Avise o pessoal: cada um vê o resultado no próprio celular.</p>}
        {friend ? (
          <section className="slip" role="status">
            <p className="muted">{me.name}, você tirou</p>
            <p className="name">{friend}</p>
          </section>
        ) : (
          <section className="done">
            <h2>Sorteio finalizado!</h2>
            {me ? (
              <>
                <p className="muted">{me.name}, veja sem ninguém olhando a tela.</p>
                <button className="wide" onClick={reveal} disabled={!!busy}>{busy || 'Veja seu resultado'}</button>
                {error && <p className="error" role="alert">{error}</p>}
              </>
            ) : (
              <p>Para ver seu resultado, abra este convite no mesmo celular e navegador em que você entrou, ou use o link reserva que você guardou.</p>
            )}
          </section>
        )}
        {me && (
          <details>
            <summary>Ver em outro aparelho</summary>
            <section>{keepLink}</section>
          </details>
        )}
      </div>
    );
  }

  const mine = me ? (
    <section>
      <h2>Você está no grupo, {me.name}!</h2>
      <p className="muted">Quando o sorteio acontecer, o botão para ver o resultado aparece aqui.</p>
    </section>
  ) : (
    <section>
      <h2>{admin ? 'Você também participa?' : 'Entrar no grupo'}</h2>
      <form onSubmit={join}>
        <label htmlFor="name">Seu nome</label>
        <input id="name" name="name" required maxLength={40} />
        <button disabled={!!busy}>{busy === 'Entrando...' ? busy : 'Entrar no sorteio'}</button>
        {error && <p className="error" role="alert">{error}</p>}
      </form>
    </section>
  );

  const backup = me && (
    <section>
      <h2>Guarde seu link reserva</h2>
      {keepLink}
    </section>
  );

  const people = (
    <section>
      <h2>{count === 1 ? '1 participante' : `${count} participantes`}</h2>
      {count === 0
        ? <p className="muted">Ninguém entrou ainda. Mande o link de convite.</p>
        : <ul className="people">{group.participants.map((p, i) => <li key={i}>{p.name}</li>)}</ul>}
    </section>
  );

  if (!admin) {
    return (
      <div className="narrow">
        <h1>{group.name}</h1>
        <div className="grid">{mine}{backup}{people}</div>
      </div>
    );
  }

  return (
    <>
      <h1>{group.name}</h1>
      <p className="lead">Painel do organizador</p>
      <div className="grid two">
        <div className="stack">
          <section className="invite">
            <h2>Convide o pessoal</h2>
            <p className="muted">Mande este link para quem vai participar.</p>
            <span className="link">{invite}</span>
            <div className="actions">
              <CopyButton text={invite} />
              <a className="button secondary" target="_blank" rel="noreferrer"
                href={`https://wa.me/?text=${encodeURIComponent(`Entre no amigo secreto "${group.name}": ${invite}`)}`}>
                Enviar no WhatsApp
              </a>
            </div>
          </section>
          {mine}
          {backup}
        </div>
        <div className="stack">
          {people}
          <section>
            <h2>Sorteio</h2>
            <p className="muted">
              {count < 3 ? `Faltam ${3 - count} para poder sortear (mínimo de 3).` : 'Quando todo mundo tiver entrado, é só sortear.'}
            </p>
            <button className="wide" onClick={runDraw} disabled={!!busy || count < 3}>
              {busy === 'Sorteando...' ? busy : 'Fazer o sorteio'}
            </button>
            {drawError && <p className="error" role="alert">{drawError}</p>}
          </section>
          <details>
            <summary>Organizar de outro aparelho</summary>
            <section>
              <p>O link do organizador dá o controle do sorteio. <strong>Guarde só para você.</strong></p>
              <div className="actions">
                <CopyButton text={`${invite}#admin=${adminToken}`} label="Copiar link do organizador" className="secondary" />
              </div>
            </section>
          </details>
        </div>
      </div>
    </>
  );
}
