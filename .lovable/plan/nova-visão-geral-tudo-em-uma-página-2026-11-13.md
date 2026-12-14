# Nova Visão Geral — tudo em uma página

Mantém a estrutura atual (seletor de período + previsão no topo, operação em tempo real e histórico pelo período escolhido) e acrescenta faixas por tema, cada uma com uma pequena análise em texto. Sem links "Ver detalhes".

## Estrutura (de cima para baixo)

1. **Topo** (como hoje): seletor de período, previsão do tempo.
2. **Cartões principais** (como hoje): Energia, Potência pico, GHI pico, Temp. módulo, PR, Disponibilidade, com indicadores de crescimento.
3. **Análise rápida do período** (novo): 2 a 4 frases automáticas, por exemplo:
   - "PR de 84,3%, acima da meta de 80%."
   - "Geração 12% acima do esperado pelo clima."
   - "INV04 gerou 40% abaixo da média dos demais."
   - "Sensores com 98% das leituras válidas."
4. **Operação** (como hoje): gráficos de Potência AC e Irradiância GHI.
5. **Desempenho e Metas**: PR, Yield final, Yield de referência, Fator de capacidade; mini gráfico Realizado x Meta x Esperado pelo clima.
6. **Inversores e Strings**: status dos 4 inversores (pico, energia, situação), ranking de geração no período e lista curta de strings com possível anomalia (ex.: PV9).
7. **Meteorologia e Qualidade dos dados**: condição atual (temperatura, umidade, vento, chuva acumulada), integridade dos sensores e situação do datalogger (última leitura recebida).
8. **Ambiental e Eficiência**: CO₂ evitado, árvores equivalentes e variação contra o período de referência.

Cada faixa funciona em todos os períodos (Dia, Semana, Mês, Ano, Todos) e segue os padrões já existentes de gráficos, cores, casas decimais e kWh/MWh.

## Detalhes técnicos

- Reaproveitar dados já existentes: `usePlantRealDay`, `getPlantDailyRange`, `getInverterPeriod`/`getInverterDcPeriod`, resumo meteorológico (`weather_period_summary`), `goals.ts` (`climateExpected`), cálculos ambientais e `getInverterCoverage`/`getLatestReadings`.
- Dividir `Overview.tsx` em seções em `src/features/overview/` (PerformanceBand, InvertersBand, WeatherQualityBand, EnvironmentBand, QuickAnalysis).
- Análise rápida: função pura `buildInsights(dados)` com limiares fixos, coberta por teste.
- Consultas em paralelo e com cache para a página não ficar lenta.
- Onde não houver medição real, mostrar "—", como já é feito.
