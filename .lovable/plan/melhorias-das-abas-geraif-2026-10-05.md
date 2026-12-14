# Melhorias das abas GERAif

- Preservar Visão Geral, Análise Comparativa, Dados e Qualidade, Datalogger e Relatórios.
- Desempenho: mover a explicação de PR para uma dica ao passar o mouse e atualizar indicadores, gráficos e histórico por dia, mês ou ano selecionado.
- Meteorologia: remover pressão duplicada e atualizar leituras e gráficos conforme o período.
- Eficiência energética: escolher o período atual e o período de referência por dia, mês ou ano.
- Inversores: adicionar seta de expansão. Medições elétricas: incluir totais da usina, sem somar tensões nem apresentar uma medição de rede inexistente.
- Alarmes: apresentar datas completas de início e fim.
- Criar Contribuições ambientais entre Eventos e Relatórios, com energia renovável, CO₂ evitado e equivalências estimadas em carvão, árvores e deslocamento. Exibir fatores e deixar claro que são estimativas, não árvores efetivamente plantadas.
- Adicionar os ícones solicitados e um seletor com a usina atual, preparado visualmente para a futura instalação.
- Corrigir a sobreposição do menu do usuário e reduzir atrasos e animações de entrada na navegação.

## Detalhes técnicos
- Manter dados simulados e a autenticação existente; não criar contas de teste ou alterar permissões.
- Compartilhar seleção temporal e agregações determinísticas entre as telas, mantendo o formato de dados compatível com a futura integração PostgreSQL.
- Usar componentes existentes e menu com portal para evitar sobreposição.
- Verificar interações com a sessão disponível e testes direcionados; identificar limitações que dependam dos dados reais.