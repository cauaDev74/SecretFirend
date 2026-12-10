'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function create(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/groups', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: new FormData(e.target).get('name') }),
      });
      const data = await res.json();
      if (!res.ok) { setBusy(false); return setError(data.error); }
      // Fica no aparelho, fora da barra de endereço, para o líder não compartilhar o acesso sem querer.
      localStorage.setItem(`amigo-admin:${data.id}`, data.adminToken);
      router.push(`/g/${data.id}`);
    } catch {
      setBusy(false);
      setError('Não foi possível criar o grupo. Tente de novo.');
    }
  }

  return (
    <div className="narrow">
      <h1>Sorteie o amigo secreto da turma</h1>
      <p className="lead">Cada pessoa vê só quem ela tirou. Nem quem organiza consegue espiar.</p>
      <section>
        <form onSubmit={create}>
          <label htmlFor="name">Nome do grupo</label>
          <input id="name" name="name" required maxLength={80} placeholder="Natal da família 2026" />
          <button disabled={busy}>{busy ? 'Criando...' : 'Criar grupo'}</button>
          {error && <p className="error" role="alert">{error}</p>}
        </form>
      </section>
    </div>
  );
}
