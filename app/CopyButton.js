'use client';
import { useState } from 'react';

export default function CopyButton({ text, className = '' }) {
  const [status, setStatus] = useState('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copiado!');
    } catch {
      setStatus('Não deu para copiar. Toque no link e copie.');
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={copy}>Copiar link</button>
      <span className="status" role="status">{status}</span>
    </>
  );
}
