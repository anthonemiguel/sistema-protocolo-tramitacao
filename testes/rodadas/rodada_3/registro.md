# Rodada 3

- **Nome:** Rodada 3, perfil: chefe de setor
- **Data do teste:** 05/12/2026
- **Ambiente:** sistema publicado (https://sistema-protocolo-tramitacao.onrender.com), conta servidor, Chromium, tela 1280x800

## O que testou e funcionou
- Login com usuário "servidor": a tela de login aceita as credenciais e abre o painel "Documentos em Protocolo Geral (PROT)" com a lista de documentos do setor (capturas 01, 02).
- Protocolar: formulário com Interessado (lista com nome e CPF/CNPJ), Tipo e Assunto. Requerimento de Helena Castro Viana, assunto "Pedido de certidão negativa de débitos - R3", gerou o número 2026/00023 com a mensagem "Documento protocolado com o número 2026/00023."; o histórico mostra a linha "Entrada → PROT - Entrada do documento no setor de protocolo." (capturas 03, 04, 05).
- Tramitação: no documento 2026/00023, Setor de destino "Secretaria de Finanças (SEFIN)" e despacho preenchidos; após "Tramitar" a tela exibe "Documento enviado ao setor de destino.", o Setor atual passa a "Secretaria de Finanças (SEFIN)" e o histórico ganha a linha PROT → SEFIN com o despacho (capturas 06, 07). O documento deixou de aparecer no painel do Protocolo Geral (captura 08).
- Consulta: a busca pelo número 2026/00023 retorna "1 documento(s) encontrado(s)."; a busca por "Helena Castro Viana" retorna 5 documentos, entre eles o 2026/00023; o clique no número abre o documento com as duas linhas do histórico (capturas 09, 10, 11).
- Arquivamento: o documento 2026/00024 (Ofício, Luciana Farias Teles, "Encaminhamento de documentação complementar - R3") foi protocolado; o botão "Arquivar documento" abre a caixa de confirmação "Arquivar o documento 2026/00024? Depois de arquivado, ele não poderá ser tramitado."; após confirmar, a tela exibe "Documento arquivado. A tramitação foi encerrada.", a situação muda para "Arquivado", aparece "Documento arquivado. Não pode mais ser tramitado." e o bloco de tramitação deixa de ser exibido (capturas 12, 13).
- Cadastros: o menu tem apenas Painel, Protocolar, Consulta e Sair; não há item de cadastro (captura 14). O endereço /interessados/ redireciona para o painel com a mensagem "Apenas administradores podem acessar os cadastros." (captura 15).
- Documento em outro setor: o 2026/00023, aberto pela Consulta, não exibe os blocos de tramitação e arquivamento e mostra "Este documento está em SEFIN. Só esse setor pode tramitá-lo ou arquivá-lo." (captura 16).
- Consulta por CNPJ: o CNPJ 12.345.678/0001-95 foi obtido na lista de interessados do formulário de protocolo (Construtora Rio Serena Ltda.); a consulta por esse CNPJ retorna "3 documento(s) encontrado(s)." (2026/00017, 2026/00014, 2026/00005) (capturas 17, 18).

## O que testou e não funcionou, e o que deve ser corrigido
Nenhuma falha observada nas tarefas executadas.

## Funcionalidade não testada
- Tramitação com o campo Despacho em branco: não foi tentada, portanto não se sabe se o despacho é obrigatório.
- Consulta com os dois campos (número e interessado) preenchidos ao mesmo tempo e consulta por CPF: não executadas.
- Acompanhamento dos documentos enviados pelo próprio setor: o menu oferece apenas Painel, Protocolar e Consulta, e o painel lista somente documentos que estão no Protocolo Geral; não foi observada tela de "documentos enviados" pelo setor. Para acompanhar o 2026/00023 após o envio foi necessário usar a Consulta.
- Impressão ou comprovante do protocolo: não foi observado botão para isso nas telas percorridas; não testado.

## Pontos que confundiriam este perfil
- O painel "Documentos em Protocolo Geral (PROT)" mistura documentos "Em tramitação" e "Arquivado" (2026/00024, 2026/00021, 2026/00015) na mesma lista, sem filtro por situação (capturas 08, 15). Quem entra para ver o que está pendente no setor precisa distinguir os arquivados pela etiqueta da coluna Situação.
- A ação de despachar não aparece com esse nome: o painel não tem ação por linha, e é preciso clicar no número do protocolo (único link da linha) para chegar ao bloco "Tramitar para outro setor", com botão "Tramitar"; a palavra "Despacho" aparece apenas como nome do campo de texto (capturas 02, 05).

## Tarefas executadas
| Tarefa | Resultado esperado | Resultado observado | Captura(s) |
|---|---|---|---|
| 1 | Abre o painel com os documentos do Protocolo Geral. | Painel "Documentos em Protocolo Geral (PROT)" aberto após o login, com a lista de documentos do setor. | 01, 02 |
| 2 | Aparece o número no formato ano/sequencial e o histórico mostra a entrada no setor de protocolo. | Número 2026/00023 gerado; histórico com "Entrada → PROT - Entrada do documento no setor de protocolo." | 03, 04, 05 |
| 3 | O histórico ganha uma linha (de PROT para SEFIN), o setor atual muda e o documento sai do painel do Protocolo Geral. | "Documento enviado ao setor de destino."; linha PROT → SEFIN com o despacho; Setor atual "Secretaria de Finanças (SEFIN)"; 2026/00023 ausente do painel. | 06, 07, 08 |
| 4 | O documento aparece nas duas buscas e abre com o histórico completo. | Busca por número: 1 resultado (2026/00023). Busca por "Helena Castro Viana": 5 resultados, incluindo 2026/00023. Documento aberto com as duas linhas do histórico. | 09, 10, 11 |
| 5 | O sistema pede confirmação para arquivar, a situação muda para Arquivado e o envio a outro setor não é permitido. | 2026/00024 protocolado; confirmação "Arquivar o documento 2026/00024? Depois de arquivado, ele não poderá ser tramitado."; situação "Arquivado"; bloco de tramitação ausente e mensagem "Documento arquivado. Não pode mais ser tramitado." | 12, 13 |
| 6S | O menu de cadastros não aparece; pelo endereço, o sistema bloqueia o acesso e explica o motivo. | Menu sem item de cadastro; /interessados/ redireciona ao painel com "Apenas administradores podem acessar os cadastros." | 14, 15 |
| 3A | O sistema não oferece a ação e informa que só o setor atual pode tramitar. | 2026/00023 (em SEFIN) sem botões "Tramitar" e "Arquivar documento"; mensagem "Este documento está em SEFIN. Só esse setor pode tramitá-lo ou arquivá-lo." | 16 |
| 3B | Lista os documentos da empresa. | CNPJ 12.345.678/0001-95 (Construtora Rio Serena Ltda.) retorna 3 documentos: 2026/00017, 2026/00014, 2026/00005. | 17, 18 |
