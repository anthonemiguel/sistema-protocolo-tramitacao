# Rodada 4, segunda reexecução após correções

- **Nome:** Rodada 4, perfil: servidor com pouca familiaridade com computador (segunda reexecução)
- **Data do teste:** 06/12/2026
- **Ambiente:** sistema publicado (https://sistema-protocolo-tramitacao.onrender.com), conta servidor, Chromium, telas 1280x800 e 390x844 (celular)

## Tarefas reexecutadas
| Tarefa | Motivo da reexecução | Resultado esperado | Resultado observado | Situação | Captura(s) |
|---|---|---|---|---|---|
| 4B-1 | Falha da reexecução anterior: itens do menu aberto com contraste baixo (cerca de 2,4:1, texto branco a 55% de opacidade sobre azul). Ponto: o botão do menu era só um ícone, sem palavra. | O botão do menu mostra a palavra "Menu"; os itens do menu aberto são legíveis, com contraste de pelo menos 4,5:1. | A entrada com usuário "servidor" e a senha correta, digitados tecla a tecla, leva ao painel. No topo, o botão do menu exibe o ícone e a palavra "Menu" (texto branco sobre rgb(10, 88, 202), 6,44:1). Ao tocar nele, o menu abre (aria-expanded=true) com os itens "Painel", "Protocolar", "Enviados", "Consulta", o texto "Servidor (PROT)" e o botão "Sair". Medição por `getComputedStyle`: "Painel", "Protocolar", "Enviados", "Consulta" e "Servidor (PROT)" com cor rgb(255, 255, 255), opacidade 1, sobre rgb(10, 88, 202) = 6,44:1; "Sair" com cor rgb(248, 249, 250) sobre o mesmo fundo = 6,11:1. | atendido | 03_tarefa4B-1_painel_apos_entrar.png, 04_tarefa4B-1_botao_menu_fechado.png, 05_tarefa4B-1_menu_aberto.png |
| 4B-4 | Item não observado na reexecução anterior, por erro do script: a tela exibida logo após o registro. | Mensagem de confirmação com o número no formato ano/sequencial; página sem rolagem lateral (scrollWidth comparado com 390). | Pelo menu, item "Protocolar", a tela "Protocolar documento" exibe o texto "O número de protocolo é gerado automaticamente e o documento entra no setor de protocolo." Registrado um requerimento da interessada já cadastrada Helena Castro Viana. Logo após o toque em "Protocolar", a tela (endereço /documentos/44) exibe no topo a mensagem verde "Documento protocolado com o número 2026/00040." e o título "Documento 2026/00040". Medidas: `document.documentElement.scrollWidth` = 390, clientWidth = 390, nenhum elemento ultrapassa a largura da tela. Observação: na primeira tentativa o script parou por erro próprio logo após o envio; o documento daquela tentativa foi gravado como 2026/00039 (conferido no painel) e um segundo requerimento foi registrado para observar a tela. Nenhum número repetido. | atendido | 12_tarefa4B-4_formulario_protocolar.png, 13_tarefa4B-4_formulario_preenchido.png, 14_tarefa4B-4_tela_logo_apos_registro.png, 15_tarefa4B-4_tela_apos_registro_area_visivel.png |
| 4D | Mesma falha de contraste, também presente no desktop. | Itens do menu legíveis, com contraste de pelo menos 4,5:1. | Na tela 1280x800, após a entrada, a barra do topo exibe "Protocolo / Prefeitura Municipal de Vila Serena", "Painel", "Protocolar", "Enviados", "Consulta", "Servidor (PROT)" e "Sair". Medição por `getComputedStyle`: todos os itens com cor rgb(255, 255, 255), opacidade 1, sobre rgb(10, 88, 202) = 6,44:1; "Sair" com rgb(248, 249, 250) = 6,11:1. | atendido | 18_tarefa4D_desktop_painel_apos_entrar.png, 19_tarefa4D_desktop_menu_do_topo.png |

## O que testou e não funcionou, e o que deve ser corrigido
Nenhuma falha observada nas tarefas reexecutadas.

## Funcionalidade não testada
- Contraste dos itens do menu nos estados de foco e de passagem do ponteiro (hover): medido apenas o estado normal, que é o pedido na tarefa.
- Tentativa de entrada com senha errada, prevista no perfil ("erra a senha na primeira tentativa"): não feita, porque a tarefa 4B-1 pede expressamente a entrada com o usuário e a senha certos.
- Rolagem lateral nas demais telas além do formulário "Protocolar documento" (scrollWidth = 390) e da tela exibida após o registro: não medida, por estar fora do escopo das tarefas reexecutadas.

## Pontos que confundiriam este perfil
Nenhum observado.
