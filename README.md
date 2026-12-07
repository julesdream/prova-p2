# Sistema de Voluntariado IFRS (Prova P2 – DAC)

Sistema **monolítico** para gerenciar **voluntários** e **eventos sociais** (doação de sangue, arrecadação de alimentos, mutirões ambientais). Esta é a evolução da P1: a API ganhou **Prisma ORM** (migrations + seeds), **logs estruturados (Winston)** e uma suíte de testes com **Jest**, **Supertest** e **Selenium**.

| Camada | Tecnologias |
| --- | --- |
| Front-end | React 18 (Vite) + React Router |
| Back-end | Node.js 20+, Express 5, JWT (`jsonwebtoken`) |
| Banco de dados | MySQL 8 acessado via **Prisma ORM** |
| Logs | **Winston** (JSON estruturado, console + arquivos) |
| Testes | **Jest** (unitários), **Jest + Supertest** (integração), **Selenium** (E2E de login) |
| Documentação | Swagger/OpenAPI (`/docs`) + JSDoc nas camadas Model, Service e Controller |
| Qualidade | ESLint + Prettier (back-end e front-end) |

## O que mudou da P1 para a P2

| Requisito da P2 | Como foi atendido |
| --- | --- |
| ORM Prisma | `backend/prisma/schema.prisma`; as models (`src/models`) usam o Prisma Client no lugar do `mysql2` com SQL manual |
| Migrations | `backend/prisma/migrations/20261122000000_init/` (`prisma migrate`) |
| Seeds | `backend/prisma/seed.js` (idempotente; `npm run prisma:seed`) |
| Logs estruturados | `src/config/logger.js` (Winston) + `src/middlewares/requestLogger.js` + logs de negócio nos services |
| Testes unitários (Jest) | `backend/tests/unit/` – sucesso **e** erro, para utils, middlewares, services e models |
| Testes de integração (Jest + Supertest) | `backend/tests/integration/` – rotas HTTP completas (auth, dashboard, eventos, voluntários) |
| Teste E2E (Selenium) | `backend/tests/e2e/login.e2e.test.js` – fluxo de login no navegador |
| Mantido da P1 | JWT, rotas protegidas, perfis `admin`/`user`, arquitetura em camadas, Swagger, JSDoc, ESLint/Prettier, front-end React |

O contrato JSON da API **não mudou** (datas continuam `"AAAA-MM-DD"`, eventos continuam com o campo `enrolled`), então o front-end da P1 funciona sem alterações.

## Arquitetura do monólito

Uma única aplicação com dois módulos no mesmo repositório (`backend/` e `frontend/`) e um banco MySQL. O back-end segue **arquitetura em camadas**, cada uma com uma responsabilidade:

```mermaid
flowchart LR
  F["Front-end React<br/>(Vite, :5173)"] -- "HTTP + JWT" --> R
  subgraph B["Back-end Node/Express (:3000)"]
    direction LR
    R["Routes<br/>endpoints + Swagger"] --> M["Middlewares<br/>authenticate / authorize<br/>requestLogger / errorHandler"]
    M --> C["Controllers<br/>recebem a requisição"]
    C --> S["Services<br/>regras de negócio"]
    S --> MO["Models<br/>acesso a dados"]
  end
  MO -- "Prisma Client" --> DB[("MySQL")]
  S -. "Winston" .-> L[("logs/*.log")]
```

| Camada | Pasta | Responsabilidade |
| --- | --- | --- |
| Routes | `src/routes` | Define os endpoints REST e a documentação Swagger |
| Middlewares | `src/middlewares` | Autenticação JWT, autorização por perfil, log de requisições, tratamento de erros |
| Controllers | `src/controllers` | Recebem a requisição, validam o id e chamam o service |
| Services | `src/services` | Regras de negócio (limite de vagas, validações, hash de senha, JWT) |
| Models | `src/models` | Único ponto que fala com o banco, via Prisma Client |
| Config | `src/config` | Cliente Prisma, logger Winston e especificação Swagger |
| Utils | `src/utils` | `HttpError`, hash scrypt, validadores |

