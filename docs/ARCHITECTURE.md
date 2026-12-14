# Arquitetura e Decisões Técnicas — GERAIF

Notas técnicas de referência sobre a estrutura, fluxo de dados e convenções adotadas na plataforma:

## Estrutura Geral e Roteamento
- **Rotas autenticadas:** todas as páginas da aplicação ficam em `src/routes/_authenticated/` e renderizam telas de domínio organizadas em `src/features/`.
- **Moldura e navegação:** o enquadramento do workspace pertence ao `AppShell` (`src/components/AppShell.tsx`) e aos tokens semânticos de CSS (`src/styles.css`). Os modos expandido e recolhido reutilizam o mesmo registro `NAV` para evitar divergência de rotas e estados ativos.
- **Loading inicial:** o `PageLoadGate` do `AppShell` exibe skeletons até que as consultas iniciais terminem, evitando que valores simulados pisquem antes dos dados reais.
- **Estilo sem bordas:** regras centralizadas no CSS global preservam traços de gráficos e foco de teclado.

## Autenticação e Permissões
- **Níveis de acesso:** os papéis ficam em `user_roles` (`admin`, `operador`, `analista`, `observador`), são mapeados no cliente em `src/lib/auth.tsx` e revalidados no servidor em `src/lib/users.functions.ts`.
- **Persistência de sessão:** gerenciada pelo cliente Supabase; a tela de login não armazena credenciais ou e-mails separadamente, e sua animação inicial respeita `prefers-reduced-motion`.

## Telemetria, Agregação e Fallback
- **Origens independentes:** cada fonte de dados possui sua própria rota de ingestão e tabelas (estação meteorológica separada dos inversores), permitindo evoluir uma sem quebrar a outra.
- **Fallback simulado:** dados padrão/simulados ficam em `src/data/simulatedData.ts` e são usados apenas quando a data consultada ainda não possui leituras reais (`getPlantRealDay` / `usePlantRealDay`).
- **Blocos de 15 minutos:** leituras AC/DC dos inversores são agregadas no servidor em intervalos de 15 minutos (`average15`/`slot15` em `src/lib/inverter.functions.ts`) alinhados à estação meteorológica, garantindo uma base temporal única sem interpolação.
- **Consultas por período:**
  - `Inversores` e `Strings PV` exibem curvas de 15 min no modo **Dia** e grandezas acumuladas (energia, yield, desbalanço) em períodos maiores via `PeriodViews`.
  - Agregados multi-dia AC/DC e meteorológicos usam funções SQL com *invoker-rights* (`inverter_ac_period`, `inverter_dc_period`, `weather_period_summary`, `quality_gaps_outliers`) para manter desempenho em visões de mês, ano e histórico completo.
  - Parâmetros de consulta da meteorologia (período, data, página e aba) vivem nos search params da rota para permitir compartilhamento e navegação pelo histórico do navegador.
- **Seletores temporais e métricas:** seletores de data delegam ao `DatePeriodSelector` (`PeriodPicker` apenas adapta nomes legados). Explicações de métricas ficam em um registro compartilhado (`src/lib/metric-descriptions.ts`), e a seleção de usina/informações gerais fica isolada em `PlantSelector`.
- **Previsão do tempo:** a previsão online é compartilhada entre Visão Geral e Meteorologia via `WeatherForecast`, independente da seleção histórica da estação.
- **Padrão de gráficos e insights:** eixos X usam helpers de `src/lib/date-format.ts` (`hourTicks` a cada 2h para curvas de 15 min; `axisDate`/`axisInterval` em `dd/mm` para barras diárias). Insights automáticos da Visão Geral são gerados pela função pura `buildInsights` (`src/lib/overview-insights.ts`).

## Qualidade de Dados e Relatórios
- **Integridade meteorológica:** contagens de recebimento usam registros não nulos sem filtro de luz solar, mantendo medições noturnas e valores `0` válidos separados das estatísticas diurnas.
- **Agrupamento MPPT e lacunas:** leituras de strings são agrupadas por MPPT (`MPPT n → PV 3n-2..3n` via `mpptStrings`), enquanto lacunas e outliers vêm de `quality_gaps_outliers` retornando todas as lacunas sem truncamento por limite global.
- **Relatórios:** organizados em cinco temas com período independente e estrutura compartilhada `ReportData` para pré-visualização e exportação em CSV, XLSX e PDF (`src/lib/reports.ts`, `src/lib/report-export.ts`, `src/lib/report-gaps.ts`).
