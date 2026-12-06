# Rodada 1

- **Nome:** Rodada 1, perfil: servidor experiente do setor de protocolo
- **Data do teste:** 05/12/2026
- **Ambiente:** sistema publicado (https://sistema-protocolo-tramitacao.onrender.com), conta testador, Chromium, tela 1280x800

## O que testou e funcionou
- Tela de entrada: usuário e senha com Enter no campo Senha abrem o painel "Documentos em Protocolo Geral (PROT)" com a mensagem "Bem-vindo(a), Testador." (02).
- Tela Protocolar: envio com Enter no campo Assunto gera o número no formato ano/sequencial e exibe "Documento protocolado com o número 2026/00015." (03); o histórico mostra "Entrada | PROT | Entrada do documento no setor de protocolo.". O mesmo ocorreu com 2026/00019 (27).
- Tramitação para SEFIN com despacho (botão "Tramitar"): mensagem "Documento enviado ao setor de destino.", histórico com a linha PROT → SEFIN, setor atual "Secretaria de Finanças (SEFIN)" e documento fora do painel do Protocolo Geral (2026/00015 original: 05, 06; 2026/00019: 28, 29).
- Consulta por número e por nome do interessado do documento 2026/00019: o documento aparece nas duas buscas e abre com o histórico completo (Entrada → PROT; PROT → SEFIN) (30 a 33).
- Arquivamento de 2026/00015 (Ofício, Joaquim Pereira Lobo): caixa de confirmação "Arquivar o documento 2026/00015? Depois de arquivado, ele não poderá ser tramitado.", situação "Arquivado", mensagens "Documento arquivado. A tramitação foi encerrada." e "Documento arquivado. Não pode mais ser tramitado."; o formulário de tramitação e o botão de arquivar deixam de ser exibidos (12).
- Novo interessado com CPF 111.111.111-11: cadastro recusado com a mensagem "CPF inválido. Confira os números digitados."; o nome não aparece na lista de Interessados (13, 14, 26).
- Três registros seguidos (Enter no campo Assunto): 2026/00016, 2026/00017 e 2026/00018, consecutivos e sem repetição entre si, todos listados no painel (15 a 18).
- Setores: inclusão do setor TMPR1 ("Setor incluído."), alteração do nome ("Setor alterado.") e exclusão com confirmação "Excluir o setor TMPR1? Esta ação não pode ser desfeita." ("Setor excluído.") (19 a 21).

## O que testou e não funcionou, e o que deve ser corrigido
1. **Consulta por número – erro interno.** Onde: tela Consulta, campo "Número de protocolo". O que foi feito: digitado "2026/00015" (documento recém-enviado a SEFIN) e pressionado Enter, por volta de 22:08:49. O que ocorreu: a página exibiu somente "Internal Server Error – The server encountered an internal error and was unable to complete your request. Either the server is overloaded or there is an error in the application.", sem menu nem forma de voltar (07). O que se esperava: a lista com o documento 2026/00015. Nas consultas por número feitas depois (22:11 e 22:13) o erro não se repetiu. Correção sugerida: identificar a causa do erro nos registros do servidor nesse horário e exibir uma página de erro própria do sistema, em português, com o menu e um caminho de volta.
2. **Documento registrado e tramitado desapareceu e seu número foi reutilizado.** Onde: Painel, Consulta e Protocolar. O que foi feito: após o erro do item 1, nova entrada no sistema e consulta do documento 2026/00015 (Requerimento, Helena Castro Viana, enviado a SEFIN às 22:08). O que ocorreu: a consulta por número retornou "Nenhum documento encontrado." (09); a consulta por "Helena Castro Viana" listou apenas 2026/00012 e 2026/00001 (10). Em seguida, o registro da tarefa 5 recebeu de novo o número 2026/00015, para outro documento (Ofício, Joaquim Pereira Lobo), no mesmo endereço interno /documentos/19 (11); a consulta posterior de 2026/00015 traz apenas o Ofício arquivado (23, 24). O que se esperava: o documento e sua tramitação permanecem gravados e cada número de protocolo é atribuído a um único documento. Correção sugerida: garantir que os dados gravados persistam após reinício ou falha do servidor (banco de dados persistente) e que a numeração nunca reutilize um número já entregue ao cidadão.
3. **Campo CPF exibido com valor alterado após a recusa.** Onde: tela Novo interessado. O que foi feito: digitado "111.111.111-11" (o campo exibia exatamente esse valor antes do envio, 25) e pressionado Enter. O que ocorreu: a página voltou com a mensagem de CPF inválido e o campo "CPF ou CNPJ" preenchido com "11.1.1.11./111--11", valor diferente do digitado (13, 26). O que se esperava: o campo mantém o valor digitado para correção. Correção sugerida: devolver ao campo o valor original (ou apenas os dígitos formatados corretamente) ao reexibir o formulário com erro.

## Funcionalidade não testada
- Receber, tramitar ou arquivar documento em outro setor (SEFIN): a conta testador pertence ao PROT e a tela informa "Este documento está em SEFIN. Só esse setor pode tramitá-lo ou arquivá-lo."; não há outra conta disponível nesta rodada.
- Desarquivamento: nenhuma opção para desarquivar foi exibida na tela do documento arquivado.
- Comprovante ou etiqueta de protocolo para entregar ao cidadão no balcão: não foi observado botão de impressão ou comprovante nas telas de documento.
- Edição e exclusão de interessados e setores pré-existentes: não executadas, para não alterar dados existentes.
- Reprodução do erro interno da consulta (item 1 das falhas): as consultas por número feitas depois não repetiram o erro; não houve tentativa de provocá-lo de outra forma.

## Pontos que confundiriam este perfil
- Na tela do documento, pressionar Enter no campo "Despacho" (caixa de várias linhas) insere uma quebra de linha e não envia; é necessário clicar em "Tramitar" (04).
- A consulta por número exibe uma lista com um resultado em vez de abrir o documento, o que exige um clique a mais (30).
- A mensagem "CPF inválido. Confira os números digitados." sugere erro de digitação, quando o CPF 111.111.111-11 tem formato válido e foi recusado por ser uma sequência de dígitos repetidos; a mensagem não informa esse motivo.
- O arquivamento não gera linha no "Histórico de tramitação"; a informação aparece apenas no campo "Arquivado em" (12).
- O painel "Documentos em Protocolo Geral (PROT)" continua listando o documento arquivado 2026/00015 junto dos documentos em tramitação (18).
- No primeiro acesso, a tela de entrada exibe em destaque amarelo o aviso "Entre com seu usuário e senha para continuar.", no mesmo estilo de um alerta, sem ter havido erro (01).

## Tarefas executadas
| Tarefa | Resultado esperado | Resultado observado | Captura(s) |
|---|---|---|---|
| 1 | Abre o painel com os documentos do Protocolo Geral. | Painel "Documentos em Protocolo Geral (PROT)" aberto após Enter no campo Senha. | 01, 02 |
| 2 | Número no formato ano/sequencial e histórico com a entrada no setor de protocolo. | Número 2026/00015 gerado; histórico com "Entrada → PROT". Repetido depois com 2026/00019, mesmo resultado. | 03, 27 |
| 3 | Linha PROT → SEFIN no histórico, setor atual muda e documento sai do painel do PROT. | Conforme esperado para 2026/00015 e para 2026/00019. Enter no Despacho não envia; foi preciso clicar em "Tramitar". | 04, 05, 06, 28, 29 |
| 4 | Documento aparece na busca por número e por interessado e abre com histórico completo. | Não atendido para 2026/00015: a busca por número exibiu "Internal Server Error"; depois o documento não foi encontrado por número nem por interessado e o número passou a pertencer a outro documento. Atendido na repetição com 2026/00019. | 07, 08, 09, 10, 23, 24, 30, 31, 32, 33 |
| 5 | Confirmação para arquivar, situação Arquivado e envio a outro setor não permitido. | Confirmação exibida e aceita; situação "Arquivado"; formulário de tramitação removido e mensagem "Documento arquivado. Não pode mais ser tramitado.". O documento recebeu o número 2026/00015, já usado na tarefa 2. | 11, 12 |
| 6 | Cadastro recusado com explicação do motivo. | Recusado com "CPF inválido. Confira os números digitados."; o campo CPF volta com o valor alterado "11.1.1.11./111--11". | 13, 14, 25, 26 |
| 1A | Números consecutivos, sem repetição. | 2026/00016, 2026/00017, 2026/00018, consecutivos entre si. Na rodada como um todo houve repetição do número 2026/00015 (tarefas 2 e 5). | 15, 16, 17, 18 |
| 1B | Mensagem em cada ação; exclusão pede confirmação. | "Setor incluído.", "Setor alterado.", confirmação "Excluir o setor TMPR1? Esta ação não pode ser desfeita." e "Setor excluído.". | 19, 20, 21 |

Capturas na pasta `capturas/`, identificadas pelo prefixo numérico (ex.: 07 = `07_tarefa4_consulta_por_numero_erro500.png`).
