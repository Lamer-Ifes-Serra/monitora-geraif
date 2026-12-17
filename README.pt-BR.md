# GERAIF — Plataforma de Monitoramento Fotovoltaico

[English](README.md)

Aplicação web desenvolvida para o monitoramento energético, meteorológico e operacional da usina fotovoltaica do projeto de Iniciação Científica (LAMER / GERA — IFES Campus Serra). A plataforma consolida dados de geração dos inversores, strings PV, estação meteorológica, análise de eficiência, qualidade de dados e geração de relatórios.

---

## Especificações da Usina Configurada

Configuração padrão cadastrada em [`src/components/PlantSelector.tsx`](src/components/PlantSelector.tsx) (**Usina 119Kw 1**):

| Parâmetro | Especificação |
| :--- | :--- |
| **Potência DC instalada** | 140,25 kWp |
| **Potência AC nominal** | 119 kW |
| **Módulos fotovoltaicos** | 425 unidades |
| **Potência nominal por módulo** | 330 Wp |
| **Inversores** | 4 unidades |

---

## Stack Tecnológica

- **Frontend e SSR:** React 19, TypeScript 5.8, TanStack Start, TanStack Router (roteamento baseado em arquivos em `src/routes/`), TanStack React Query, Vite 8 (`@lovable.dev/vite-tanstack-config`) e Nitro.
- **Interface e Gráficos:** Tailwind CSS v4, Radix UI (componentes base em `src/components/ui/`), Lucide React, Recharts e `write-excel-file`.
- **Backend, Banco de Dados e Autenticação:** Supabase (PostgreSQL, Auth e Row-Level Security), server functions do TanStack Start, além de migrações SQL em `drizzle/migrations/` e `supabase/migrations/`.
- **Qualidade e Testes:** Vitest, Testing Library (`@testing-library/react`, `@testing-library/jest-dom`), `jsdom`, ESLint e Prettier.

---

## Módulos e Rotas da Aplicação

As rotas autenticadas ficam em `src/routes/_authenticated/` e consomem os módulos de tela em `src/features/`:

- **Públicas / Autenticação**
  - `/auth` — Login, recuperação de senha e configuração inicial do primeiro administrador.
  - `/reset-password` — Redefinição de senha.
- **Visão Geral**
  - `/visao-geral` — Painel consolidado com geração, irradiância, indicadores de tendência, previsão do tempo e insights automáticos.
- **Monitoramento**
  - `/monitoramento/desempenho` — Desempenho da usina (energia, yield, Performance Ratio).
  - `/monitoramento/inversores` — Curvas em blocos de 15 min (visão diária) e acumulados por período para os 4 inversores.
  - `/monitoramento/strings` — Monitoramento de strings PV e tensões por MPPT.
  - `/monitoramento/meteorologia` — Dados da estação meteorológica, rosa dos ventos, médias por período e leituras paginadas.
  - `/monitoramento/medicoes` — Medições elétricas AC/DC detalhadas.
- **Análise**
  - `/analise/eficiencia` — Comparação entre energia medida e esperada.
  - `/analise/metas` — Acompanhamento de metas mensais/anuais (`src/lib/goals.ts`).
  - `/analise/qualidade` — Integridade de recebimento por origem (estação e inversores), agrupamento por MPPT, lacunas de comunicação e outliers.
- **Eventos**
  - `/eventos/alarmes` — Alarmes e ocorrências com filtros por tags.
  - `/eventos/datalogger` — Status de comunicação e sincronização do datalogger.
- **Contribuições Ambientais e Relatórios**
  - `/contribuicoes-ambientais` — Indicadores ambientais equivalentes.
  - `/relatorios` — Pré-visualização e exportação (CSV com `;` e vírgula decimal, XLSX e PDF) em 5 temas:
    1. `geracao` — Geração e Desempenho
    2. `eletrico` — Medições Elétricas
    3. `meteorologia` — Recurso Solar e Meteorologia
    4. `eficiencia` — Eficiência Energética
    5. `qualidade` — Qualidade dos Dados
- **Configurações**
  - `/configuracoes` — Parâmetros do sistema e gestão de usuários/perfis.

---

## Controle de Acesso (RBAC)

Os níveis de operação ficam na tabela `user_roles`, são mapeados no cliente em [`src/lib/auth.tsx`](src/lib/auth.tsx) e revalidados no servidor em [`src/lib/users.functions.ts`](src/lib/users.functions.ts):

| Perfil | Descrição | Permissões |
| :--- | :--- | :--- |
| `admin` (Administrador) | Acesso total ao sistema | `view`, `ack_alarms`, `export`, `configure`, `manage_users` |
| `operador` (Operador) | Monitora, trata alarmes e exporta dados | `view`, `ack_alarms`, `export` |
| `analista` (Analista) | Visualiza análises e exporta dados | `view`, `export` |
| `observador` (Observador) | Somente leitura de métricas e gráficos | `view` |

---

