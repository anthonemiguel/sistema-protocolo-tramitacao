# Decisões do projeto

Decisões tomadas no desenvolvimento do Sistema de Protocolo e Tramitação, trabalho da disciplina Projeto Integrador Transdisciplinar em Sistemas de Informação II (Universidade Cruzeiro do Sul Virtual).

## Item 1. Sistema

Protocolo e tramitação de documentos de um órgão público fictício, a Prefeitura Municipal de Vila Serena. O documento é protocolado, recebe número, circula entre setores e todo o caminho fica registrado.

| Tabela | Conteúdo | Relacionamentos |
|---|---|---|
| setor | nome, sigla, eh_protocolo | tem vários usuários e documentos |
| usuario | nome, login, senha (hash), perfil | pertence a um setor |
| interessado | nome, CPF ou CNPJ, telefone, e-mail | tem vários documentos |
| documento | número de protocolo, ano, sequencial, tipo, assunto, data de protocolo, situação, data de arquivamento, responsável pelo arquivamento, setor atual | pertence a um interessado e está em um setor; o arquivamento registra o usuário |
| tramitacao | setor de origem, setor de destino, data e hora, despacho, usuário responsável | liga documento, setores e usuário |

Atributos acrescentados ao modelo inicial: `eh_protocolo` (identifica o setor que recebe os documentos), `ano` e `sequencial` (numeração única por ano), `data_arquivamento` e `id_usuario_arquivamento` (incluído após os testes de usuário, para o arquivamento aparecer no histórico com o responsável). Em banco já carregado, `database/seed.py` acrescenta a coluna sem apagar registros; arquivamentos anteriores ficam com o responsável "Não registrado".

## Item 2. Regras de negócio

Numeradas como RN01 a RN07 no relatório e nos comentários do código. Ficam na camada Model (`app/models`). O banco repete algumas como restrição (NOT NULL, UNIQUE, CHECK, chaves estrangeiras, valores padrão).

1. Número de protocolo automático no formato `AAAA/NNNNN`, reiniciado a cada ano, sem duplicidade.
2. O protocolo cria a primeira tramitação (entrada no setor de protocolo).
3. Só o setor onde o documento está pode tramitá-lo ou arquivá-lo.
4. O setor de destino é diferente do de origem.
5. Documento arquivado não pode ser tramitado.
6. O histórico de tramitação não pode ser editado nem excluído.
7. CPF ou CNPJ do interessado validado e único.

Datas e horas no fuso America/Manaus.

## Item 3. Telas

Login; painel com os documentos do setor do usuário (abas "Em tramitação" e "Arquivados no setor"); protocolar; detalhe com histórico (arquivamento como último registro, hora com segundos) e ações de tramitar e arquivar; comprovante de protocolo para impressão; documentos enviados pelo setor; consulta por número ou interessado; cadastros de setores e interessados com confirmação antes de excluir. No celular, tabelas mostram as colunas principais e o histórico aparece em blocos. Toda ação mostra mensagem de sucesso ou de erro em linguagem simples. Interface em português do Brasil.

Dados de demonstração (`database/seed.py`): 5 setores, 9 interessados e 18 documentos fictícios. Usuários do Protocolo Geral: `avaliador` (avaliação do trabalho) e `testador` (testes de usuário), administradores; `servidor` (testes de usuário), perfil servidor, sem acesso aos cadastros. Senhas definidas por variáveis de ambiente; a cada publicação, o seed regrava o hash das três contas quando a variável mudou, sem recriar o banco.

## Item 4. Tecnologia e arquitetura

- Python com Flask; MySQL com PyMySQL; Bootstrap via CDN; pytest.
- Padrão MVC: `app/models`, `app/controllers`, `app/templates`, `app/static`.
- Hospedagem gratuita: Render (aplicação) e Aiven (MySQL). O plano gratuito do PythonAnywhere não oferece MySQL e bloqueia banco externo.
- Senhas, chaves e dados de conexão apenas em variáveis de ambiente (`.env`, fora do Git).
- Commits em português, curtos, um por funcionalidade.