Princípios aplicados: **Clean Code** (nomes claros, funções curtas, sem duplicação) e **SOLID** (cada camada com uma única responsabilidade; services dependem das models e não do Prisma; o `errorHandler` usa uma tabela de erros em vez de `if` encadeados, o que facilita estendê-lo).

## Estrutura de pastas

```
.
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma            # modelo de dados (User, Event, Volunteer, EventVolunteer)
│   │   ├── migrations/              # migration inicial (SQL versionado)
│   │   └── seed.js                  # dados fictícios
│   ├── database/script.sql          # script MySQL puro (alternativa ao Prisma)
│   ├── src/
│   │   ├── config/                  # prisma.js, logger.js, swagger.js
│   │   ├── models/ services/ controllers/ routes/ middlewares/ utils/
│   │   ├── app.js                   # monta o Express (sem listen: facilita os testes)
│   │   └── server.js                # sobe o servidor
│   ├── tests/
│   │   ├── unit/                    # Jest
│   │   ├── integration/             # Jest + Supertest
│   │   ├── e2e/                     # Selenium
│   │   └── helpers/                 # mock do Prisma, fixtures, tokens
│   ├── scripts/api-check.js         # verificação das rotas contra a API real
│   ├── jest.config.js  jest.e2e.config.js  eslint.config.js  .prettierrc
│   └── .env.example
├── frontend/                        # aplicação React
├── docker-compose.yml               # MySQL opcional via Docker
├── tests.rest                       # exemplos de requisições (REST Client)
└── video.txt                        # link do vídeo explicativo
```

## Pré-requisitos

- Node.js 20 ou superior
- MySQL 8 em execução (ou Docker: `docker compose up -d` na raiz sobe um MySQL já configurado)
- Google Chrome (apenas para o teste E2E)

## Instalação e execução

### 1. Banco de dados

Suba o MySQL (instalado localmente ou `docker compose up -d`). O Prisma cria o banco `voluntariado` se ele não existir.

### 2. Back-end (porta 3000)

```bash
cd backend
cp .env.example .env        # ajuste a senha do MySQL em DATABASE_URL e o JWT_SECRET
npm install                 # instala as dependências e gera o Prisma Client
npx prisma migrate dev      # aplica a migration (cria as tabelas)
npm run prisma:seed         # popula com dados fictícios
npm run dev                 # ou: npm start
```

- API: http://localhost:3000
- Swagger: http://localhost:3000/docs

Comandos úteis do Prisma:

| Comando | O que faz |
| --- | --- |
| `npm run prisma:migrate` | Cria/aplica migrations em desenvolvimento (`prisma migrate dev`) |
| `npm run prisma:deploy` | Aplica as migrations existentes (produção/CI) |
| `npm run prisma:seed` | Executa o seed (pode ser repetido sem duplicar dados) |
| `npm run prisma:reset` | Recria o banco do zero: migrations + seed |
| `npm run prisma:studio` | Interface visual para ver os dados |

> **Alternativa sem Prisma:** `mysql -u root -p < backend/database/script.sql` cria as mesmas tabelas já com os dados. Use **um** dos dois caminhos por banco (não misture).

### 3. Front-end (porta 5173)

```bash
cd frontend
cp .env.example .env        # VITE_API_URL=http://localhost:3000
npm install
npm run dev
```

Acesse http://localhost:5173

## Usuários de teste (criados pelo seed)

| E-mail | Senha | Perfil | Pode fazer |
| --- | --- | --- | --- |
| admin@ifrs.edu.br | 123456 | admin | tudo: criar, editar e excluir eventos e voluntários; cancelar inscrições |
| user@ifrs.edu.br | 123456 | user | consultar e inscrever voluntários em eventos |