## Banco de Dados e Ingestão de Telemetria

### Tabelas e Funções SQL Principais

Definidas em [`src/integrations/supabase/types.ts`](src/integrations/supabase/types.ts) e nas migrações SQL:

- **Tabelas:** `weather_readings`, `inverter_readings`, `inverter_dc_readings`, `inverter_daily`, `profiles`, `user_roles`.
- **Funções SQL / RPCs:** `weather_period_summary`, `weather_period_series`, `weather_daily_quality`, `inverter_ac_period`, `inverter_dc_period`, `inverter_dc_elec_daily`, `inverter_ops_daily`, `inverter_coverage_period`, `quality_gaps_outliers`, `quality_source_counts`, `has_role`.

### Ingestão da Estação Meteorológica

A rota [`src/routes/api/public/weather/ingest.ts`](src/routes/api/public/weather/ingest.ts) expõe um endpoint HTTPS para a ponte externa que lê os arquivos TXT do datalogger via FTP:

- `GET /api/public/weather/ingest` — Retorna `last_reading_at` e `last_file` para sincronização incremental.
- `POST /api/public/weather/ingest` — Recebe o conteúdo TXT (60 campos separados por vírgula: estação, frequência, data/hora UTC e 56 variáveis de medição) no formato `text/plain` ou JSON (`{ "content", "filename" }`).
- **Autenticação:** cabeçalho `x-ingest-token: <WEATHER_INGEST_TOKEN>` (ou `Authorization: Bearer <token>`).
- **Regras de tratamento** ([`src/lib/weather-ingest.ts`](src/lib/weather-ingest.ts)): valores negativos são armazenados como `NULL` (sem dado); `0` é considerado válido; exceção para radiação líquida (`net_rad`) negativa no período noturno, que é preservada por representar balanço de onda longa.

### Dados dos Inversores e Simulação

As leituras reais AC/DC dos inversores são agregadas no servidor em blocos de 15 minutos alinhados à estação meteorológica. Quando não há medições reais para uma data selecionada, a aplicação utiliza dados simulados de [`src/data/simulatedData.ts`](src/data/simulatedData.ts) como fallback.

---

## Estrutura do Projeto

```text
├── docs/
│   └── ARCHITECTURE.md      # Notas de arquitetura técnica e convenções de fluxo de dados
├── drizzle/
│   └── migrations/          # Migrações SQL versionadas (schema meteorológico, inversores e qualidade)
├── public/                  # Arquivos estáticos (favicon, robots.txt)
├── scripts/
│   └── importar-lovable.ps1 # Importa novos .zip do Lovable preservando READMEs e docs
├── src/
│   ├── assets/              # Logotipos GERAIF e imagem da tela de entrada
│   ├── components/          # AppShell, seletor de usina/período, tooltips, gráficos e UI base
│   ├── data/                # Dados simulados e histórico de fallback
│   ├── features/            # Telas por domínio (overview, monitoring, analysis, events, reports, settings)
│   ├── hooks/               # Hooks customizados (responsividade, zoom)
│   ├── integrations/        # Clientes Supabase (browser/server), middleware de auth e tipos gerados
│   ├── lib/                 # Regras de negócio, cálculos de eficiência/metas, exportação e server functions
│   ├── routes/              # Rotas TanStack Start (públicas, _authenticated e API de ingestão)
│   └── test/                # Suíte de testes unitários e de roteamento (Vitest)
├── supabase/
│   ├── config.toml          # ID do projeto Supabase
│   └── migrations/          # Migrações adicionais do Supabase
├── drizzle.config.ts        # Configuração do Drizzle Kit (PostgreSQL)
├── package.json             # Dependências e scripts
├── vite.config.ts           # Configuração do Vite + TanStack Start
└── vitest.config.ts         # Configuração dos testes
```

---

## Como Executar Localmente

### Pré-requisitos

- Node.js (recomendado LTS) e `npm` (ou `bun`).

### Variáveis de Ambiente

Configure um arquivo `.env` na raiz do projeto com as variáveis do Supabase:

```env
VITE_SUPABASE_PROJECT_ID="<seu-project-id>"
VITE_SUPABASE_URL="<sua-supabase-url>"
VITE_SUPABASE_PUBLISHABLE_KEY="<sua-publishable-key>"
```

Para rotas administrativas/ingestão no servidor e migrações via Drizzle, também são utilizadas no ambiente do servidor:

- `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` (usadas em `src/integrations/supabase/client.server.ts`)
- `WEATHER_INGEST_TOKEN` (usada em `src/routes/api/public/weather/ingest.ts`)
- `LOVABLE_DB_MIGRATION_URL` (usada em `drizzle.config.ts`)

### Instalação e Scripts

```bash
# Instalar dependências
npm install

# Rodar em modo de desenvolvimento
npm run dev

# Executar suíte de testes
npm test

# Verificar lint e formatação
npm run lint
npm run format

# Gerar build de produção e visualizar localmente
npm run build
npm run preview
```
