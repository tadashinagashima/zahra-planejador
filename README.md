# ZAHRA – Planejamento de obra

Planejador (atividades, Linha de Balanço, Gantt, cronograma diário) protegido por código de acesso, com sessão de 1 hora. Hospedagem na Vercel, sem banco de dados e sem dependências.

## Como funciona

- Cada pessoa entra com um código próprio; não precisa de conta.
- A sessão vale 1 hora a partir do login, sem renovação. A página aberta volta sozinha para o login.
- Remover ou trocar o código de alguém encerra a sessão dessa pessoa (após o redeploy).
- Os dados do plano ficam no `localStorage` do navegador de cada pessoa. Não há compartilhamento entre usuários; para levar um plano a outro computador, use o "Backup (copiar e colar)".

## Gerenciar acessos

1. Gere os códigos: `node scripts/gerar-codigos.js ana bruno`
2. Na Vercel, em *Settings → Environment Variables*, atualize `ACCESS_CODES` (formato `nome:CODIGO,nome:CODIGO`).
3. Faça um redeploy para a mudança valer.

Os acessos aparecem nos logs da Vercel como `acesso: nome`.

## Desenvolvimento

```bash
cp .env.example .env.local   # preencha as duas variáveis
npm run dev
npm test
```

## Estrutura

| Caminho | Função |
|---|---|
| `private/zahra.html` | O planejador (nunca servido diretamente) |
| `api/app.js` | Entrega o planejador a quem tem sessão |
| `api/login.js`, `api/logout.js` | Entrada e saída |
| `lib/auth.js` | Códigos, token assinado e cookie |
| `public/login.html` | Única página pública |
