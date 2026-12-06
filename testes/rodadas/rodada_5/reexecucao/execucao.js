// Reexecução da Rodada 5 (perfil: conferente de histórico).
// Uso: SENHA=... node execucao.js   (a senha é lida de process.env.SENHA)
// Variáveis opcionais para retomar uma execução interrompida:
//   INICIO=5 (pula 5A e 2/3), DOC23=AAAA/NNNNN, DOC5=AAAA/NNNNN
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const BASE = 'https://sistema-protocolo-tramitacao.onrender.com';
const CAP = path.join(__dirname, 'saida', 'capturas');
fs.mkdirSync(CAP, { recursive: true });

const SUFIXO = ' - R5 reexecução';
const ASSUNTO_23 = 'Pedido de certidão negativa de débitos' + SUFIXO;
const ASSUNTO_5 = 'Comunicação de mudança de endereço' + SUFIXO;
const DESPACHO_23 = 'Para análise e emissão da certidão.';

let nCap = Number(process.env.NCAP || 0);
const hora = () => new Date().toLocaleString('pt-BR', { timeZone: 'America/Manaus', hour12: false });
const log = (tarefa, msg) => console.log(`[${hora()}] [${tarefa}] ${msg}`);
const dialogos = [];

async function captura(p, tarefa, desc) {
  nCap++;
  const nome = `${String(nCap).padStart(2, '0')}_tarefa${tarefa}_${desc}.png`;
  await p.screenshot({ path: path.join(CAP, nome), fullPage: true });
  log(tarefa, `Captura: ${nome}`);
  return nome;
}

async function alertas(p) {
  return p.$$eval('main .alert, main .invalid-feedback, main .text-danger', els => els.map(e => e.innerText.trim()).filter(Boolean));
}

async function campos(p) {
  return p.$$eval('main dl dt', dts => dts.map(dt => [dt.innerText.trim(), dt.nextElementSibling ? dt.nextElementSibling.innerText.trim() : '']));
}

async function historico(p) {
  return p.$$eval('main table tbody tr', trs => trs.map(tr => [...tr.querySelectorAll('td')].map(td => td.innerText.trim())));
}

function parseDataHora(s) {
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return null;
  return { t: new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], +(m[6] || 0)).getTime(), segundos: m[6] !== undefined };
}

function conferir(tarefa, linhas) {
  log(tarefa, `Histórico com ${linhas.length} linha(s):`);
  linhas.forEach((l, i) => log(tarefa, `  Linha ${i + 1}: Data e hora="${l[0]}" | Origem="${l[1]}" | Destino="${l[2]}" | Despacho="${l[3]}" | Responsável="${l[4]}"`));
  const problemas = [];
  linhas.forEach((l, i) => {
    const d = parseDataHora(l[0]);
    if (!d) problemas.push(`linha ${i + 1}: data/hora em formato não reconhecido ("${l[0]}")`);
    else if (!d.segundos) problemas.push(`linha ${i + 1}: hora sem segundos ("${l[0]}")`);
    if (!l[4]) problemas.push(`linha ${i + 1}: responsável vazio`);
    if (i > 0) {
      const ant = parseDataHora(linhas[i - 1][0]);
      if (d && ant && d.t < ant.t) problemas.push(`linha ${i + 1}: data/hora anterior à da linha ${i}`);
      if (linhas[i - 1][2] !== l[1]) problemas.push(`linha ${i + 1}: origem "${l[1]}" difere do destino da linha ${i} ("${linhas[i - 1][2]}")`);
    }
  });
  log(tarefa, problemas.length ? `Conferência automática: ${problemas.join('; ')}` : 'Conferência automática: datas em ordem crescente, todas com segundos, cada destino igual à origem da linha seguinte, responsável preenchido em todas as linhas.');
  return problemas;
}

async function irConsulta(p, numero) {
  await p.getByRole('navigation').getByRole('link', { name: 'Consulta', exact: true }).click();
  await p.waitForLoadState('networkidle');
  await p.getByLabel('Número de protocolo').fill(numero);
  await p.getByRole('button', { name: 'Consultar', exact: true }).click();
  await p.waitForLoadState('networkidle');
  log('-', `Consulta por ${numero}: ${(await p.innerText('main')).split('\n').filter(s => /encontrado/.test(s)).join(' ')}`);
  await p.getByRole('main').getByRole('link', { name: numero, exact: true }).click();
  await p.waitForLoadState('networkidle');
}

