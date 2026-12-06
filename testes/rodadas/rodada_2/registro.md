# Rodada 2

- **Nome:** Rodada 2, perfil: atendente recém-contratado
- **Data do teste:** 05/12/2026
- **Ambiente:** sistema publicado (https://sistema-protocolo-tramitacao.onrender.com), conta testador, Chromium, tela 1280x800

## O que testou e funcionou
- Login: com usuário "testador" e senha, o botão "Entrar" abre /painel com a tabela "Documentos em Protocolo Geral (PROT)" (capturas 01, 02).
- Protocolar: no menu "Protocolar", com interessada já cadastrada (Helena Castro Viana), tipo "Requerimento" e assunto "Pedido de certidão negativa de débitos - R2", a tela exibe "Documento protocolado com o número 2026/00020." e o histórico mostra a linha "Entrada → PROT" com o despacho "Entrada do documento no setor de protocolo." (capturas 03 a 05).
- Envio a outro setor: na tela do documento 2026/00020, a seção "Tramitar para outro setor" com destino "Secretaria de Finanças (SEFIN)" e despacho preenchido grava a linha "PROT → SEFIN" no histórico, exibe "Documento enviado ao setor de destino.", muda o "Setor atual" para "Secretaria de Finanças (SEFIN)" e oculta as opções de envio e arquivamento, com o aviso "Este documento está em SEFIN. Só esse setor pode tramitá-lo ou arquivá-lo." (capturas 06, 07).
- Painel após o envio: o documento 2026/00020 deixa de aparecer na lista do Protocolo Geral (captura 08).
- Consulta por número: no menu "Consulta", o número 2026/00020 retorna "1 documento(s) encontrado(s)." e o link abre o documento com as duas linhas do histórico (capturas 09, 10).
- Consulta por interessado: o nome "Helena Castro Viana" retorna 4 documentos, incluindo 2026/00020, que abre com o histórico completo (capturas 11, 12).
- Arquivamento: o documento 2026/00021 ("Solicitação de segunda via de alvará - R2") foi protocolado; o botão "Arquivar documento" abre a caixa de confirmação "Arquivar o documento 2026/00021? Depois de arquivado, ele não poderá ser tramitado."; após OK, a tela exibe "Documento arquivado. A tramitação foi encerrada.", a situação "Arquivado", a data em "Arquivado em" e o aviso "Documento arquivado. Não pode mais ser tramitado."; não há campo "Setor de destino" nem botão "Tramitar", também ao reabrir o documento pela Consulta (capturas 13 a 17).
- CPF 111.111.111-11: o cadastro é recusado com a mensagem "CPF inválido. Confira os números digitados." e o interessado não entra na lista (capturas 18 a 20, 33, 34).
- Novo interessado: "Interessado Teste - R2", CPF fictício 285.163.947-19, foi aceito com a mensagem "Interessado incluído.", aparece na lista de Interessados e na lista "Interessado" do formulário "Protocolar"; o documento 2026/00022 foi protocolado para ele (capturas 21 a 26).
- CPF repetido: o novo cadastro com 285.163.947-19 é recusado com "Já existe um interessado cadastrado com esse CPF ou CNPJ."; o mesmo ocorre com o CPF digitado sem pontuação (28516394719); a lista continua com uma única linha para esse CPF (capturas 27 a 32).

## O que testou e não funcionou, e o que deve ser corrigido
- **Tela "Novo interessado", campo "CPF ou CNPJ" depois de uma recusa.** Foi feito: cadastro com o CPF digitado com pontos e traço ("111.111.111-11" na tarefa 6; "285.163.947-19" na tarefa 2B) e clique em "Salvar". Ocorreu: a mensagem de erro aparece corretamente, mas o campo volta preenchido com valor deformado: "11.1.1.11./111--11" e "28.5.1.63./947--19" (o mesmo valor consta no atributo value do campo). O mesmo ocorre digitando tecla a tecla. Com o CPF digitado só com números (28516394719), o campo volta corretamente como "285.163.947-19". Esperado: o campo deve voltar com o mesmo valor digitado (ou formatado corretamente), para o atendente conferir e corrigir. Com o valor deformado, a mensagem "Confira os números digitados" leva a crer que houve erro de digitação. Correção sugerida: ao reexibir o formulário, aplicar a máscara somente sobre os dígitos (remover pontos, barras e traços antes de formatar) ou devolver o texto original digitado. Capturas 18, 19, 27, 28, 33, 34 (comparação com 30 e 31).

## Funcionalidade não testada
- Editar e excluir interessados e setores, e cadastrar setores: fora das tarefas e evitados para não alterar dados existentes.
- Envio ou arquivamento pelo setor SEFIN: a conta testador pertence a PROT; não há conta de outro setor nesta rodada.
- Link "Interessado não está na lista? Cadastre-o primeiro." do formulário "Protocolar": o cadastro foi feito pelo menu "Interessados".
- Login com senha errada, botão "Sair", botões "Cancelar" e o botão de fechar das mensagens: fora das tarefas.
- Comportamento com o servidor "dormindo": em todos os acessos a página carregou em menos de 2 s, então a espera do primeiro acesso não foi observada.
- O que o perfil procuraria e não foi encontrado nas telas visitadas: opção de imprimir ou entregar comprovante do protocolo a quem está no balcão (a tela do documento tem apenas "Tramitar", "Arquivar documento" e "Voltar ao painel"); página de ajuda ou explicação dos termos (o menu tem apenas Painel, Protocolar, Consulta, Setores, Interessados e Sair).

## Pontos que confundiriam este perfil
- A tarefa é "enviar" o documento, mas a tela não usa essa palavra: a seção chama-se "Tramitar para outro setor" e o botão "Tramitar", sem texto explicativo. "Enviado" só aparece na mensagem depois da ação ("Documento enviado ao setor de destino.") (capturas 05, 07).
- O campo "Despacho" não tem dica do que escrever; o termo não é explicado (captura 06).
- O texto da seção "Arquivar" ("Encerra a tramitação do documento."), a caixa de confirmação ("...não poderá ser tramitado.") e o aviso "Não pode mais ser tramitado." usam "tramitação/tramitado", termo desconhecido para o perfil (capturas 05, 16).
- O Painel, primeiro lugar onde o documento foi procurado, não tem campo de busca nem indicação de onde buscar; a procura por número ou nome fica em outro menu, "Consulta" (capturas 08, 09).
- O Painel "Documentos em Protocolo Geral (PROT)" mistura documentos "Em tramitação" com documento "Arquivado" (2026/00015), o que pode levar o atendente a tratar como pendente um documento já encerrado (captura 08).
- Siglas sem explicação no menu e nas mensagens: "Testador (PROT)", "Este documento está em SEFIN." e colunas "Setor atual" com "PROT"/"SEFIN" (capturas 02, 07, 08).
- No histórico, a coluna "Origem" exibe "Entrada" na primeira linha, valor que não é um setor (captura 05).
- A mensagem "CPF inválido. Confira os números digitados." não diz que sequências de números repetidos são inválidas; somada ao valor deformado no campo (ver falha acima), induz o atendente a redigitar o mesmo número (capturas 19, 34).

## Tarefas executadas
| Tarefa | Resultado esperado | Resultado observado | Captura(s) |
|---|---|---|---|
| 1 | Abre o painel com os documentos do Protocolo Geral. | Abriu /painel com "Documentos em Protocolo Geral (PROT)" e 7 documentos. | 01, 02 |
| 2 | Aparece o número no formato ano/sequencial e o histórico mostra a entrada no setor de protocolo. | Número 2026/00020; mensagem "Documento protocolado com o número 2026/00020."; histórico "Entrada → PROT". | 03, 04, 05 |
| 3 | O histórico ganha uma linha (de PROT para SEFIN), o setor atual muda e o documento sai do painel do Protocolo Geral. | Linha "PROT → SEFIN" com o despacho; setor atual "Secretaria de Finanças (SEFIN)"; 2026/00020 não aparece mais no Painel. | 06, 07, 08 |
| 4 | O documento aparece nas duas buscas e abre com o histórico completo. | Busca por número: 1 resultado; busca por "Helena Castro Viana": 4 resultados com 2026/00020; nas duas, o documento abre com as 2 linhas do histórico. | 09, 10, 11, 12 |
| 5 | O sistema pede confirmação para arquivar, a situação muda para Arquivado e o envio a outro setor não é permitido. | 2026/00021: confirmação "Arquivar o documento 2026/00021? Depois de arquivado, ele não poderá ser tramitado."; situação "Arquivado"; sem campos de envio, também ao reabrir. | 13 a 17 |
| 6 | O sistema recusa o cadastro e explica o motivo. | Recusado com "CPF inválido. Confira os números digitados."; o campo CPF volta com valor deformado "11.1.1.11./111--11" (falha registrada). | 18, 19, 20, 33, 34 |
| 2A | Cadastro aceito; o interessado aparece na lista ao protocolar. | "Interessado Teste - R2" (CPF 285.163.947-19) incluído; aparece na lista do formulário "Protocolar"; documento 2026/00022 protocolado. | 21 a 26 |
| 2B | O sistema recusa e informa que o CPF já existe. | Recusado com "Já existe um interessado cadastrado com esse CPF ou CNPJ.", com e sem pontuação; o campo CPF volta deformado "28.5.1.63./947--19" quando digitado com pontuação (falha registrada). | 27 a 32 |
