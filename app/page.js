'use client';
import { useState } from 'react';

export default function Home() {
  const [created, setCreated] = useState(null);
  const [error, setError] = useState('');

  async function create(e) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/groups', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: new FormData(e.target).get('name') }),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error);
    setCreated({ ...data, origin: location.origin });
  }

  if (created) {
    const invite = `${created.origin}/g/${created.id}`;
    return (
      <>
        <h1>Grupo criado!</h1>
        <section>
          <p><strong>Link de convite</strong> (mande para os participantes, inclusive você):</p>
          <p><code>{invite}</code></p>
        </section>
        <section>
          <p><strong>Seu link de organizador</strong> (guarde só para você, é ele que libera o sorteio):</p>
          {/* O token vai depois do #, que o navegador nunca manda ao servidor nem aos logs. */}
          <p><code>{`${invite}#admin=${created.adminToken}`}</code></p>
        </section>
      </>
    );
  }

  return (
    <>
      <h1>Amigo Secreto</h1>
      <p>Ninguém, nem o organizador, consegue ver quem tirou quem: cada resultado só abre no aparelho do próprio participante.</p>
      <section>
        <form onSubmit={create}>
          <label htmlFor="name">Nome do grupo</label>
          <input id="name" name="name" required maxLength={80} placeholder="Natal da família 2026" />
          <button>Criar grupo</button>
          {error && <p className="error" role="alert">{error}</p>}
        </form>
      </section>
    </>
  );
}
