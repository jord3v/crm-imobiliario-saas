# CRM Imobiliário SaaS — esqueleto multi-tenant

Estrutura inicial de um CRM imobiliário SaaS multi-tenant, no mesmo padrão
do Hatch: **Vue 3 + TypeScript + Tabler.io** no front, **Hono + TypeScript**
na API, **Drizzle ORM sobre Cloudflare D1** (SQLite) no banco.

Por enquanto é **só a estrutura** — nenhuma funcionalidade de CRM ainda
(sem imóveis, leads, funil ou agenda). O que já funciona:

- Login com e-mail + senha (sem slug; se o mesmo e-mail existir em mais de
  uma imobiliária, aparece o seletor "Em qual imobiliária você quer entrar?")
- Multi-tenant: cada imobiliária é um tenant, dados isolados pelo JWT
- Perfis: administrador da plataforma, administrador, corretor e assistente
- Planos com limite de usuários (sem plano = ilimitado)
- Administração da plataforma: imobiliárias e planos (só platform_admin)
- Usuários com formulário em etapas, auditoria de criações/edições/exclusões
- Navegação em dropdowns começando fechada, toasts, validação em português

## Rodar localmente

Pré-requisito: **Node.js 20 ou mais novo** (https://nodejs.org).

```bash
git clone https://github.com/jord3v/crm-imobiliario-saas.git
cd crm-imobiliario-saas
npm install
npm run dev
```

O `npm run dev` prepara o banco local (migrations + dados de exemplo) e
sobe a API e o front juntos. Abra **http://localhost:5173**.

Usuários de exemplo do banco local (**troque as senhas antes de qualquer
uso real**):

| E-mail | Senha | Perfil |
| --- | --- | --- |
| `admin@exemplo.com.br` | `admin123` | Administrador da plataforma |
| `corretor@exemplo.com.br` | `corretor123` | Corretor (Imobiliária Exemplo) |

Comandos úteis:

```bash
npm run dev        # banco local + API (3001) + front (5173)
npm run db:setup   # só migrations + seed no banco local
npm run typecheck  # checagem de tipos (shared + api + web)
npm run build      # build de produção dos três pacotes
```

O banco local é um arquivo SQLite em `apps/api/.wrangler/state` (ignorado
pelo Git). Para começar do zero, apague a pasta `apps/api/.wrangler` e rode
`npm run dev` de novo — aí o primeiro acesso é pela tela `/setup`, que cria
a primeira imobiliária e o administrador.

## Estrutura do projeto

```
apps/
  web/            Front Vue 3 + Tabler (Vite, Pinia, Router)
    src/views/    Telas (login, painel, usuários, imobiliárias, planos...)
    src/lib/      Cliente da API, navegação, formulários, formatação
    src/components/ Sidebar, header, tabela, toasts, formulários em etapas
  api/            API Hono + TypeScript (Cloudflare Workers)
    src/routes/   auth (login/setup/me) e resources (tenants/plans/users)
    src/db/       Schema Drizzle (plans, tenants, users, audit_logs)
    drizzle/      Migrations SQL + seed de exemplo (só local)
packages/
  shared/         Tipos e schemas Zod compartilhados (mensagens em pt-BR)
scripts/
  dev.mjs         Sobe banco local + API + front
  db-setup.mjs    Migrations + seed no D1 local
```

Nomes de tabelas, colunas e endpoints em inglês; interface em português.
Dinheiro sempre em centavos (`price_cents`).

## Como adicionar um módulo depois

Exemplo: imóveis. O caminho padrão, igual ao Hatch:

1. **Banco**: nova tabela em `apps/api/src/db/schema.ts` com `tenant_id`
   (FK para `tenants`) e uma migration nova em `apps/api/drizzle/migrations`.
2. **Shared**: schema Zod + tipos em `packages/shared/src/index.ts`.
3. **API**: rotas em `apps/api/src/routes/`, sempre filtrando pelo
   `tenantId` do JWT (nunca aceitar tenant do cliente), com `requireRole`
   e registro na auditoria.
4. **Front**: lista + formulário em etapas em `apps/web/src/views/`,
   rota em `apps/web/src/router/index.ts` e item de menu em
   `apps/web/src/lib/nav.ts`. Relações aparecem pelo nome em selects,
   nunca UUID cru.

## Publicar depois (Cloudflare)

Quando sair do local, o caminho é o mesmo do Hatch:

1. Criar o D1: `npx wrangler d1 create crm-imobiliario-saas` e colar o
   `database_id` em `apps/api/wrangler.toml` (hoje é um placeholder que só
   serve para o desenvolvimento local).
2. Aplicar as migrations no banco remoto:
   `npm run db:migrate:remote --workspace=@crm/api`.
3. Definir o segredo JWT como Worker secret:
   `npx wrangler secret put JWT_SECRET` (nunca commitar a chave; o
   `.dev.vars` local é ignorado pelo Git).
4. Publicar a API (`npm run deploy --workspace=@crm/api`) e o front no
   Cloudflare Pages, ligando o repositório para deploy automático a cada
   push na `main`. Ajustar `FRONT_URL` no `wrangler.toml` e `VITE_API_URL`
   no front para os domínios reais.
5. **Não rodar o seed de exemplo em produção** — o primeiro acesso em
   produção é pela tela `/setup`.
