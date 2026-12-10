'use client';
import { useState } from 'react';

export default function CopyButton({ text, label = 'Copiar link', className = '' }) {
  const [status, setStatus] = useState('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('ok');
    } catch {
      setStatus('fail');
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={copy}>{label}</button>
      <span className="status" role="status">
        {status === 'ok' && 'Copiado!'}
        {/* O link pode estar escondido na tela; se a cópia falhar, ele aparece para copiar à mão. */}
        {status === 'fail' && <>Não deu para copiar. Selecione o link abaixo e copie:<span className="link">{text}</span></>}
      </span>
    </>
  );
}
