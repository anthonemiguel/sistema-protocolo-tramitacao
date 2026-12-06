# Rodada 4

- **Nome:** Rodada 4, perfil: servidor com pouca familiaridade com computador
- **Data do teste:** 05/12/2026
- **Ambiente:** sistema publicado (https://sistema-protocolo-tramitacao.onrender.com), conta servidor, Chromium, telas 1280x800 e 390x844 (celular)

## O que testou e funcionou

- Tela de entrada, senha errada (senha certa sem o último caractere): a tela exibe a mensagem "Usuário ou senha incorretos." em faixa vermelha no topo e não entra no sistema (captura 02).
- Tela de entrada, senha certa: abre o painel com a mensagem "Bem-vindo(a), Servidor." e o título "Documentos em Protocolo Geral (PROT)" (capturas 03 e 04).
- Tela "Protocolar documento", aberta pelo botão "Protocolar documento" do painel: tem o texto "O número de protocolo é gerado automaticamente e o documento entra no setor de protocolo." Requerimento de Helena Castro Viana registrado como 2026/00025, com a mensagem "Documento protocolado com o número 2026/00025." e a linha "Entrada → PROT, Entrada do documento no setor de protocolo." no histórico (capturas 05 a 07).
- Documento 2026/00025, botão "Tramitar" para "Secretaria de Finanças (SEFIN)" com despacho: a tela exibe "Documento enviado ao setor de destino.", o histórico ganha a linha "PROT → SEFIN, Encaminho para análise e emissão da certidão.", o setor atual passa a "Secretaria de Finanças (SEFIN)" e aparece o aviso "Este documento está em SEFIN. Só esse setor pode tramitá-lo ou arquivá-lo." (capturas 09 e 10).
- Painel do Protocolo Geral após o envio: 2026/00025 não aparece mais na lista (captura 11).
- Tela "Consulta": a busca pelo número 2026/00025 retorna "1 documento(s) encontrado(s)."; a busca pelo nome "Helena" retorna "6 documento(s) encontrado(s).", entre eles 2026/00025. Nas duas buscas o documento abre com o histórico completo (2 linhas) (capturas 12 a 16).
- Documento 2026/00026 (Joaquim Pereira Lobo), botão "Arquivar documento": o navegador abre a caixa de confirmação com o texto "Arquivar o documento 2026/00026? Depois de arquivado, ele não poderá ser tramitado."; após OK, a tela exibe "Documento arquivado. A tramitação foi encerrada.", a situação muda para "Arquivado", aparece "Arquivado em 05/12/2026 22:45" e o aviso "Documento arquivado. Não pode mais ser tramitado."; o campo "Setor de destino" e o botão "Tramitar" deixam de aparecer (capturas 17 a 19).
- Menu superior da conta servidor: contém apenas "Painel", "Protocolar", "Consulta", "Servidor (PROT)" e "Sair"; não há item de cadastros (captura 20).
- Endereço `/interessados/` digitado na barra: o sistema volta ao painel e exibe a mensagem "Apenas administradores podem acessar os cadastros." (captura 21).
- "Sair" no menu: volta à tela de entrada com a mensagem "Você saiu do sistema." (captura 22).
- Celular (390x844): a tela de entrada cabe na largura da tela, sem rolagem lateral (captura 23). O menu fica recolhido num botão de três traços (rótulo de acessibilidade "Abrir menu"); ao tocar, aparecem "Painel", "Protocolar", "Consulta", "Servidor (PROT)" e "Sair" (capturas 24 e 25).
- Celular: requerimento de Marta Regina Albuquerque registrado como 2026/00027 e enviado à SEFIN; os campos e os botões "Protocolar", "Tramitar" e "Arquivar documento" ficam dentro da largura da tela; "Protocolar" e "Tramitar" foram acionados por toque ("Arquivar documento" não foi acionado no celular); o histórico mostra "PROT → SEFIN, Encaminho para análise." e o documento sai do painel do PROT (capturas 27 a 31 e 33).

## O que testou e não funcionou, e o que deve ser corrigido

- **Onde:** barra azul do topo, em todas as telas após a entrada, na tela de celular 390x844 (painel, formulário, documento).
  **O que foi feito:** entrada no sistema pelo celular e navegação pelo painel, pelo "Protocolar" e pelo documento 2026/00027.
  **O que ocorreu:** o título "Protocolo | Prefeitura Municipal de Vila Serena" não quebra linha e passa da borda direita da tela; a palavra "Serena" fica fora da barra azul, em letra branca sobre fundo claro, quase ilegível. A página fica com 451 px de largura numa tela de 390 px, o que gera rolagem lateral da página inteira (medição do script e capturas 24, 25, 27, 29 a 31).
  **O que se esperava:** telas legíveis, sem texto cortado nem rolagem lateral da página no celular.
  **Correção sugerida:** permitir quebra de linha no título do topo, reduzir o tamanho da letra ou usar um título curto em telas estreitas (por exemplo, só "Protocolo").

## Funcionalidade não testada

- Recuperação de senha: a tela de entrada não tem opção do tipo "Esqueci minha senha"; este perfil a procuraria após errar a senha (captura 02).
- Ajuda: nenhuma tela tem link ou página de ajuda; não foi possível testar ajuda porque o sistema não a oferece.
- Teclado virtual, zoom com os dedos e comportamento de um celular físico: não testados; o teste usou emulação de celular no Chromium (limitação do ambiente de teste).
- Envio de documento arquivado por outro meio que não a tela: não testado, porque a tela do documento arquivado não oferece o formulário de envio (captura 19).

## Pontos que confundiriam este perfil

- Depois da senha errada, o sistema apaga também o campo "Usuário"; é preciso digitar o usuário de novo, além da senha (captura 02).
- A mensagem "Usuário ou senha incorretos." não diz qual dos dois está errado nem o que fazer se a senha foi esquecida (captura 02).
- O botão de envio chama-se "Tramitar", enquanto a mensagem de resultado diz "Documento enviado ao setor de destino."; o campo "Despacho" não tem texto explicando o que escrever (capturas 08 e 09).
- O painel com o título "Documentos em Protocolo Geral (PROT)" mistura documentos "Em tramitação" e "Arquivado" na mesma lista, sem separação nem filtro (capturas 11 e 21).
- O arquivamento do documento 2026/00026 não aparece como linha no "Histórico de tramitação"; só aparece no campo "Arquivado em" (captura 19).
- No celular, a tabela do painel mostra só as colunas "Protocolo", "Tipo" e "Assunto"; "Interessado", "Data", "Setor atual" e "Situação" só aparecem arrastando a tabela para o lado, sem indicação visual de que há mais colunas (capturas 24 e 26). No histórico do documento, a coluna "Responsável" fica cortada ("Resp", "Servi") até arrastar a tabela (capturas 31 e 32).
- No celular, os itens do menu aberto aparecem em azul-claro sobre fundo azul, com pouco destaque, e o botão "Sair" é pequeno em relação aos demais (captura 25).
- No celular, o CPF do interessado quebra no meio do número: "(418.236.951-" numa linha e "32)" na seguinte (capturas 29 e 31).

## Tarefas executadas
| Tarefa | Resultado esperado | Resultado observado | Captura(s) |
|---|---|---|---|
| 4A | Mensagem de erro clara; depois, acesso normal. | Com a senha errada, a tela exibe "Usuário ou senha incorretos." e apaga os campos Usuário e Senha. Com usuário digitado de novo e a senha certa, o painel abre normalmente. | 01, 02, 03 |
| 1 | Abre o painel com os documentos do Protocolo Geral. | Abre o painel "Documentos em Protocolo Geral (PROT)" com a mensagem "Bem-vindo(a), Servidor." e a lista de documentos do PROT. | 03, 04 |
| 2 | Aparece o número no formato ano/sequencial e o histórico mostra a entrada no setor de protocolo. | Documento 2026/00025 criado ("Documento protocolado com o número 2026/00025."); histórico com "Entrada → PROT, Entrada do documento no setor de protocolo." | 05, 06, 07 |
| 3 | O histórico ganha uma linha (de PROT para SEFIN), o setor atual muda e o documento sai do painel do Protocolo Geral. | "Documento enviado ao setor de destino."; nova linha PROT → SEFIN no histórico; setor atual "Secretaria de Finanças (SEFIN)"; 2026/00025 ausente do painel do PROT. | 08, 09, 10, 11 |
| 4 | O documento aparece nas duas buscas e abre com o histórico completo. | Busca por número: 1 resultado (2026/00025). Busca por "Helena": 6 resultados, incluindo 2026/00025. Nas duas, o documento abre com as 2 linhas do histórico. | 12, 13, 14, 15, 16 |
| 5 | O sistema pede confirmação para arquivar, a situação muda para Arquivado e o envio a outro setor não é permitido. | Caixa de confirmação "Arquivar o documento 2026/00026? Depois de arquivado, ele não poderá ser tramitado."; situação "Arquivado"; formulário de envio removido e aviso "Documento arquivado. Não pode mais ser tramitado." | 17, 18, 19 |
| 6S | O menu de cadastros não aparece; pelo endereço, o sistema bloqueia o acesso e explica o motivo. | Menu sem item de cadastros. Pelo endereço `/interessados/`, o sistema volta ao painel com "Apenas administradores podem acessar os cadastros." | 20, 21 |
| 4B | Telas legíveis e botões alcançáveis. | Saída com "Você saiu do sistema."; no celular, entrada, registro de 2026/00027 e envio à SEFIN concluídos; menu recolhido que abre pelo botão de três traços; botões e campos alcançáveis. Falha: título do topo passa da borda da tela e causa rolagem lateral da página; tabelas exigem rolagem lateral própria. | 22 a 33 |