async function protocolar(p, tarefa, interessado, tipo, assunto) {
  await p.getByRole('navigation').getByRole('link', { name: 'Protocolar', exact: true }).click();
  await p.waitForLoadState('networkidle');
  log(tarefa, `Tela "${await p.locator('main h1').innerText()}". Preenchido: Interessado="${interessado}", Tipo="${tipo}", Assunto="${assunto}".`);
  await p.getByLabel('Interessado').selectOption({ label: interessado });
  await p.getByLabel('Tipo').selectOption({ label: tipo });
  await p.getByLabel('Assunto').fill(assunto);
  await captura(p, tarefa, 'formulario_protocolar_preenchido');
  await p.getByRole('button', { name: 'Protocolar', exact: true }).click();
  await p.waitForLoadState('networkidle');
  const h1 = await p.locator('main h1').innerText();
  log(tarefa, `Após clicar em "Protocolar": URL=${p.url().replace(BASE, '')}; título="${h1}"; mensagens=${JSON.stringify(await alertas(p))}`);
  const numero = (h1.match(/\d{4}\/\d{5}/) || [null])[0];
  return numero;
}

async function telaDocumento(p, tarefa) {
  const h1 = await p.locator('main h1').innerText();
  log(tarefa, `Título: "${h1.replace(/\n/g, ' ')}"`);
  for (const [k, v] of await campos(p)) log(tarefa, `  Campo ${k}: "${v}"`);
  log(tarefa, `Mensagens/avisos: ${JSON.stringify(await alertas(p))}`);
  const notas = await p.$$eval('main p.small, main p.text-muted', els => els.map(e => e.innerText.trim()));
  if (notas.length) log(tarefa, `Notas: ${JSON.stringify(notas)}`);
  return h1;
}

async function inventario(p, tarefa, onde) {
  const els = await p.$$eval('main a, main button, main input, main select, main textarea, main [onclick], main [contenteditable], main [role=button], main svg, main i, main img', els =>
    els.filter(e => e.offsetParent !== null || e.tagName === 'svg').map(e => `${e.tagName.toLowerCase()}${e.type ? '[' + e.type + ']' : ''} "${(e.innerText || e.value || e.getAttribute('aria-label') || e.title || '').trim().slice(0, 60)}"${e.getAttribute('href') ? ' -> ' + e.getAttribute('href') : ''}`));
  log(tarefa, `Elementos interativos/ícones visíveis em ${onde}: ${els.length ? els.join('; ') : 'nenhum'}`);
  const suspeitos = await p.$$eval('main *', els => els.filter(e => /editar|alterar|excluir|apagar|remover|corrigir|deletar/i.test((e.getAttribute('title') || '') + ' ' + (e.getAttribute('aria-label') || '') + ' ' + (e.children.length === 0 ? e.innerText || '' : ''))).map(e => e.tagName + ': ' + (e.innerText || e.title || e.getAttribute('aria-label') || '').trim().slice(0, 80)));
  log(tarefa, `Elementos com texto/título contendo editar/alterar/excluir/apagar/remover/corrigir/deletar em ${onde}: ${suspeitos.length ? suspeitos.join('; ') : 'nenhum'}`);
  const tab = await p.$$eval('main table', ts => ts.map(t => t.querySelectorAll('a,button,input,select,textarea,[contenteditable],[onclick]').length));
  log(tarefa, `Links/botões/campos dentro da(s) tabela(s) do histórico em ${onde}: ${tab.join(', ') || 'sem tabela'}`);
  return els;
}

async function testarCliquesLinhas(p, tarefa, onde) {
  const linhas = p.locator('main table tbody tr');
  const n = await linhas.count();
  const antes = JSON.stringify(await historico(p));
  const url = p.url();
  const dlgAntes = dialogos.length;
  for (let i = 0; i < n; i++) {
    await linhas.nth(i).click();
    await linhas.nth(i).dblclick();
    const celulas = linhas.nth(i).locator('td');
    for (let j = 0; j < await celulas.count(); j++) await celulas.nth(j).dblclick();
    await p.waitForTimeout(300);
  }
  const depois = JSON.stringify(await historico(p));
  const editaveis = await p.$$eval('main table input, main table textarea, main table select, main [contenteditable=true], .modal.show', e => e.length);
  log(tarefa, `${onde}: clique simples e clique duplo em ${n} linha(s) e em cada célula. URL antes=${url.replace(BASE, '')}, depois=${p.url().replace(BASE, '')}; caixas de diálogo abertas=${dialogos.length - dlgAntes}; campos editáveis/janelas surgidas=${editaveis}; conteúdo do histórico ${antes === depois ? 'inalterado' : 'ALTERADO'}.`);
}