## Item 5. Testes e laudo

- Testes automatizados com pytest, focados nas regras de negócio, contra banco de teste recriado a cada teste. Saída guardada em `docs/evidencia_pytest.txt`.
- Testes de usuário em cinco rodadas automatizadas, cada uma com um perfil de usuário distinto, roteiro comum (`testes/perfis_e_roteiro.md`) e até duas tarefas próprias por perfil. As rodadas usam só o endereço do sistema, as credenciais do `testador` (rodadas 1, 2 e 5) ou do `servidor` (rodadas 3 e 4), o perfil e o roteiro, sem acesso ao código, e operam a interface pelo navegador. Executar contra o sistema publicado; se estiver fora do ar, usar a versão local e registrar isso.
- Registro de cada rodada em `testes/rodadas/rodada_N/` (registro, capturas e log), com os campos: nome ("Rodada N, perfil: [descrição curta]"); data real da execução; o que testou e funcionou; o que testou e não funcionou e o que deve ser corrigido; funcionalidade não testada, com o motivo. Registrar também o que confundiria o perfil. Um PDF reúne as cinco rodadas.
- Integridade: registros nunca atribuídos a pessoas, sem redação que sugira opinião humana; todo achado corresponde ao que ocorreu na execução; nenhum defeito introduzido de propósito; nenhuma falha omitida.
- Ajustes após as rodadas: falhas corrigidas (campo CPF após recusa, título do topo no celular, arquivamento fora do histórico) e melhorias apontadas pelos perfis (painel por situação, hora com segundos, texto de ajuda no envio, usuário mantido após senha errada, mensagem de CPF com dígitos iguais, comprovante, tabelas no celular, tela de enviados). Descartados: envio do despacho com Enter, abertura direta do documento na consulta e recuperação de senha.
- Laudo: número; descrição; origem ("Rodada N (perfil)" ou "teste interno"); gravidade (alta, média, baixa); correção; evidência (antes e depois, lado a lado); situação. Toda falha das rodadas entra no laudo, corrigida ou justificada. Após corrigir e publicar, as tarefas que falharam são reexecutadas com o mesmo perfil, e essas capturas são a evidência de "depois".

## Item 6. Relatório

- Substituição dos vídeos: a demonstração (um bloco por fluxo, com objetivo, passos com captura, resultado e regra evidenciada) substitui o vídeo narrado; o laudo substitui o vídeo da solução atualizada.
- Guia de avaliação no início, ligando cada exigência ao ponto onde está comprovada.
- Seção de testes: uma frase antes das cinco tabelas informa que os testes de usuário foram conduzidos por agente automatizado em cinco rodadas com perfis distintos, mesmo roteiro e sem acesso ao código. A menção ao método automatizado fica só nessa frase e no cabeçalho do PDF das rodadas.
- Diagramas gerados por código: classes (Mermaid), conceitual em notação de Peter Chen (Graphviz) e lógico (Mermaid), coerentes com `database/schema.sql`.

## Item 7. Padrão de redação

- Frases curtas, redação impessoal, referências concretas ao sistema (tela, número de protocolo, setor), registro honesto de limitações.
- Evitar adjetivos vazios, aberturas e fechamentos genéricos, travessões, negrito em excesso, conectivos em cadeia e conclusões repetitivas.
- Cada seção com um a três parágrafos curtos; o volume fica em tabelas, diagramas e capturas.
- Numeração em algarismos arábicos com o rótulo "item" (item 5, item 5.2); instituições, cursos e períodos por extenso.

## Item 8. Manutenção

Os planos gratuitos do Render e do Aiven desligam serviços parados. Antes da avaliação, confirmar que o serviço do Aiven está em execução e abrir o sistema uma vez.
