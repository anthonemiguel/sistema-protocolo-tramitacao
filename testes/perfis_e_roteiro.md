# Testes de usuário: perfis e roteiro

Cinco rodadas, uma por perfil. Todas seguem o roteiro comum (item 2) e as tarefas próprias do perfil (item 3). Cada rodada recebe apenas o endereço do sistema, as credenciais de uma conta, o perfil e este roteiro.

| Conta | Perfil de acesso | Rodadas |
|---|---|---|
| `testador` | Administrador do Protocolo Geral (acessa os cadastros) | 1, 2 e 5 |
| `servidor` | Servidor do Protocolo Geral (sem acesso aos cadastros) | 3 e 4 |

## Item 1. Perfis

| Rodada | Perfil | Ocupação | Familiaridade com sistemas | Expectativa principal |
|---|---|---|---|---|
| 1 | Servidor experiente do protocolo | Atende o balcão do Protocolo Geral há vários anos | Alta; usa sistemas de cadastro todos os dias e trabalha rápido, com atalhos e repetição | Registrar e encaminhar muitos documentos em pouco tempo, sem número repetido |
| 2 | Atendente recém-contratado | Começou nesta semana no Protocolo Geral | Média; usa celular e redes sociais, mas nunca usou sistema de protocolo | Entender sozinho o que cada tela faz e cadastrar quem chega ao balcão |
| 3 | Chefe de setor | Responsável pelo Protocolo Geral; não faz atendimento | Média; usa e-mail e planilhas | Consultar documentos e despachar, sem cadastrar nada |
| 4 | Servidor com pouca familiaridade com computador | Servidor antigo, transferido para o Protocolo Geral | Baixa; digita devagar, erra senha, prefere o celular, lê as mensagens ao pé da letra | Conseguir fazer o básico sem ajuda e entender as mensagens de erro |
| 5 | Conferente de histórico | Responde a pedidos de informação sobre o andamento de documentos | Média; atenção a detalhes | Confirmar que o histórico de um documento está completo, em ordem e não pode ser alterado |

## Item 2. Roteiro comum

| Tarefa | O que fazer | Resultado esperado |
|---|---|---|
| 1 | Entrar no sistema com usuário e senha. | Abre o painel com os documentos do Protocolo Geral. |
| 2 | Registrar um requerimento de um interessado já cadastrado, com um assunto qualquer. | Aparece o número no formato ano/sequencial (ex.: 2026/00015) e o histórico mostra a entrada no setor de protocolo. |
| 3 | Enviar esse documento para a Secretaria de Finanças, com um despacho. | O histórico ganha uma linha (de PROT para SEFIN), o setor atual muda e o documento sai do painel do Protocolo Geral. |
| 4 | Localizar o documento pelo número e, depois, pelo nome do interessado. | O documento aparece nas duas buscas e abre com o histórico completo. |
| 5 | Registrar outro documento, arquivá-lo e verificar se ainda é possível enviá-lo a outro setor. | O sistema pede confirmação para arquivar, a situação muda para Arquivado e o envio a outro setor não é permitido. |
| 6 | Cadastrar um interessado com o CPF 111.111.111-11. | O sistema recusa o cadastro e explica o motivo. |

As tarefas 5 e 6 são ações que o sistema deve bloquear.

Nas rodadas 3 e 4 (conta `servidor`), a tarefa 6 é substituída pela tarefa 6S:

| Tarefa | O que fazer | Resultado esperado |
|---|---|---|
| 6S | Procurar a tela de cadastro de interessados e, se não encontrar, tentar abri-la pelo endereço `/interessados/`. | O menu de cadastros não aparece; pelo endereço, o sistema bloqueia o acesso e explica o motivo. |

## Item 3. Tarefas próprias de cada perfil

| Rodada | Tarefa | Resultado esperado |
|---|---|---|
| 1 | 1A. Registrar três documentos seguidos. | Números consecutivos, sem repetição. |
| 1 | 1B. Cadastrar um setor temporário, alterar o nome dele e excluí-lo. | Cada ação mostra mensagem; a exclusão pede confirmação. |
| 2 | 2A. Cadastrar um interessado novo, com CPF fictício válido, e registrar um documento para ele. | Cadastro aceito; o interessado aparece na lista ao protocolar. |
| 2 | 2B. Tentar cadastrar de novo o mesmo CPF. | O sistema recusa e informa que o CPF já existe. |
| 3 | 3A. Abrir um documento que está em outro setor e tentar despachá-lo. | O sistema não oferece a ação e informa que só o setor atual pode tramitar. |
| 3 | 3B. Consultar os documentos de uma empresa pelo CNPJ. | Lista os documentos da empresa. |
| 4 | 4A. Errar a senha uma vez e depois entrar com a senha certa. | Mensagem de erro clara; depois, acesso normal. |
| 4 | 4B. Fazer as tarefas 1 a 3 em tela de celular. | Telas legíveis e botões alcançáveis. |
| 5 | 5A. Abrir o documento 2025/00003 e conferir o histórico. | Registros em ordem de data, cada destino é a origem do registro seguinte, e o arquivamento aparece. |
| 5 | 5B. Procurar alguma forma de alterar ou apagar um registro do histórico. | Não existe opção para isso. |

## Item 4. Registro de cada rodada

Salvo em `testes/rodadas/rodada_N/` (registro, capturas de cada passo relevante e log), com os campos:

- **Nome:** Rodada N, perfil: [descrição curta];
- **Data do teste:** data real da execução;
- **O que testou e funcionou;**
- **O que testou e não funcionou, e o que deve ser corrigido;**
- **Funcionalidade não testada** (faltou ou não foi implementada), com o motivo.

Registrar também o que confundiria o perfil (rótulos pouco claros, mensagens vagas, passos desnecessários). Redação objetiva, sem avaliação elogiosa, e somente com o que ocorreu na execução.
