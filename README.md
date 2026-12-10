# Amigo Secreto

Sorteio em que nem o organizador consegue ver quem tirou quem.

- Cada participante cria uma senha ao entrar; o navegador gera um par de chaves RSA e manda ao servidor só a chave pública e a privada cifrada pela senha (PBKDF2 + AES-GCM).
- O sorteio forma um ciclo aleatório (ninguém tira a si mesmo) e grava cada resultado cifrado com a chave pública de quem tirou. Os pares nunca são gravados em texto.
- O e-mail leva só um link; o nome sorteado é decifrado no navegador com a senha.
- Senha esquecida = resultado perdido (de propósito).

## Rodar

O banco é o Postgres do Supabase. Aplique `supabase/migrations/0001_init.sql` no projeto, crie um `.env.local` com `SUPABASE_URL` e `SUPABASE_KEY` e rode:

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
| `GMAIL_USER` | Conta Gmail que envia os e-mails, ex. `voce@gmail.com`. |
| `GMAIL_APP_PASSWORD` | Senha de app dessa conta (https://myaccount.google.com/apppasswords, exige verificação em duas etapas). Sem as duas, os e-mails aparecem só no console. |
| `APP_URL` | URL pública usada nos links do e-mail (padrão: a origem da requisição). |

## Testes

```
npm test
```

## Limite de confiança

Quem controla o código do servidor pode alterá-lo para trapacear. As impressões digitais de chave na lista do grupo permitem a cada participante conferir que a chave dele não foi trocada antes do sorteio.
