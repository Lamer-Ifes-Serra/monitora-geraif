# GERAIF — Photovoltaic Monitoring Platform

[Português (PT-BR)](README.pt-BR.md)

Web application developed for energy, meteorological, and operational monitoring of the photovoltaic plant in the Scientific Initiation research project (LAMER / GERA — IFES Campus Serra). The platform consolidates inverter generation data, PV strings, weather station observations, efficiency analysis, data quality checks, and report generation.

---

## Configured Plant Specifications

Default configuration defined in [`src/components/PlantSelector.tsx`](src/components/PlantSelector.tsx) (**Usina 119Kw 1**):

| Parameter | Specification |
| :--- | :--- |
| **Installed DC Power** | 140.25 kWp |
| **Nominal AC Power** | 119 kW |
| **Photovoltaic Modules** | 425 units |
| **Module Nominal Power** | 330 Wp |
| **Inverters** | 4 units |

---

## Tech Stack

- **Frontend & SSR:** React 19, TypeScript 5.8, TanStack Start, TanStack Router (file-based routing in `src/routes/`), TanStack React Query, Vite 8 (`@lovable.dev/vite-tanstack-config`), and Nitro.
- **UI & Charts:** Tailwind CSS v4, Radix UI (base components in `src/components/ui/`), Lucide React, Recharts, and `write-excel-file`.
- **Backend, Database & Auth:** Supabase (PostgreSQL, Auth, and Row-Level Security), TanStack Start server functions, and SQL migrations in `drizzle/migrations/` and `supabase/migrations/`.
- **Quality & Testing:** Vitest, Testing Library (`@testing-library/react`, `@testing-library/jest-dom`), `jsdom`, ESLint, and Prettier.

---

## Application Modules & Routes

Authenticated routes live under `src/routes/_authenticated/` and render domain screens from `src/features/`:

- **Public / Authentication**
  - `/auth` — Sign-in, password recovery, and initial administrator setup.
  - `/reset-password` — Password reset flow.
- **Overview**
  - `/visao-geral` — Consolidated dashboard with generation, irradiance, trend indicators, weather forecast, and automated insights.
- **Monitoring**
  - `/monitoramento/desempenho` — Plant performance (energy, specific yield, Performance Ratio).
  - `/monitoramento/inversores` — 15-minute daily curves and period aggregates across the 4 inverters.
  - `/monitoramento/strings` — PV string monitoring and MPPT voltages.
  - `/monitoramento/meteorologia` — Weather station telemetry, wind rose, period summaries, and paginated observations.
  - `/monitoramento/medicoes` — Detailed AC/DC electrical measurements.
- **Analysis**
  - `/analise/eficiencia` — Measured vs. expected energy comparison.
  - `/analise/metas` — Monthly and annual generation targets (`src/lib/goals.ts`).
  - `/analise/qualidade` — Receipt integrity by source (weather station and inverters), MPPT grouping, communication gaps, and outliers.
- **Events**
  - `/eventos/alarmes` — Alarms and occurrences with tag-based quick filters.
  - `/eventos/datalogger` — Datalogger communication and synchronization status.
- **Environmental Contributions & Reports**
  - `/contribuicoes-ambientais` — Environmental equivalency indicators.
  - `/relatorios` — Preview and export (CSV with `;` separator and comma decimals, XLSX, and PDF) across 5 report themes:
    1. `geracao` — Generation & Performance
    2. `eletrico` — Electrical Measurements
    3. `meteorologia` — Solar Resource & Meteorology
    4. `eficiencia` — Energy Efficiency
    5. `qualidade` — Data Quality
- **Settings**
  - `/configuracoes` — System settings and user/role management.

---

## Access Control (RBAC)

Operation levels are stored in `user_roles`, mapped on the client in [`src/lib/auth.tsx`](src/lib/auth.tsx), and enforced server-side in [`src/lib/users.functions.ts`](src/lib/users.functions.ts):

| Role | Description | Permissions |
| :--- | :--- | :--- |
| `admin` (Administrator) | Full system access | `view`, `ack_alarms`, `export`, `configure`, `manage_users` |
| `operador` (Operator) | Monitors plant, handles alarms, and exports data | `view`, `ack_alarms`, `export` |
| `analista` (Analyst) | Views analytics and exports data | `view`, `export` |
| `observador` (Observer) | Read-only access to metrics and charts | `view` |