Novos usuários podem ser criados em `/register` (sempre com perfil `user`). As senhas são guardadas com hash **scrypt** (módulo `crypto` do Node, com salt aleatório).

## API

Todas as rotas, exceto `/auth/login` e `/auth/register`, exigem `Authorization: Bearer <token>`. O token JWT tem payload `{ email, role }` e expira em 1 hora.

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| POST | `/auth/login` | público | Autentica e devolve o token JWT |
| POST | `/auth/register` | público | Cadastra usuário comum |
| GET | `/dashboard` | autenticado | Resumo com totais de eventos e voluntários |
| GET | `/events` | autenticado | Lista eventos (com o total de inscritos em `enrolled`) |
| GET | `/events/:id` | autenticado | Busca um evento |
| POST | `/events` | **admin** | Cria evento |
| PUT | `/events/:id` | **admin** | Atualiza evento |
| DELETE | `/events/:id` | **admin** | Exclui evento |
| GET | `/events/:id/volunteers` | autenticado | Lista os inscritos no evento |
| POST | `/events/:id/volunteers` | autenticado | Inscreve voluntário (respeita `max_volunteers`) |
| DELETE | `/events/:id/volunteers/:volunteerId` | **admin** | Cancela a inscrição |
| GET | `/volunteers` | autenticado | Lista voluntários |
| GET | `/volunteers/:id` | autenticado | Busca um voluntário |
| POST | `/volunteers` | **admin** | Cria voluntário |
| PUT | `/volunteers/:id` | **admin** | Atualiza voluntário |
| DELETE | `/volunteers/:id` | **admin** | Exclui voluntário |

Códigos de erro: `400` dados inválidos · `401` sem token/credenciais inválidas · `403` sem permissão · `404` não encontrado · `409` conflito (e-mail repetido, evento lotado, voluntário já inscrito) · `500` erro interno (resposta genérica; detalhes só no log).

Documentação interativa no Swagger (`/docs`) e exemplos prontos em [`tests.rest`](./tests.rest) (extensão **REST Client** do VS Code).

## Regras de negócio (camada Service)

- Cada evento tem um limite de vagas (`max_volunteers`). Ao inscrever, o service confere o total de inscritos e responde `409 Evento lotado` quando o limite é atingido.
- Um voluntário não pode se inscrever duas vezes no mesmo evento (chave primária composta da tabela de inscrições; o erro `P2002` do Prisma é traduzido para `409`).
- Não é possível reduzir o limite de vagas abaixo do total de inscritos.
- Validação: título e local obrigatórios, data real `AAAA-MM-DD`, vagas inteiras maiores que zero, e-mails válidos, ids numéricos.

## Banco de dados e Prisma

Tabelas: `users`, `events`, `volunteers` e `event_volunteers` (relação N:N entre eventos e voluntários, com exclusão em cascata).

- **Schema:** `backend/prisma/schema.prisma`
- **Migration:** `backend/prisma/migrations/20261122000000_init/migration.sql`
- **Seed:** `backend/prisma/seed.js` – 2 usuários, 3 voluntários, 3 eventos e 2 inscrições.

Ao alterar o `schema.prisma`, gere uma nova migration com `npx prisma migrate dev --name descricao_da_mudanca`.

## Logs (Winston)

Cada registro é um objeto JSON com `timestamp`, `level`, `message` e metadados. Exemplo:

```json
{"level":"info","message":"HTTP request","method":"POST","url":"/events","status":201,"durationMs":12.4,"user":"admin@ifrs.edu.br","service":"voluntariado-api","timestamp":"2026-11-22T20:00:00.000Z"}
```

- **O que é registrado:** toda requisição HTTP (método, URL, status, duração, usuário), login com sucesso/falha, criação/edição/exclusão de eventos e voluntários, inscrições (inclusive recusadas por lotação) e erros inesperados com stack.
- **Níveis:** `info` (2xx/3xx), `warn` (4xx), `error` (5xx). Ajuste com `LOG_LEVEL` no `.env`.
- **Destinos:** console (legível em desenvolvimento, JSON em produção), `backend/logs/combined.log` (tudo) e `backend/logs/error.log` (só erros). Senhas nunca são registradas.
- Nos testes (`NODE_ENV=test`) o logger fica silencioso.

