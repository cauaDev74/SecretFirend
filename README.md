# Amigo Secreto

Sorteio em que nem o organizador consegue ver quem tirou quem.

- Para entrar basta o nome. O navegador gera um par de chaves RSA e uma chave secreta que fica só no aparelho (e no link reserva, depois do `#`, que não vai ao servidor).
- O sorteio forma um ciclo aleatório (ninguém tira a si mesmo) e grava cada resultado cifrado com a chave pública de quem tirou. Os pares nunca são gravados em texto.
- Depois do sorteio, aparece o botão "Ver quem eu tirei" para cada um no próprio aparelho.
- Quem apagar os dados do navegador e perder o link reserva perde o resultado.

## Rodar

O banco é o Postgres do Supabase. Aplique os arquivos de `supabase/migrations/` no projeto, em ordem, crie um `.env.local` com `SUPABASE_URL` e `SUPABASE_KEY` e rode:

```
npm install
npm run dev
```

Abra http://localhost:3000, crie o grupo, mande o link de convite e guarde o link de organizador (é ele que libera o sorteio).

## Variáveis de ambiente

| Variável | Para quê |
|---|---|
| `SUPABASE_URL` | URL do projeto Supabase (obrigatória). |
| `SUPABASE_KEY` | Chave publicável do Supabase (obrigatória). Usada só no servidor; não exponha no navegador. |

## Testes

```
npm test
```

## Limite de confiança

Quem controla o código do servidor pode alterá-lo para trapacear. As impressões digitais de chave na lista do grupo permitem a cada participante conferir que a chave dele não foi trocada antes do sorteio.
