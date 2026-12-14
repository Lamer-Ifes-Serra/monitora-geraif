# Usar os dados reais (inversores de 19 a 25/10 e estação) nas outras páginas

Algumas páginas já usam dados reais: Visão Geral, Medições Elétricas, Inversores, Strings PV, Desempenho e Meteorologia. Mudam só as páginas que ainda mostram exemplos. Datas sem medição continuam com exemplos, como hoje.

## Mudanças propostas (aprove item por item, se quiser)

1. **Eficiência Energética**: PR, Yf, Yr, energia e fator de capacidade dos dias 19 a 25/10 passam a vir das medições. A comparação "período atual x referência" também usa esses dados. A abertura da página muda para outubro/2026.
2. **Contribuições Ambientais**: energia renovável, CO₂ evitado e as comparações (carvão, árvores, deslocamento) passam a ser calculadas com a energia real. Os fatores de conversão não mudam.
3. **Metas (Meta vs Realizado)**: o "Realizado" de outubro/2026 passa a usar a energia medida. A meta continua a mesma.
4. **Modelo Esperado**: no dia 21/10, a geração esperada passa a ser calculada com a irradiância e a temperatura reais da estação. Ela aparece ao lado da potência real, com a diferença entre as duas. Nos outros dias continua o exemplo.
5. **Dados e Qualidade**: entra a disponibilidade real das leituras de inversores e strings (leituras recebidas x esperadas a cada 5 min). Também aparecem as strings sem dados (por exemplo, todas do INV04) e a PV9 com possível anomalia. A integridade da estação continua igual.
6. **Relatórios**: a exportação de um dia (CSV) passa a trazer potência, energia e meteorologia reais de 21/10. Os outros dias seguem com exemplos.
7. **Status do Datalogger** (no topo da tela): passa a mostrar o horário da última leitura real da estação e dos inversores, em vez de um valor fixo.

## O que não muda (falta informação)
- **Alarmes/Ocorrências e Comunicação do Datalogger**: as planilhas não trazem alarmes nem estados. Seguem com exemplos até a API chegar.
- **Disponibilidade técnica** (no Desempenho): continua "—", pelo mesmo motivo.
- **Visões Ano e Todos** das páginas de energia: só existem 7 dias reais. Por isso, esses meses entram como dado real e o restante continua com exemplos. Também vamos indicar quais meses têm dados reais.

## Detalhes técnicos
- Usar `getPlantDailyRange` e `getPlantRealDay`, que já existem. Criar um auxiliar comum para misturar a série diária real com a simulada por data, mantendo o mesmo formato de dados.
- Modelo esperado: P = kWp × GHI/1000 × (1 + γ(Tcel − 25)), com Tcel estimada a partir da temperatura ambiente e da GHI. Os parâmetros ficam em um único lugar.
- Disponibilidade das leituras calculada no servidor, com contagem por inversor e por canal.
- Adicionar testes para o cálculo do CO₂ com energia real e para a regra de misturar dados reais e simulados.
