# Refinamento GERAif
- [x] Revisar lacunas de todas as durações nos relatórios e alinhar colunas na pré-visualização e exportações.
- [x] Conferir todas as durações de lacunas na pré-visualização e exportações do relatório de qualidade.
- [x] Incluir todas as variáveis meteorológicas no relatório e conferir as exportações.
- [x] Retornar todas as lacunas e conferir rolagem acima de cinco gaps.
- [x] Simplificar o cartão de leituras AC, posicioná-lo à esquerda e reduzir a área de destaque.
- [x] Adicionar Dia/Semana/Mês/Ano/Todos às leituras dos inversores e registros por origem.
- [x] Exibir cartão por PV com leitura recebida, destaque ao interagir e validar histórico real.
- [x] Corrigir integridade meteorológica em todos os períodos e conferir a disponibilidade dos sensores na Meteorologia.
- [x] Preencher a primeira tela de entrada e posicionar a descrição abaixo do título de Sobre o GERAIF; validar em computador e celular.
## Meteorologia real
- [x] Conectar consultas autenticadas, médias por período e leituras completas paginadas.
- [x] Atualizar Meteorologia com Dia/Mês/Ano/Todos e Inspecionar mais.
- [x] Validar cálculos e fluxo com leituras reais.

- [x] Padronizar datas com Todos e seleção de mês funcional.
- [x] Ajustar previsão, indicadores, unidades e rolagem das tabelas.
- [x] Incluir Leitura de Resultados na Eficiência.
- [x] Remover página comparativa e colorir ícones de navegação.
- [x] Atualizar logo/favicon, textos e login com descrição abaixo.
- [x] Validar controles, páginas e testes.
Relatórios reais e integração PostgreSQL aguardam o banco de dados da equipe.

## Usina e Strings PV
- [x] Atualizar nome e popup dos dados gerais da usina; remover o ícone da usina por pedido; ícone em Configurações.
- [x] Melhorar contraste e legenda de cores do Heatmap e validar.

## Identidade — texto somente
- [x] Ajustar lettering compartilhado sem alterar o símbolo original.
- [x] Trocar frase do login e remover descrição do rodapé.
- [x] Verificar apresentação e testes.

## Visão Geral
- [x] Separar Potência AC e Irradiância GHI em dois gráficos com escalas próprias; arredondar Yf/Yr.

## Layout — rodada 2
- [x] Status do datalogger e sincronização no cabeçalho.
- [x] Página Metas (meta vs realizado) em Análise.
- [x] Cursor sincronizado entre gráficos da mesma tela.
- [x] Indicadores de tendência nos cartões da Visão Geral.
- [x] Filtros rápidos por tags em Alarmes e Dados e Qualidade.

## Ingestão da estação meteorológica
- [x] Tabela weather_readings com 60 campos, deduplicação e horário de Brasília calculado.
- [x] Processador do TXT: negativo vira sem dado, zero vale; radiação líquida negativa à noite é válida.
- [x] Entrada HTTPS com token (a ponte FTP externa envia o arquivo; FTP direto não é possível daqui).
- [x] Ponte FTP→HTTPS via GitHub Actions entregue (falta a equipe configurar os segredos e publicar o app).

## Futuro — dados dos inversores
- [ ] Ingestão dos 4 inversores, vinda de outra fonte (formato e local ainda não definidos; nada a implementar agora).