(async () => {
  const navegador = await chromium.launch();
  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('dialog', async d => {
    dialogos.push(d.message());
    log('-', `Caixa de diálogo do navegador (${d.type()}): "${d.message()}" -> aceita (OK)`);
    await d.accept();
  });

  // Login
  log('-', 'Abrindo o sistema (primeiro acesso, timeout de 120 s).');
  await p.goto(BASE, { timeout: 120000 });
  log('-', `Tela de login: "${(await p.innerText('body')).split('\n').filter(Boolean).slice(0, 3).join(' / ')}"`);
  await p.getByLabel('Usuário').fill('testador');
  await p.getByLabel('Senha').fill(process.env.SENHA);
  log('-', 'Usuário "testador" e senha [senha omitida] preenchidos; clique em "Entrar".');
  await p.getByRole('button', { name: 'Entrar', exact: true }).click();
  await p.waitForLoadState('networkidle');
  log('-', `Após login: URL=${p.url().replace(BASE, '')}; usuário exibido: "${await p.locator('nav .navbar-text').innerText()}"`);

  const inicio = process.env.INICIO || '5A';
  let doc23 = process.env.DOC23, doc5 = process.env.DOC5;

  if (inicio === '5A') {
    // ===== Tarefa 5A =====
    log('5A', 'Menu "Consulta", número 2025/00003, "Consultar", clique no número na lista.');
    await irConsulta(p, '2025/00003');
    await telaDocumento(p, '5A');
    const h5a = await historico(p);
    conferir('5A', h5a);
    const ult = h5a[h5a.length - 1];
    log('5A', `Último registro: destino="${ult[2]}", responsável="${ult[4]}".`);
    const tramitarExiste = await p.getByRole('button', { name: 'Tramitar', exact: true }).count();
    log('5A', `Botão "Tramitar" presente: ${tramitarExiste ? 'sim' : 'não'}.`);
    await captura(p, '5A', 'documento_2025_00003_historico');

    // ===== Tarefas 2 e 3 =====
    doc23 = await protocolar(p, '2e3', 'Joaquim Pereira Lobo (527.114.830-02)', 'Requerimento', ASSUNTO_23);
    log('2e3', `Número gerado: ${doc23}`);
    await telaDocumento(p, '2e3');
    conferir('2e3', await historico(p));
    await captura(p, '2e3', 'documento_protocolado');
    log('2e3', `Tramitar: Setor de destino="Secretaria de Finanças (SEFIN)", Despacho="${DESPACHO_23}", clique em "Tramitar".`);
    await p.getByLabel('Setor de destino').selectOption({ label: 'Secretaria de Finanças (SEFIN)' });
    await p.getByLabel('Despacho').fill(DESPACHO_23);
    await captura(p, '2e3', 'tramitacao_preenchida');
    const dlg23 = dialogos.length;
    await p.getByRole('button', { name: 'Tramitar', exact: true }).click();
    await p.waitForLoadState('networkidle');
    log('2e3', `Caixas de confirmação ao tramitar: ${dialogos.length - dlg23}. Após tramitar: URL=${p.url().replace(BASE, '')}; título="${(await p.locator('main h1').innerText()).replace(/\n/g, ' ')}"; mensagens=${JSON.stringify(await alertas(p))}`);
    await captura(p, '2e3', 'apos_tramitar');
    log('2e3', 'Conferência do histórico: menu "Consulta" pelo número.');
    await irConsulta(p, doc23);
    await telaDocumento(p, '2e3');
    conferir('2e3', await historico(p));
    await captura(p, '2e3', 'historico_apos_envio_sefin');
  }

  // ===== Tarefa 5 =====
  if (!doc5) {
    doc5 = await protocolar(p, '5', 'Helena Castro Viana (835.270.164-90)', 'Requerimento', ASSUNTO_5);
    log('5', `Número gerado: ${doc5}`);
    await telaDocumento(p, '5');
    await captura(p, '5', 'documento_protocolado');
    log('5', 'Clique em "Arquivar documento".');
    const dlg5 = dialogos.length;
    await p.getByRole('button', { name: 'Arquivar documento', exact: true }).click();
    await p.waitForLoadState('networkidle');
    log('5', `Caixas de confirmação ao arquivar: ${dialogos.length - dlg5}${dialogos.length > dlg5 ? ' (texto: "' + dialogos[dialogos.length - 1] + '")' : ''}. Após arquivar: URL=${p.url().replace(BASE, '')}; título="${(await p.locator('main h1').innerText()).replace(/\n/g, ' ')}"; mensagens=${JSON.stringify(await alertas(p))}`);
    await captura(p, '5', 'apos_arquivar');
  }
  log('5', 'Conferência: menu "Consulta" pelo número.');
  await irConsulta(p, doc5);
  await telaDocumento(p, '5');
  const h5 = await historico(p);
  conferir('5', h5);
  const u5 = h5[h5.length - 1];
  log('5', `Último registro: data/hora="${u5[0]}", origem="${u5[1]}", destino="${u5[2]}", despacho="${u5[3]}", responsável="${u5[4]}".`);
  log('5', `Formulário/botão "Tramitar" presente: ${await p.getByRole('button', { name: 'Tramitar', exact: true }).count() ? 'sim' : 'não'}; campo "Setor de destino" presente: ${await p.getByLabel('Setor de destino').count() ? 'sim' : 'não'}; botão "Arquivar documento" presente: ${await p.getByRole('button', { name: 'Arquivar documento', exact: true }).count() ? 'sim' : 'não'}.`);
  await captura(p, '5', 'documento_arquivado_historico');
  await p.getByRole('navigation').getByRole('link', { name: 'Painel', exact: true }).click();
  await p.waitForLoadState('networkidle');
  await p.getByRole('main').getByRole('link', { name: 'Arquivados no setor', exact: true }).click();
  await p.waitForLoadState('networkidle');
  const linhaArq = await p.$$eval('main table tbody tr', (trs, n) => trs.map(t => t.innerText.replace(/\t/g, ' | ')).filter(t => t.includes(n)), doc5);
  log('5', `Painel > "Arquivados no setor": linha do documento ${doc5}: ${JSON.stringify(linhaArq)}`);
  await captura(p, '5', 'painel_arquivados_no_setor');

  // ===== Tarefa 5B (tela do documento) =====
  await irConsulta(p, doc5);
  await inventario(p, '5B', `tela do documento ${doc5}`);
  await testarCliquesLinhas(p, '5B', `tela do documento ${doc5}`);
  await captura(p, '5B', 'tela_documento_apos_cliques_duplos');

  // ===== Tarefa 7 =====
  log('7', 'Clique em "Imprimir comprovante" na tela do documento.');
  const [nova] = await Promise.all([
    ctx.waitForEvent('page', { timeout: 5000 }).catch(() => null),
    p.getByRole('link', { name: 'Imprimir comprovante', exact: true }).click(),
  ]);
  const c = nova || p;
  await c.waitForLoadState('networkidle');
  log('7', `Comprovante aberto ${nova ? 'em nova aba' : 'na mesma aba'}: URL=${c.url().replace(BASE, '')}`);
  log('7', `Texto do comprovante:\n${(await c.innerText('body')).split('\n').filter(s => s.trim()).map(s => '      ' + s.replace(/\t/g, ' | ')).join('\n')}`);
  const hc = await historico(c);
  conferir('7', hc);
  const botaoImprimir = c.getByRole('button', { name: 'Imprimir', exact: true });
  log('7', `Botão "Imprimir" presente: ${await botaoImprimir.count() ? 'sim' : 'não'}.`);
  await captura(c, '7', 'comprovante_documento_arquivado');
  if (await botaoImprimir.count()) {
    await c.evaluate(() => { window.__impressoes = 0; const orig = window.print; window.print = function () { window.__impressoes++; }; });
    await botaoImprimir.click();
    await c.waitForTimeout(500);
    log('7', `Clique em "Imprimir": chamadas à função de impressão do navegador registradas=${await c.evaluate(() => window.__impressoes)} (a janela de impressão não é exibida no navegador automatizado; a chamada foi interceptada para contagem).`);
  }
  await c.emulateMedia({ media: 'print' });
  await captura(c, '7', 'comprovante_visualizacao_impressao');
  const ocultosImpressao = await c.$$eval('button, a', els => els.filter(e => e.offsetParent !== null).map(e => (e.innerText || '').trim()).filter(Boolean));
  log('7', `Com mídia de impressão emulada, botões/links ainda visíveis: ${ocultosImpressao.length ? ocultosImpressao.join('; ') : 'nenhum'}.`);
  await c.emulateMedia({ media: 'screen' });

  // ===== Tarefa 5B (comprovante) =====
  await inventario(c, '5B', `comprovante do documento ${doc5}`);
  await testarCliquesLinhas(c, '5B', `comprovante do documento ${doc5}`);
  await captura(c, '5B', 'comprovante_apos_cliques_duplos');

  // 5B também na tela e no comprovante do documento 2025/00003
  if (c !== p) await c.close(); else await c.goBack();
  await irConsulta(p, '2025/00003');
  await inventario(p, '5B', 'tela do documento 2025/00003');
  await testarCliquesLinhas(p, '5B', 'tela do documento 2025/00003');
  await p.getByRole('link', { name: 'Imprimir comprovante', exact: true }).click();
  await p.waitForLoadState('networkidle');
  await inventario(p, '5B', 'comprovante do documento 2025/00003');
  await testarCliquesLinhas(p, '5B', 'comprovante do documento 2025/00003');
  await captura(p, '5B', 'comprovante_2025_00003_apos_cliques_duplos');

  log('-', `Fim. Documentos criados: tarefas 2 e 3 = ${doc23 || '(não criado nesta execução)'}; tarefa 5 = ${doc5}. Total de caixas de diálogo: ${dialogos.length}.`);
  await navegador.close();
})().catch(e => { log('ERRO', e.stack); process.exit(1); });
