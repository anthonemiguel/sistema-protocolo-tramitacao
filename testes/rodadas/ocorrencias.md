# Ocorrências durante as rodadas

## Item 1. Recarga do banco durante a rodada 1 (05/12/2026)

- Às 21:59, os dados de demonstração foram recarregados no Render com o Build Command `pip install -r requirements.txt && python database/seed.py` (recarga completa), como preparação das rodadas.
- Às 22:08, um envio ao GitHub (commit ee112ab) disparou uma publicação automática no Render ("New commit via Auto-Deploy"), que entrou no ar às 22:09. O Build Command ainda era o da recarga completa; ele só voltou para `... seed.py --se-vazio` às 22:18 ("Build command updated").
- Efeito na rodada 1: o banco foi apagado e recriado entre 22:08 e 22:11. A consulta feita às 22:08:49 terminou em "Internal Server Error"; o documento 2026/00015 criado às 22:08:43 deixou de existir; a numeração recomeçou e o número 2026/00015 foi atribuído a outro documento às 22:11, no mesmo endereço interno (/documentos/19), o primeiro livre após os 18 documentos de demonstração.
- Natureza: falha de operação da publicação, não da regra de numeração. A sequência de números gerada pelo sistema esteve correta em todos os protocolos feitos sem recarga no intervalo (2026/00016 a 2026/00019).
- Correção aplicada (commit cb81f24): `database/seed.py` passou a recriar o banco apenas com a opção explícita `--recriar`; sem opção, nunca apaga dados. A publicação desse commit (22:20) manteve os documentos 2026/00015 a 2026/00019.
- Medida de processo: os arquivos de cada rodada passam a ser enviados ao GitHub somente após o fim da rodada, para que nenhuma publicação ocorra durante a execução.
