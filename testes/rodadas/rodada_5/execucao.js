// Rodada 5 - perfil: conferente de histórico
// Execução: SENHA=[senha omitida] node saida/execucao.js  (a partir da pasta da rodada)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'https://sistema-protocolo-tramitacao.onrender.com';
const CAP = path.join(__dirname, 'capturas');
const LOG = path.join(__dirname, '..', 'exec_log.txt'); // log bruto, consolidado depois em saida/log.txt
fs.mkdirSync(CAP, { recursive: true });

const hora = () => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Manaus', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date());
const log = (tarefa, acao, tela, cap) => {
  const linha = `[${hora()}] Tarefa ${tarefa}\n  Ação: ${acao}\n  Tela: ${tela}\n  Captura: ${cap || '-'}\n`;
  fs.appendFileSync(LOG, linha + '\n');
  console.log(linha);
};
let n = 0;
let page;
const shot = async (tarefa, desc) => {
  n++;
  const nome = `${String(n).padStart(2, '0')}_tarefa${tarefa}_${desc}.png`;
  await page.screenshot({ path: path.join(CAP, nome), fullPage: true });
  return nome;
};
const main = () => page.locator('main');
const textoMain = async () => (await main().innerText()).replace(/\n+/g, ' | ').trim();
const nav = () => page.locator('nav');
const menu = async (rotulo) => { await nav().getByRole('link', { name: rotulo, exact: true }).click(); await page.waitForLoadState('load'); };
let dialogos = [];

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  page = await ctx.newPage();
  page.setDefaultTimeout(60000);
  page.on('dialog', async d => {
    dialogos.push(`${d.type()}: "${d.message()}"`);
    fs.appendFileSync(LOG, `[${hora()}] Caixa do navegador (${d.type()}): "${d.message()}" -> aceita (OK)\n\n`);
    await d.accept();
  });

  // ---------- Tarefa 1 ----------
  await page.goto(BASE, { timeout: 120000, waitUntil: 'load' });
  let c = await shot(1, 'tela_login');
  log(1, 'Acesso ao endereço do sistema.', `URL ${page.url()}. Texto: ${(await page.locator('body').innerText()).replace(/\n+/g, ' | ')}`, c);
  await page.getByLabel('Usuário', { exact: true }).fill('testador');
  await page.getByLabel('Senha', { exact: true }).fill(process.env.SENHA);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForLoadState('load');
  c = await shot(1, 'painel_apos_login');
  log(1, 'Usuário "testador" e senha [senha omitida] preenchidos; clique em "Entrar".', `URL ${page.url()}. Texto: ${await textoMain()}`, c);

  // ---------- Tarefa 2 ----------
  await menu('Protocolar');
  const INTERESSADO = 'Helena Castro Viana';
  const ASSUNTO1 = 'Pedido de certidão negativa de débitos - R5';
  await page.getByLabel('Interessado', { exact: true }).selectOption({ label: 'Helena Castro Viana (835.270.164-90)' });
  await page.getByLabel('Tipo', { exact: true }).selectOption({ label: 'Requerimento' });
  await page.getByLabel('Assunto', { exact: true }).fill(ASSUNTO1);
  c = await shot(2, 'formulario_preenchido');
  log(2, `Menu "Protocolar"; Interessado "Helena Castro Viana (835.270.164-90)", Tipo "Requerimento", Assunto "${ASSUNTO1}".`, `URL ${page.url()}. Formulário preenchido.`, c);
  await page.getByRole('button', { name: 'Protocolar', exact: true }).click();
  await page.waitForLoadState('load');
  const titulo1 = await page.locator('main h1, main h2').first().innerText();
  const num1 = (titulo1.match(/\d{4}\/\d{5}/) || [''])[0];
  c = await shot(2, 'documento_protocolado');
  log(2, 'Clique em "Protocolar".', `URL ${page.url()}. Número exibido: ${num1}. Texto: ${await textoMain()}`, c);

  // ---------- Tarefa 3 ----------
  const DESPACHO1 = 'Encaminhado à Secretaria de Finanças para emissão da certidão - R5';
  await page.getByLabel('Setor de destino', { exact: true }).selectOption({ label: 'Secretaria de Finanças (SEFIN)' });
  await page.getByLabel('Despacho', { exact: true }).fill(DESPACHO1);
  c = await shot(3, 'tramitacao_preenchida');
  log(3, `No documento ${num1}: Setor de destino "Secretaria de Finanças (SEFIN)", Despacho "${DESPACHO1}".`, 'Campos preenchidos.', c);
  await page.getByRole('button', { name: 'Tramitar', exact: true }).click();
  await page.waitForLoadState('load');
  c = await shot(3, 'documento_apos_tramitar');
  log(3, 'Clique em "Tramitar".', `URL ${page.url()}. Texto: ${await textoMain()}`, c);
  await menu('Painel');
  const painelTxt = await textoMain();
  c = await shot(3, 'painel_apos_tramitar');
  log(3, 'Menu "Painel".', `O número ${num1} ${painelTxt.includes(num1) ? 'APARECE' : 'não aparece'} na lista "Documentos em Protocolo Geral (PROT)". Texto: ${painelTxt}`, c);

  // ---------- Tarefa 4 ----------
  await menu('Consulta');
  await page.getByLabel('Número de protocolo', { exact: true }).fill(num1);
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await page.waitForLoadState('load');
  let t = await textoMain();
  c = await shot(4, 'consulta_por_numero');
  log(4, `Menu "Consulta"; campo "Número de protocolo" = ${num1}; clique em "Consultar".`, `URL ${page.url()}. Texto: ${t}`, c);
  await main().getByRole('link', { name: num1, exact: true }).click();
  await page.waitForLoadState('load');
  c = await shot(4, 'documento_aberto_pela_consulta_numero');
  log(4, `Clique no link ${num1} do resultado.`, `URL ${page.url()}. Texto: ${await textoMain()}`, c);
  await menu('Consulta');
  await page.getByLabel('Ou interessado (nome, CPF ou CNPJ)', { exact: true }).fill(INTERESSADO);
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await page.waitForLoadState('load');
  t = await textoMain();
  c = await shot(4, 'consulta_por_interessado');
  log(4, `Menu "Consulta"; campo "Ou interessado (nome, CPF ou CNPJ)" = "${INTERESSADO}"; clique em "Consultar".`, `O número ${num1} ${t.includes(num1) ? 'aparece' : 'NÃO aparece'} no resultado. Texto: ${t}`, c);
  await main().getByRole('link', { name: num1, exact: true }).click();
  await page.waitForLoadState('load');
  c = await shot(4, 'documento_aberto_pela_consulta_interessado');
  log(4, `Clique no link ${num1} do resultado.`, `URL ${page.url()}. Texto: ${await textoMain()}`, c);

  // ---------- Tarefa 5 ----------
  await menu('Protocolar');
  const ASSUNTO2 = 'Pedido de poda de árvore em via pública - R5';
  await page.getByLabel('Interessado', { exact: true }).selectOption({ label: 'Joaquim Pereira Lobo (527.114.830-02)' });
  await page.getByLabel('Tipo', { exact: true }).selectOption({ label: 'Requerimento' });
  await page.getByLabel('Assunto', { exact: true }).fill(ASSUNTO2);
  await page.getByRole('button', { name: 'Protocolar', exact: true }).click();
  await page.waitForLoadState('load');
  const num2 = ((await page.locator('main h1, main h2').first().innerText()).match(/\d{4}\/\d{5}/) || [''])[0];
  c = await shot(5, 'segundo_documento_protocolado');
  log(5, `Menu "Protocolar"; Interessado "Joaquim Pereira Lobo (527.114.830-02)", Tipo "Requerimento", Assunto "${ASSUNTO2}"; clique em "Protocolar".`, `Número exibido: ${num2}. Texto: ${await textoMain()}`, c);
  dialogos = [];
  await page.getByRole('button', { name: 'Arquivar documento', exact: true }).click();
  await page.waitForLoadState('load');
  await page.waitForTimeout(1000);
  c = await shot(5, 'documento_arquivado');
  log(5, 'Clique em "Arquivar documento".', `Caixas de confirmação exibidas: ${dialogos.length ? dialogos.join('; ') : 'nenhuma'}. URL ${page.url()}. Texto: ${await textoMain()}`, c);
  const temSelect = await page.getByLabel('Setor de destino', { exact: true }).count();
  const temTramitar = await page.getByRole('button', { name: 'Tramitar', exact: true }).count();
  const botoes = await main().locator('button, input[type=submit], a').allInnerTexts();
  c = await shot(5, 'verificacao_envio_bloqueado');
  log(5, 'Procura, na tela do documento arquivado, de campo "Setor de destino" e botão "Tramitar".', `Campo "Setor de destino": ${temSelect ? 'presente' : 'ausente'}; botão "Tramitar": ${temTramitar ? 'presente' : 'ausente'}. Botões/links na área principal: ${JSON.stringify(botoes)}.`, c);

  // ---------- Tarefa 6 ----------
  await menu('Interessados');
  const linhaHelena = main().locator('tr', { hasText: 'Helena Castro Viana' });
  const cpfExistente = (await linhaHelena.locator('td').nth(1).innerText()).trim();
  const listaAntes = await main().locator('tbody tr').count();
  log(6, 'Menu "Interessados"; leitura do CPF de "Helena Castro Viana" na lista.', `CPF copiado da tela: ${cpfExistente}. Linhas na lista: ${listaAntes}.`, '-');
  await main().getByRole('link', { name: 'Novo interessado', exact: true }).click();
  await page.waitForLoadState('load');
  await page.getByLabel('Nome ou razão social', { exact: true }).fill('Teste CPF inválido - R5');
  await page.getByLabel('CPF ou CNPJ', { exact: true }).fill('123.456.789-00');
  await page.getByLabel('Telefone', { exact: true }).fill('(92) 90000-0005');
  c = await shot(6, 'cpf_invalido_preenchido');
  log(6, 'Clique em "Novo interessado"; Nome "Teste CPF inválido - R5", CPF "123.456.789-00" (dígitos verificadores incorretos), Telefone "(92) 90000-0005".', 'Formulário preenchido.', c);
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await page.waitForLoadState('load');
  c = await shot(6, 'cpf_invalido_resultado');
  log(6, 'Clique em "Salvar".', `URL ${page.url()}. Texto: ${await textoMain()}`, c);
  await menu('Interessados');
  await main().getByRole('link', { name: 'Novo interessado', exact: true }).click();
  await page.waitForLoadState('load');
  await page.getByLabel('Nome ou razão social', { exact: true }).fill('Teste CPF duplicado - R5');
  await page.getByLabel('CPF ou CNPJ', { exact: true }).fill(cpfExistente);
  await page.getByLabel('Telefone', { exact: true }).fill('(92) 90000-0005');
  c = await shot(6, 'cpf_duplicado_preenchido');
  log(6, `Menu "Interessados" > "Novo interessado"; Nome "Teste CPF duplicado - R5", CPF "${cpfExistente}" (copiado da lista), Telefone "(92) 90000-0005".`, 'Formulário preenchido.', c);
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  await page.waitForLoadState('load');
  c = await shot(6, 'cpf_duplicado_resultado');
  log(6, 'Clique em "Salvar".', `URL ${page.url()}. Texto: ${await textoMain()}`, c);
  await menu('Interessados');
  const listaDepois = await main().locator('tbody tr').count();
  const temR5 = (await textoMain()).includes('- R5');
  c = await shot(6, 'lista_interessados_apos_tentativas');
  log(6, 'Menu "Interessados" para conferir a lista.', `Linhas antes: ${listaAntes}; depois: ${listaDepois}; algum nome com "- R5": ${temR5 ? 'sim' : 'não'}.`, c);

  // ---------- Tarefa 5A ----------
  await menu('Consulta');
  await page.getByLabel('Número de protocolo', { exact: true }).fill('2025/00003');
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await page.waitForLoadState('load');
  c = await shot('5A', 'consulta_2025_00003');
  log('5A', 'Menu "Consulta"; Número de protocolo "2025/00003"; clique em "Consultar".', `Texto: ${await textoMain()}`, c);
  await main().getByRole('link', { name: '2025/00003', exact: true }).click();
  await page.waitForLoadState('load');
  c = await shot('5A', 'documento_2025_00003');
  const campos = await main().locator('dt, dd').allInnerTexts();
  const linhas = await main().locator('table tbody tr').evaluateAll(trs => trs.map(tr => [...tr.querySelectorAll('td')].map(td => td.innerText.trim())));
  const cab = await main().locator('table thead th').allInnerTexts();
  let transc = `Campos (dt/dd): ${JSON.stringify(campos)}\n  Cabeçalho do histórico: ${JSON.stringify(cab)}\n`;
  linhas.forEach((l, i) => { transc += `  Linha ${i + 1}: ${l.join(' || ')}\n`; });
  log('5A', 'Clique no link 2025/00003.', `URL ${page.url()}. Texto completo: ${await textoMain()}\n  ${transc}`, c);
  // conferência linha a linha
  const parse = s => { const m = s.match(/(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})/); return m ? new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]).getTime() : NaN; };
  let conf = '';
  for (let i = 0; i < linhas.length; i++) {
    const [dh, orig, dest, desp, resp] = linhas[i];
    conf += `  Linha ${i + 1}: responsável ${resp ? `"${resp}"` : 'AUSENTE'}`;
    if (i > 0) {
      const ant = linhas[i - 1];
      conf += `; data ${parse(dh) >= parse(ant[0]) ? 'igual ou posterior' : 'ANTERIOR'} à linha ${i} (${ant[0]} -> ${dh})`;
      conf += `; origem "${orig}" ${orig === ant[2] ? 'igual' : 'DIFERENTE'} do destino da linha ${i} ("${ant[2]}")`;
    }
    conf += '\n';
  }
  const histTxt = linhas.map(l => l.join(' ')).join(' ').toLowerCase();
  conf += `  Linha de arquivamento no histórico: ${/arquiv/.test(histTxt) ? 'sim' : 'não'}`;
  log('5A', 'Conferência automática linha a linha do histórico.', '\n' + conf, '-');

  // ---------- Tarefa 5B ----------
  const ctrls = await main().locator('a, button, input, select, textarea, [role=button], [onclick], [contenteditable=true]').evaluateAll(es => es.map(e => `${e.tagName}:"${(e.innerText || e.value || e.getAttribute('aria-label') || e.title || '').trim()}"`));
  const navItens = await nav().locator('a, button').evaluateAll(es => es.map(e => `${e.tagName}:"${(e.innerText || e.getAttribute('aria-label') || e.title || '').trim()}"`));
  const icones = await main().locator('svg, i, img').count();
  const editaveis = await main().locator('table [contenteditable], table input, table textarea').count();
  log('5B', 'Levantamento dos controles da tela do documento 2025/00003 e do menu do sistema.', `Controles na área principal: ${JSON.stringify(ctrls)}. Itens do menu: ${JSON.stringify(navItens)}. Ícones (svg/i/img) na área principal: ${icones}. Células editáveis na tabela do histórico: ${editaveis}.`, '-');
  const urlAntes = page.url();
  const htmlAntes = await main().innerHTML();
  const nLinhas = linhas.length;
  for (let i = 0; i < nLinhas; i++) {
    dialogos = [];
    await main().locator('table tbody tr').nth(i).locator('td').nth(3).dblclick();
    await page.waitForTimeout(800);
    const mudou = (page.url() !== urlAntes) || ((await main().innerHTML()) !== htmlAntes);
    const ed = await main().locator('table [contenteditable=true], table input, table textarea').count();
    log('5B', `Clique duplo na célula "Despacho" da linha ${i + 1} do histórico.`, `URL ${page.url() === urlAntes ? 'inalterada' : 'alterada para ' + page.url()}; conteúdo da página ${mudou ? 'ALTERADO' : 'inalterado'}; campos editáveis na tabela: ${ed}; caixas do navegador: ${dialogos.length ? dialogos.join('; ') : 'nenhuma'}.`, '-');
    if (page.url() !== urlAntes) { await page.goBack(); await page.waitForLoadState('load'); }
  }
  c = await shot('5B', 'historico_apos_clique_duplo');
  log('5B', 'Captura da tela do documento 2025/00003 após os cliques duplos.', 'Ver captura.', c);
  const hist2 = await main().locator('table tbody tr').evaluateAll(trs => trs.map(tr => [...tr.querySelectorAll('td')].map(td => td.innerText.trim()).join(' || ')));
  log('5B', 'Releitura do histórico após os cliques duplos.', `Histórico ${JSON.stringify(hist2) === JSON.stringify(linhas.map(l => l.join(' || '))) ? 'idêntico' : 'DIFERENTE'} ao lido antes.`, '-');
  // documento próprio (em tramitação) também conferido
  await menu('Consulta');
  await page.getByLabel('Número de protocolo', { exact: true }).fill(num1);
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await page.waitForLoadState('load');
  await main().getByRole('link', { name: num1, exact: true }).click();
  await page.waitForLoadState('load');
  const ctrls2 = await main().locator('a, button, input, select, textarea, [role=button], [onclick], [contenteditable=true]').evaluateAll(es => es.map(e => `${e.tagName}:"${(e.innerText || e.value || e.getAttribute('aria-label') || e.title || '').trim().slice(0, 60)}"`));
  const u2 = page.url(); const h2 = await main().innerHTML();
  const nl2 = await main().locator('table tbody tr').count();
  for (let i = 0; i < nl2; i++) await main().locator('table tbody tr').nth(i).locator('td').nth(3).dblclick();
  await page.waitForTimeout(800);
  const mudou2 = (page.url() !== u2) || ((await main().innerHTML()) !== h2);
  c = await shot('5B', 'documento_R5_em_tramitacao_controles');
  log('5B', `Abertura do documento ${num1} (em tramitação) pela Consulta; levantamento dos controles e clique duplo em cada linha do histórico (${nl2} linhas).`, `Controles na área principal: ${JSON.stringify(ctrls2)}. Após os cliques duplos: página ${mudou2 ? 'ALTERADA' : 'inalterada'}.`, c);

  await menu('Sair');
  log('-', 'Menu "Sair".', `URL ${page.url()}.`, '-');
  await browser.close();
})().catch(async e => { log('ERRO', 'Execução interrompida', String(e), '-'); process.exit(1); });
