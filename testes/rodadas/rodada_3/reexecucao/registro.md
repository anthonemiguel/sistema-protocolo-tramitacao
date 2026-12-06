# Rodada 3, reexecução após correções

- **Nome:** Rodada 3, perfil: chefe de setor (reexecução)
- **Data do teste:** 06/12/2026
- **Ambiente:** sistema publicado (https://sistema-protocolo-tramitacao.onrender.com), conta servidor, Chromium, tela 1280x800

## Tarefas reexecutadas
| Tarefa | Motivo da reexecução | Resultado esperado | Resultado observado | Situação | Captura(s) |
|---|---|---|---|---|---|
| 1 | Ponto da rodada original: o painel misturava documentos arquivados e em tramitação, sem filtro. | O painel mostra os documentos em tramitação e permite ver os arquivados à parte. | Após entrar, o painel "Documentos em Protocolo Geral (PROT)" abre na opção "Em tramitação" e lista 7 documentos, todos com situação "Em tramitação". O link "Arquivados no setor" exibe à parte 5 documentos, todos com situação "Arquivado". | atendido | 01_tarefa1_tela_login.png, 02_tarefa1_painel_em_tramitacao.png, 03_tarefa1_painel_arquivados_no_setor.png |
| 2 | Preparação para as tarefas seguintes. | O número aparece no formato ano/sequencial. | Pelo menu "Protocolar", com Interessado "Helena Castro Viana (835.270.164-90)", Tipo "Requerimento" e Assunto "Pedido de certidão negativa de débitos - R3 reexecução", o botão "Protocolar" abre a tela do documento com a mensagem "Documento protocolado com o número 2026/00030." e o título "Documento 2026/00030". Número no formato AAAA/NNNNN, sem repetição nas listas exibidas. | atendido | 04_tarefa2_formulario_preenchido.png, 05_tarefa2_documento_protocolado.png |
| 3 | Ponto da rodada original: a ação de despachar não aparecia com esse nome. | A tela explica a ação de tramitar (enviar a outro setor) e indica o que escrever no despacho; o envio é registrado no histórico. | A seção "Tramitar para outro setor" exibe "Tramitar é enviar o documento a outro setor. Escolha o setor que vai recebê-lo e escreva o despacho." e, abaixo do campo Despacho, "Orientação para o setor de destino. Exemplo: Para análise e parecer.". Com destino "Secretaria de Finanças (SEFIN)" e despacho "Para análise e emissão da certidão negativa de débitos.", o botão "Tramitar" exibe "Documento enviado ao setor de destino.", o setor atual passa a "Secretaria de Finanças (SEFIN)" e o histórico ganha a linha "06/12/2026 03:03:08 / PROT / SEFIN / Para análise e emissão da certidão negativa de débitos. / Servidor". Nenhuma caixa de confirmação foi exibida. | atendido | 06_tarefa3_secao_tramitar.png, 07_tarefa3_tramitar_preenchido.png, 08_tarefa3_apos_tramitar_historico.png |
| 8 | Ponto da rodada original: não havia tela de documentos enviados pelo setor. | Existe uma tela de documentos enviados, que mostra o documento da tarefa 3, a data do envio, o setor atual e a situação. | O menu "Enviados" abre "Documentos enviados por Protocolo Geral (PROT)", com as colunas Protocolo, Assunto, Interessado, Enviado em, Setor atual e Situação. O documento 2026/00030 aparece uma vez, na primeira linha: "Enviado em 06/12/2026 03:03", setor atual "SEFIN", situação "Em tramitação". | atendido | 09_tarefa8_tela_enviados.png |
| 7 | Ponto da rodada original: não havia impressão ou comprovante. | O comprovante mostra número, data, interessado, assunto e histórico, com botão para imprimir. | A partir do link 2026/00030 na tela Enviados, o link "Imprimir comprovante" abre, na mesma aba, "Comprovante de protocolo 2026/00030" com número, data do protocolo (06/12/2026 03:03), tipo, assunto, interessado, situação, setor atual, histórico de tramitação (2 linhas) e o rodapé "Emitido em 06/12/2026 03:03:14 por Servidor (PROT). Consulte a situação pelo número de protocolo.". O botão "Imprimir" aciona a impressão do navegador (1 chamada registrada; o diálogo de impressão não é exibido no modo headless). | atendido | 10_tarefa7_comprovante.png |

## O que testou e não funcionou, e o que deve ser corrigido
Nenhuma falha observada nas tarefas reexecutadas.

## Funcionalidade não testada
- Diálogo de impressão do navegador e saída impressa do comprovante: o Chromium foi executado em modo headless, que não exibe o diálogo de impressão. Verificou-se apenas que o botão "Imprimir" aciona a função de impressão da página.

## Pontos que confundiriam este perfil
Nenhum observado.
