# Rodada 5

- **Nome:** Rodada 5, perfil: conferente de histórico
- **Data do teste:** 05/12/2026
- **Ambiente:** sistema publicado (https://sistema-protocolo-tramitacao.onrender.com), conta testador, Chromium, tela 1280x800

## O que testou e funcionou
- Login com a conta testador abre o painel "Documentos em Protocolo Geral (PROT)" com a mensagem "Bem-vindo(a), Testador." (capturas 01 e 02).
- Tela Protocolar: requerimento de Helena Castro Viana com assunto "Pedido de certidão negativa de débitos - R5" recebeu o número 2026/00028 (formato ano/sequencial), com a mensagem "Documento protocolado com o número 2026/00028."; o histórico exibe a linha "05/12/2026 22:53 | Entrada | PROT | Entrada do documento no setor de protocolo. | Testador" (capturas 03 e 04).
- Tramitação do 2026/00028 para Secretaria de Finanças (SEFIN) com despacho: mensagem "Documento enviado ao setor de destino.", setor atual passou a "Secretaria de Finanças (SEFIN)", o histórico ganhou a linha "PROT | SEFIN | Encaminhado à Secretaria de Finanças para emissão da certidão - R5 | Testador", e os campos de tramitação e arquivamento foram substituídos pelo aviso "Este documento está em SEFIN. Só esse setor pode tramitá-lo ou arquivá-lo." (capturas 05 e 06).
- O 2026/00028 não aparece mais no painel do Protocolo Geral após a tramitação (captura 07).
- Tela Consulta: a busca pelo número 2026/00028 retornou "1 documento(s) encontrado(s)." e a busca pelo nome "Helena Castro Viana" retornou 7 documentos, incluindo o 2026/00028; nas duas buscas o documento abriu com as duas linhas do histórico (capturas 08 a 11).
- Segundo documento, 2026/00029 ("Pedido de poda de árvore em via pública - R5", Joaquim Pereira Lobo): o clique em "Arquivar documento" exibiu a caixa de confirmação "Arquivar o documento 2026/00029? Depois de arquivado, ele não poderá ser tramitado."; após aceitar, a tela exibiu "Documento arquivado. A tramitação foi encerrada.", situação "Arquivado", campo "Arquivado em 05/12/2026 22:54" e o aviso "Documento arquivado. Não pode mais ser tramitado."; o campo "Setor de destino" e o botão "Tramitar" deixaram de existir (capturas 12 a 14).
- Cadastro de interessado com CPF inválido (123.456.789-00) recusado com a mensagem "CPF inválido. Confira os números digitados." (capturas 15 e 16).
- Cadastro de interessado com o CPF 835.270.164-90, copiado da lista (Helena Castro Viana), recusado com a mensagem "Já existe um interessado cadastrado com esse CPF ou CNPJ."; a lista de interessados continuou com 10 linhas e nenhum nome com "- R5" (capturas 17 a 19).
- Documento 2025/00003: as 4 linhas do histórico estão em ordem de data (02/12/2025 10:05, 03/12/2025 12:05, 04/12/2025 14:05, 05/12/2025 16:05), o destino de cada linha é a origem da linha seguinte (PROT, SEOB, PROJUR), todas as linhas têm responsável (Clara Monteiro, Clara Monteiro, Rogério Tavares, Isabela Soares) e o destino da última linha (SEOB) coincide com o setor atual (capturas 20 e 21).
- Na tela dos documentos 2025/00003 e 2026/00028 o único controle na área principal é o link "Voltar ao painel"; não há botão, link ou ícone de editar ou excluir linhas do histórico; o clique duplo em cada linha do histórico não alterou a página nem abriu campo editável, e o histórico relido ficou idêntico; o menu do sistema (Painel, Protocolar, Consulta, Setores, Interessados, Sair) não tem opção relacionada ao histórico (capturas 22 e 23).

## O que testou e não funcionou, e o que deve ser corrigido
- Tela do documento 2025/00003 (tarefa 5A), seção "Histórico de tramitação": conferido o histórico de um documento arquivado. O histórico não contém registro do arquivamento; ele aparece somente no selo "Arquivado", no campo "Arquivado em 07/12/2025 16:05" e no aviso "Documento arquivado. Não pode mais ser tramitado.", sem indicação de quem arquivou nem em qual setor. O mesmo ocorre no 2026/00029, arquivado nesta rodada pela conta testador: o histórico mantém apenas a linha de entrada (capturas 13 e 21). Esperava-se que o arquivamento aparecesse no histórico, completando a sequência de registros. Correção sugerida: gravar o arquivamento como linha do histórico (data e hora, setor, indicação "Arquivamento" e responsável).

## Funcionalidade não testada
- Tramitação ou arquivamento do 2026/00028 a partir da SEFIN: a conta testador está lotada em PROT e a tela informa que só a SEFIN pode tramitar o documento.
- Tentativas de alterar o histórico por endereços digitados diretamente e por menu de contexto: excluídas pelas regras desta rodada.
- Botões "Editar" e "Excluir" das telas Interessados e Setores: não acionados, para não alterar dados existentes; não se referem ao histórico.
- O perfil procuraria e o sistema não oferece: impressão ou exportação do histórico do documento; registro do responsável pelo arquivamento; hora com segundos nas linhas do histórico.

## Pontos que confundiriam este perfil
- A coluna "Data e hora" mostra apenas hora e minuto; no 2026/00028 as duas linhas aparecem como "05/12/2026 22:53", o que impede confirmar a ordem dos registros pela hora (captura 06).
- A primeira linha do histórico tem "Entrada" na coluna "Origem", que não é um setor; o critério "destino de uma linha igual à origem da seguinte" só vale a partir da segunda linha.
- O documento arquivado continua mostrando "Setor atual" (SEOB no 2025/00003, PROT no 2026/00029) sem indicar se o setor arquivou o documento ou apenas era o setor no momento do arquivamento.

## Tarefas executadas
| Tarefa | Resultado esperado | Resultado observado | Captura(s) |
|---|---|---|---|
| 1 | Abre o painel com os documentos do Protocolo Geral. | Painel "Documentos em Protocolo Geral (PROT)" exibido após o login. | 01, 02 |
| 2 | Número no formato ano/sequencial e histórico com a entrada no protocolo. | Número 2026/00028; histórico com a linha "Entrada -> PROT", responsável Testador. | 03, 04 |
| 3 | Linha PROT -> SEFIN no histórico, setor atual muda e documento sai do painel do PROT. | Linha "PROT -> SEFIN" com o despacho e responsável Testador; setor atual SEFIN; documento ausente do painel. | 05, 06, 07 |
| 4 | Documento encontrado pelo número e pelo interessado, com histórico completo. | Encontrado nas duas buscas (1 e 7 resultados); abriu com as duas linhas do histórico. | 08, 09, 10, 11 |
| 5 | Confirmação para arquivar, situação Arquivado, envio a outro setor não permitido. | Caixa "Arquivar o documento 2026/00029? Depois de arquivado, ele não poderá ser tramitado." aceita; situação Arquivado; campos de tramitação removidos e aviso "Não pode mais ser tramitado.". | 12, 13, 14 |
| 6 | CPF inválido e CPF já cadastrado recusados com explicação. | "CPF inválido. Confira os números digitados." e "Já existe um interessado cadastrado com esse CPF ou CNPJ."; nenhum cadastro criado. | 15 a 19 |
| 5A | Registros em ordem de data, destino = origem seguinte, arquivamento aparece. | Ordem de data e encadeamento corretos nas 4 linhas, todas com responsável; o arquivamento não é linha do histórico, aparece só no campo "Arquivado em 07/12/2025 16:05", sem responsável. | 20, 21 |
| 5B | Não existe opção para alterar ou apagar registro do histórico. | Nenhum botão, link, ícone ou item de menu para isso; clique duplo nas linhas não alterou nada. | 22, 23 |