---

## Database & Telemetry Ingestion

### Main Tables and SQL Functions

Defined in [`src/integrations/supabase/types.ts`](src/integrations/supabase/types.ts) and SQL migrations:

- **Tables:** `weather_readings`, `inverter_readings`, `inverter_dc_readings`, `inverter_daily`, `profiles`, `user_roles`.
- **SQL Functions / RPCs:** `weather_period_summary`, `weather_period_series`, `weather_daily_quality`, `inverter_ac_period`, `inverter_dc_period`, `inverter_dc_elec_daily`, `inverter_ops_daily`, `inverter_coverage_period`, `quality_gaps_outliers`, `quality_source_counts`, `has_role`.

### Weather Station Ingestion

[`src/routes/api/public/weather/ingest.ts`](src/routes/api/public/weather/ingest.ts) exposes an HTTPS endpoint for the external bridge reading TXT files from the datalogger via FTP:

- `GET /api/public/weather/ingest` — Returns `last_reading_at` and `last_file` for incremental synchronization.
- `POST /api/public/weather/ingest` — Accepts 60-field comma-separated TXT payloads (station, frequency, UTC date/time, and 56 measurements) as `text/plain` or JSON (`{ "content", "filename" }`).
- **Authentication:** `x-ingest-token: <WEATHER_INGEST_TOKEN>` header (or `Authorization: Bearer <token>`).
- **Sensor Parsing Rules** ([`src/lib/weather-ingest.ts`](src/lib/weather-ingest.ts)): negative values are stored as `NULL` (missing data); `0` is valid; exception for nighttime negative net radiation (`net_rad`), which is preserved as valid longwave balance.

### Inverter Data & Simulation Fallback

Real AC/DC inverter readings are aggregated server-side into 15-minute blocks aligned with the weather station. When no real readings exist for a selected date, the app falls back to simulated data from [`src/data/simulatedData.ts`](src/data/simulatedData.ts).

---

## Project Structure

```text
├── docs/
│   └── ARCHITECTURE.md      # Technical architecture notes and data-flow conventions
├── drizzle/
│   └── migrations/          # Versioned SQL migrations (weather, inverters, and data quality)
├── public/                  # Static assets (favicon, robots.txt)
├── scripts/
│   └── importar-lovable.ps1 # Syncs future Lovable .zip exports while preserving repo docs
├── src/
│   ├── assets/              # GERAIF logos and sign-in imagery
│   ├── components/          # AppShell, plant/period selectors, tooltips, charts, and base UI
│   ├── data/                # Simulated datasets and historical fallback
│   ├── features/            # Domain screens (overview, monitoring, analysis, events, reports, settings)
│   ├── hooks/               # Custom hooks (mobile detection, wheel zoom)
│   ├── integrations/        # Supabase browser/server clients, auth middleware, and generated types
│   ├── lib/                 # Business logic, efficiency/goal calculations, exports, and server functions
│   ├── routes/              # TanStack Start routes (public, _authenticated, and ingest API)
│   └── test/                # Unit and routing test suite (Vitest)
├── supabase/
│   ├── config.toml          # Supabase project ID
│   └── migrations/          # Additional Supabase migrations
├── drizzle.config.ts        # Drizzle Kit configuration (PostgreSQL)
├── package.json             # Dependencies and scripts
├── vite.config.ts           # Vite + TanStack Start configuration
└── vitest.config.ts         # Vitest configuration
```

---

## Running Locally

### Prerequisites

- Node.js (LTS recommended) and `npm` (or `bun`).

### Environment Variables

Configure a `.env` file at the repository root with your Supabase client variables:

```env
VITE_SUPABASE_PROJECT_ID="<your-project-id>"
VITE_SUPABASE_URL="<your-supabase-url>"
VITE_SUPABASE_PUBLISHABLE_KEY="<your-publishable-key>"
```

Server-side admin/ingestion routes and Drizzle migrations also require:

- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (used in `src/integrations/supabase/client.server.ts`)
- `WEATHER_INGEST_TOKEN` (used in `src/routes/api/public/weather/ingest.ts`)
- `LOVABLE_DB_MIGRATION_URL` (used in `drizzle.config.ts`)

### Installation & Scripts

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run test suite
npm test

# Lint and format
npm run lint
npm run format

# Build for production and preview locally
npm run build
npm run preview
```