## Testes

Todos os comandos rodam dentro de `backend/`.

```bash
npm test                  # unitários + integração (não precisam de MySQL)
npm run test:unit         # só unitários
npm run test:integration  # só integração
npm run test:coverage     # com relatório de cobertura
npm run test:e2e          # E2E com Selenium (precisa do sistema rodando, ver abaixo)
npm run test:api          # verifica todas as rotas contra a API real (precisa de MySQL + API)
```

### Unitários (Jest) – `tests/unit`

Testam cada camada isolada, com dependências simuladas (`jest.mock`): hash de senha, validadores, `HttpError`, middlewares (`auth`, `errorHandler`, `requestLogger`), controllers (`auth`, `event`, `volunteer`, `dashboard`), services (`auth`, `event`, `volunteer`, `dashboard`), models (verificam as consultas enviadas ao Prisma e a conversão de datas/contagens) e a especificação Swagger. Cada arquivo cobre cenários de **sucesso e de erro**.

### Integração (Jest + Supertest) – `tests/integration`

Sobem o app Express completo (rotas → middlewares → controllers → services → models) e fazem requisições HTTP com o Supertest. Apenas o Prisma é substituído por um mock (`tests/helpers/prismaMock.js`), então os testes são rápidos e independentes do MySQL. Cobrem login (200/400/401), cadastro (201/400/409), rotas protegidas (401/403), CRUD de eventos e voluntários, regra de vagas (409 lotado / inscrição duplicada), 404, 400 e erro 500 sem vazamento de detalhes.

### E2E (Selenium) – `tests/e2e/login.e2e.test.js`

Automatiza o Chrome sobre o front-end real, cobrindo o **login**: login válido leva ao dashboard e grava o token; senha incorreta mostra a mensagem de erro; rota protegida redireciona para `/login`; logout encerra a sessão.

Pré-requisitos: MySQL com o seed aplicado, back-end em `:3000`, front-end em `:5173` e Chrome instalado (o Selenium Manager baixa o chromedriver sozinho na primeira execução).

```bash
# terminal 1 (backend):   npm run dev
# terminal 2 (frontend):  npm run dev
# terminal 3 (backend):
npm run test:e2e
```

Opções: `HEADED=true npm run test:e2e` mostra o navegador; `FRONTEND_URL=http://host:porta` troca o endereço do front-end.

## Qualidade de código

Em `backend/` e em `frontend/`:

```bash
npm run lint      # ESLint
npm run format    # Prettier (escreve)
```

No back-end há também `npm run format:check`. Os arquivos de teste seguem as mesmas regras (o ESLint reconhece os globais do Jest).

## Documentação do código

- **Swagger/OpenAPI** em `/docs` (anotações `@openapi` em `src/routes`), incluindo `GET /events`, `POST /events` e `POST /auth/login`, além de todas as demais rotas.
- **JSDoc** em funções, classes e parâmetros das camadas Model, Service e Controller (e em middlewares, utils e configs).

## Limitações conhecidas

- O token JWT fica no `localStorage` e é enviado em `Authorization: Bearer`, conforme o enunciado. Uma alternativa mais restritiva seria cookie `httpOnly`.
- A checagem de vagas não é transacional: duas inscrições simultâneas na última vaga poderiam passar ao mesmo tempo. A solução seria uma transação (`prisma.$transaction`) com verificação atômica.
- Os testes de integração usam o Prisma simulado (mock); a correção das consultas reais é verificada pelo `npm run test:api` e pelo teste E2E contra o MySQL.
- O E2E cobre apenas o fluxo de login, como pedido no enunciado.
