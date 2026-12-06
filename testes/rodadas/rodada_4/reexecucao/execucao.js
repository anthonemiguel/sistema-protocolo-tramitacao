// Rodada 4 (reexecução) - scripts Playwright efetivamente executados.
// Foram executados dois scripts, nesta ordem, com a senha em variável de ambiente:
//   parte 1: SENHA=[senha omitida] node execucao.js        (interrompida no passo 4B-3 por erro do próprio script)
//   parte 2: SENHA=[senha omitida] node continuacao.js     (continuação a partir da 4B-1, sem criar novo documento)
// Neste arquivo, os dois aparecem sem alteração, cada um num bloco; escolha a parte pelo argumento:
//   SENHA=... node execucao.js 1     ou     SENHA=... node execucao.js 2
// Observação: rodar a parte 1 de novo cria outro documento no sistema.
const PARTE = process.argv[2];
if (PARTE === '1') {
// Rodada 4 (reexecução) - teste de usuário com Playwright.
// Execução: SENHA=... node execucao.js   (a senha é lida de process.env.SENHA)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'https://sistema-protocolo-tramitacao.onrender.com';
const OUT = path.basename(__dirname) === 'saida' ? __dirname : path.join(__dirname, 'saida');
const CAPT = path.join(OUT, 'capturas');
const LOG = path.join(OUT, 'log.txt');
const SENHA = process.env.SENHA;
if (!SENHA) { console.error('Defina SENHA no ambiente.'); process.exit(1); }
fs.mkdirSync(CAPT, { recursive: true });

const hora = () => new Date().toLocaleString('pt-BR', { timeZone: 'America/Manaus' });
const log = (tarefa, msg) => { const l = `[${hora()}] [${tarefa}] ${msg}`; fs.appendFileSync(LOG, l + '\n'); console.log(l); };
let n = 0;
const captura = async (page, tarefa, desc) => {
  n++; const nome = `${String(n).padStart(2, '0')}_tarefa${tarefa}_${desc}.png`;
  await page.screenshot({ path: path.join(CAPT, nome), fullPage: true });
  return nome;
};
const textoTela = async (page) => (await page.innerText('body')).replace(/\n{2,}/g, '\n').trim();
const DELAY = 150; // digitação lenta, tecla a tecla

// Medidas de layout: largura da página e elementos que passam da borda
const medidas = (page) => page.evaluate(() => {
  const vw = window.innerWidth;
  const fora = [];
  const rolagemInterna = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right > vw + 1 || r.left < -1) fora.push(`${el.tagName.toLowerCase()}${el.className ? '.' + String(el.className).split(' ')[0] : ''} [${Math.round(r.left)}..${Math.round(r.right)}] "${(el.innerText || '').trim().slice(0, 40).replace(/\s+/g, ' ')}"`);
    const cs = getComputedStyle(el);
    if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 1)
      rolagemInterna.push(`${el.tagName.toLowerCase()}${el.className ? '.' + String(el.className).split(' ')[0] : ''} (scrollWidth ${el.scrollWidth} > clientWidth ${el.clientWidth})`);
  }
  return { vw, scrollWidth: document.documentElement.scrollWidth, bodyScrollWidth: document.body.scrollWidth, fora: fora.slice(0, 10), totalFora: fora.length, rolagemInterna };
});
const resumoMedidas = (m) => `largura da janela ${m.vw}; document.documentElement.scrollWidth = ${m.scrollWidth}; body.scrollWidth = ${m.bodyScrollWidth}; elementos que passam da borda: ${m.totalFora}${m.totalFora ? ' (' + m.fora.join('; ') + ')' : ''}; áreas com rolagem lateral interna: ${m.rolagemInterna.length ? m.rolagemInterna.join('; ') : 'nenhuma'}`;

// Verifica em quantas linhas um trecho de texto é desenhado e se está dentro da tela
const linhasDoTexto = (page, trecho) => page.evaluate((trecho) => {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const res = [];
  while (w.nextNode()) {
    const nd = w.currentNode; const i = nd.data.indexOf(trecho);
    if (i < 0 || nd.parentElement.offsetParent === null) continue;
    const rg = document.createRange(); rg.setStart(nd, i); rg.setEnd(nd, i + trecho.length);
    const rects = [...rg.getClientRects()].filter(r => r.width > 0);
    const tops = [...new Set(rects.map(r => Math.round(r.top)))];
    const right = Math.max(...rects.map(r => r.right)); const left = Math.min(...rects.map(r => r.left));
    const fs = getComputedStyle(nd.parentElement).fontSize;
    res.push({ elemento: nd.parentElement.tagName.toLowerCase(), linhas: tops.length, esquerda: Math.round(left), direita: Math.round(right), fonte: fs });
  }
  return res;
}, trecho);

(async () => {
  const browser = await chromium.launch();
  log('início', `Início da execução. Endereço: ${BASE}`);

  // ===================== TAREFA 4A (desktop 1280x800) =====================
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on('dialog', async d => { log('4A', `Caixa do navegador (${d.type()}): "${d.message()}" -> aceita`); await d.accept(); });
    const t0 = Date.now();
    await page.goto(BASE, { timeout: 120000, waitUntil: 'load' });
    log('4A', `Abre o endereço do sistema (tela 1280x800). Carregou em ${Math.round((Date.now() - t0) / 1000)} s. URL: ${page.url()}. Tela: ${JSON.stringify(await textoTela(page))}. Captura: ${await captura(page, '4A', 'tela_de_entrada')}`);

    const usuario = page.getByLabel('Usuário', { exact: true });
    const senha = page.getByLabel('Senha', { exact: true });
    await usuario.click(); await usuario.pressSequentially('servidor', { delay: DELAY });
    await senha.click(); await senha.pressSequentially(SENHA.slice(0, -1), { delay: DELAY }); // erro de digitação: falta o último caractere
    log('4A', `Digita devagar "servidor" no campo Usuário e uma senha errada (faltando o último caractere) [senha omitida]. Captura: ${await captura(page, '4A', 'senha_errada_digitada')}`);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await page.waitForLoadState('load');
    const valorUsuario = await page.getByLabel('Usuário', { exact: true }).inputValue().catch(e => 'ERRO: ' + e.message);
    const valorSenha = await page.getByLabel('Senha', { exact: true }).inputValue().catch(e => 'ERRO: ' + e.message);
    const focado = await page.evaluate(() => document.activeElement ? (document.activeElement.id || document.activeElement.name || document.activeElement.tagName) : '');
    log('4A', `Clica em "Entrar". URL: ${page.url()}. Tela: ${JSON.stringify(await textoTela(page))}. Campo Usuário após o erro: "${valorUsuario}". Campo Senha após o erro: ${valorSenha === '' ? 'vazio' : '[preenchido, senha omitida]'}. Campo com o cursor: ${focado}. Captura: ${await captura(page, '4A', 'mensagem_senha_errada')}`);

    if (valorUsuario !== 'servidor') {
      log('4A', 'O campo Usuário não manteve o texto digitado; o usuário é digitado de novo.');
      await usuario.fill(''); await usuario.pressSequentially('servidor', { delay: DELAY });
    }
    await senha.click(); await senha.fill(''); await senha.pressSequentially(SENHA, { delay: DELAY });
    log('4A', 'Digita a senha correta no campo Senha [senha omitida].');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await page.waitForLoadState('load');
    log('4A', `Clica em "Entrar". URL: ${page.url()}. Tela: ${JSON.stringify(await textoTela(page))}. Captura: ${await captura(page, '4A', 'painel_apos_entrar')}`);

    const sair = page.getByRole('link', { name: 'Sair', exact: true });
    log('4A', `Procura "Sair": ${await sair.count()} link(s) com esse rótulo; visível: ${await sair.first().isVisible()}.`);
    await sair.first().click();
    await page.waitForLoadState('load');
    log('4A', `Clica em "Sair". URL: ${page.url()}. Tela: ${JSON.stringify(await textoTela(page))}. Captura: ${await captura(page, '4A', 'apos_sair')}`);
    await ctx.close();
  }

  // ===================== TAREFAS 4B (celular 390x844) =====================
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('dialog', async d => { log('4B', `Caixa do navegador (${d.type()}): "${d.message()}" -> aceita`); await d.accept(); });

  // ---------- 4B-1 ----------
  await page.goto(BASE, { timeout: 120000, waitUntil: 'load' });
  log('4B-1', `Abre o endereço do sistema no celular (390x844). URL: ${page.url()}. Medidas: ${resumoMedidas(await medidas(page))}. Captura: ${await captura(page, '4B-1', 'entrada_celular')}`);
  await page.getByLabel('Usuário', { exact: true }).tap(); await page.getByLabel('Usuário', { exact: true }).pressSequentially('servidor', { delay: DELAY });
  await page.getByLabel('Senha', { exact: true }).tap(); await page.getByLabel('Senha', { exact: true }).pressSequentially(SENHA, { delay: DELAY });
  await page.getByRole('button', { name: 'Entrar', exact: true }).tap();
  await page.waitForLoadState('networkidle');
  const mPainel = await medidas(page);
  const titulo = await linhasDoTexto(page, 'Vila Serena');
  const serena = await linhasDoTexto(page, 'Serena');
  const tabela = await page.evaluate(() => {
    const t = document.querySelector('table');
    if (!t) return 'sem elemento table';
    const r = t.getBoundingClientRect(); const cab = getComputedStyle(t.querySelector('thead') || t).display;
    return `table: largura ${Math.round(r.width)}, esquerda ${Math.round(r.left)}, direita ${Math.round(r.right)}, scrollWidth ${t.scrollWidth}; display do cabeçalho: ${cab}; pai com scrollWidth ${t.parentElement.scrollWidth} / clientWidth ${t.parentElement.clientWidth}`;
  });
  log('4B-1', `Digita "servidor" e a senha correta [senha omitida] e toca em "Entrar". URL: ${page.url()}. Tela: ${JSON.stringify(await textoTela(page))}. Medidas: ${resumoMedidas(mPainel)}. Texto "Vila Serena" no topo: ${JSON.stringify(titulo)}. Ocorrências de "Serena": ${JSON.stringify(serena)}. Lista do painel: ${tabela}. Captura: ${await captura(page, '4B-1', 'painel_celular')}`);

  const botaoMenu = page.getByRole('button', { name: 'Abrir menu' });
  log('4B-1', `Botão do menu no topo: texto visível "${(await botaoMenu.innerText()).trim()}", nome acessível "Abrir menu".`);
  await botaoMenu.tap(); await page.waitForTimeout(600);
  log('4B-1', `Toca no botão do menu. Itens visíveis: ${JSON.stringify(await page.locator('nav a:visible, header a:visible').allInnerTexts())}. Medidas: ${resumoMedidas(await medidas(page))}. Captura: ${await captura(page, '4B-1', 'menu_aberto')}`);

  // ---------- 4B-2 ----------
  await page.getByRole('link', { name: 'Protocolar', exact: true }).first().tap();
  await page.waitForLoadState('networkidle');
  log('4B-2', `Toca em "Protocolar" no menu. URL: ${page.url()}. Tela: ${JSON.stringify(await textoTela(page))}. Medidas: ${resumoMedidas(await medidas(page))}. Captura: ${await captura(page, '4B-2', 'formulario_protocolar')}`);

  const INTERESSADO = 'Helena Castro Viana (835.270.164-90)';
  const CPF = '835.270.164-90';
  const ASSUNTO = 'Pedido de certidão negativa de débitos - R4 reexecução';
  await page.getByLabel('Interessado', { exact: true }).selectOption({ label: INTERESSADO });
  await page.getByLabel('Tipo', { exact: true }).selectOption({ label: 'Requerimento' });
  await page.getByLabel('Assunto', { exact: true }).tap(); await page.getByLabel('Assunto', { exact: true }).pressSequentially(ASSUNTO, { delay: DELAY });
  await page.getByLabel('Assunto', { exact: true }).blur();
  log('4B-2', `Escolhe o interessado "${INTERESSADO}", o tipo "Requerimento" e digita o assunto "${ASSUNTO}". CPF no formulário: ${JSON.stringify(await linhasDoTexto(page, CPF))}. Medidas: ${resumoMedidas(await medidas(page))}. Captura: ${await captura(page, '4B-2', 'formulario_preenchido')}`);
  await page.getByRole('button', { name: 'Protocolar', exact: true }).tap();
  await page.waitForLoadState('networkidle');
  let texto = await textoTela(page);
  const numero = (texto.match(/\b(\d{4}\/\d+)\b/) || [])[1];
  log('4B-2', `Toca em "Protocolar". URL: ${page.url()}. Tela: ${JSON.stringify(texto)}. Número encontrado: ${numero}; formato ano/sequencial: ${/^\d{4}\/\d+$/.test(numero || '') ? 'sim' : 'não'}. CPF do interessado: ${JSON.stringify(await linhasDoTexto(page, CPF))}. Medidas: ${resumoMedidas(await medidas(page))}. Captura: ${await captura(page, '4B-2', 'documento_protocolado')}`);
  if (!/\/documentos\/\d+$/.test(page.url())) {
    await page.getByRole('link', { name: numero, exact: true }).first().tap();
    await page.waitForLoadState('networkidle');
    log('4B-2', `Toca no número ${numero} para abrir o documento. URL: ${page.url()}. Captura: ${await captura(page, '4B-2', 'documento_aberto')}`);
  }

  // ---------- 4B-3 ----------
  const explicacoes = await page.evaluate(() => [...document.querySelectorAll('p, small, .form-text, .help, .ajuda')].map(e => e.innerText.trim()).filter(Boolean));
  log('4B-3', `Lê os textos de explicação da tela do documento: ${JSON.stringify(explicacoes)}`);
  await page.getByLabel('Setor de destino', { exact: true }).selectOption({ label: 'Secretaria de Finanças (SEFIN)' });
  const DESPACHO = 'Para análise do pedido de certidão negativa de débitos.';
  await page.getByLabel('Despacho', { exact: true }).tap(); await page.getByLabel('Despacho', { exact: true }).pressSequentially(DESPACHO, { delay: DELAY });
  await page.getByLabel('Despacho', { exact: true }).blur();
  log('4B-3', `Escolhe "Secretaria de Finanças (SEFIN)" em "Setor de destino" e digita no Despacho: "${DESPACHO}". Medidas: ${resumoMedidas(await medidas(page))}. Captura: ${await captura(page, '4B-3', 'tramitacao_preenchida')}`);
  await page.getByRole('button', { name: 'Tramitar', exact: true }).tap();
  await page.waitForLoadState('networkidle');
  texto = await textoTela(page);
  const resp = await page.evaluate(() => {
    const vw = window.innerWidth;
    return [...document.querySelectorAll('body *')].filter(e => e.children.length === 0 && /Responsável/.test(e.textContent) && e.offsetParent !== null).map(e => {
      const r = e.getBoundingClientRect();
      return { texto: e.textContent.trim(), esquerda: Math.round(r.left), direita: Math.round(r.right), dentroDaTela: r.left >= 0 && r.right <= vw, cortado: e.scrollWidth > e.clientWidth + 1 };
    });
  });
  log('4B-3', `Toca em "Tramitar". URL: ${page.url()}. Tela: ${JSON.stringify(texto)}. Textos "Responsável" do histórico: ${JSON.stringify(resp)}. Medidas: ${resumoMedidas(await medidas(page))}. Captura: ${await captura(page, '4B-3', 'apos_tramitar_historico')}`);

  await page.getByRole('link', { name: 'Voltar ao painel', exact: true }).tap().catch(async () => { await page.getByRole('button', { name: 'Abrir menu' }).tap(); await page.getByRole('link', { name: 'Painel', exact: true }).tap(); });
  await page.waitForLoadState('networkidle');
  texto = await textoTela(page);
  log('4B-3', `Volta ao painel. O documento ${numero} ${texto.includes(numero) ? 'ainda aparece' : 'não aparece mais'} na lista do Protocolo Geral. Números na lista: ${JSON.stringify(texto.match(/\d{4}\/\d{5}/g))}. Captura: ${await captura(page, '4B-3', 'painel_apos_tramitar')}`);

  await browser.close();
  log('fim', 'Fim da execução.');
})().catch(e => { log('ERRO', 'Execução interrompida: ' + e.message.split('\n')[0]); process.exit(1); });
}
else if (PARTE === '2') {
// Rodada 4 (reexecução) - teste de usuário com Playwright.
// Execução: SENHA=... node execucao.js   (a senha é lida de process.env.SENHA)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'https://sistema-protocolo-tramitacao.onrender.com';
const OUT = path.basename(__dirname) === 'saida' ? __dirname : path.join(__dirname, 'saida');
const CAPT = path.join(OUT, 'capturas');
const LOG = path.join(OUT, 'log.txt');
const SENHA = process.env.SENHA;
if (!SENHA) { console.error('Defina SENHA no ambiente.'); process.exit(1); }
fs.mkdirSync(CAPT, { recursive: true });

const hora = () => new Date().toLocaleString('pt-BR', { timeZone: 'America/Manaus' });
const log = (tarefa, msg) => { const l = `[${hora()}] [${tarefa}] ${msg}`; fs.appendFileSync(LOG, l + '\n'); console.log(l); };
let n = 0;
const captura = async (page, tarefa, desc) => {
  n++; const nome = `${String(n).padStart(2, '0')}_tarefa${tarefa}_${desc}.png`;
  await page.screenshot({ path: path.join(CAPT, nome), fullPage: true });
  return nome;
};
const textoTela = async (page) => (await page.innerText('body')).replace(/\n{2,}/g, '\n').trim();
const DELAY = 150; // digitação lenta, tecla a tecla

// Medidas de layout: largura da página e elementos que passam da borda
const medidas = (page) => page.evaluate(() => {
  const vw = window.innerWidth;
  const fora = [];
  const rolagemInterna = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right > vw + 1 || r.left < -1) fora.push(`${el.tagName.toLowerCase()}${el.className ? '.' + String(el.className).split(' ')[0] : ''} [${Math.round(r.left)}..${Math.round(r.right)}] "${(el.innerText || '').trim().slice(0, 40).replace(/\s+/g, ' ')}"`);
    const cs = getComputedStyle(el);
    if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 1)
      rolagemInterna.push(`${el.tagName.toLowerCase()}${el.className ? '.' + String(el.className).split(' ')[0] : ''} (scrollWidth ${el.scrollWidth} > clientWidth ${el.clientWidth})`);
  }
  return { vw, scrollWidth: document.documentElement.scrollWidth, bodyScrollWidth: document.body.scrollWidth, fora: fora.slice(0, 10), totalFora: fora.length, rolagemInterna };
});
const resumoMedidas = (m) => `largura da janela ${m.vw}; document.documentElement.scrollWidth = ${m.scrollWidth}; body.scrollWidth = ${m.bodyScrollWidth}; elementos que passam da borda: ${m.totalFora}${m.totalFora ? ' (' + m.fora.join('; ') + ')' : ''}; áreas com rolagem lateral interna: ${m.rolagemInterna.length ? m.rolagemInterna.join('; ') : 'nenhuma'}`;

// Verifica em quantas linhas um trecho de texto é desenhado e se está dentro da tela
const linhasDoTexto = (page, trecho) => page.evaluate((trecho) => {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const res = [];
  while (w.nextNode()) {
    const nd = w.currentNode; const i = nd.data.indexOf(trecho);
    if (i < 0 || nd.parentElement.offsetParent === null) continue;
    const rg = document.createRange(); rg.setStart(nd, i); rg.setEnd(nd, i + trecho.length);
    const rects = [...rg.getClientRects()].filter(r => r.width > 0);
    const tops = [...new Set(rects.map(r => Math.round(r.top)))];
    const right = Math.max(...rects.map(r => r.right)); const left = Math.min(...rects.map(r => r.left));
    const fs = getComputedStyle(nd.parentElement).fontSize;
    res.push({ elemento: nd.parentElement.tagName.toLowerCase(), linhas: tops.length, esquerda: Math.round(left), direita: Math.round(right), fonte: fs });
  }
  return res;
}, trecho);

// ---------- PARTE 2: continuação após a interrupção da parte 1 ----------
// As navegações agora aguardam a troca de página (na parte 1, as medidas e capturas
// de alguns passos foram feitas antes de a nova página carregar).
n = 12; // as capturas continuam a partir da 13
const navega = (page, acao) => Promise.all([page.waitForNavigation({ waitUntil: 'networkidle', timeout: 60000 }), acao()]);
const NUMERO = '2026/00035'; // documento criado na parte 1 (assunto "Pedido de certidão negativa de débitos - R4 reexecução")
const CPF = '835.270.164-90';
(async () => {
  const browser = await chromium.launch();
  log('retomada', 'Parte 2 (continuação). A parte 1 parou por erro no passo de tramitação; o documento da tarefa 4B-2 já havia sido criado. Refaz-se a entrada no celular e as medições da 4B-1, abre-se o documento criado e segue-se com a 4B-3.');
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('dialog', async d => { log('4B', `Caixa do navegador (${d.type()}): "${d.message()}" -> aceita`); await d.accept(); });

  // ---------- 4B-1 (refeita com espera correta) ----------
  await page.goto(BASE, { timeout: 120000, waitUntil: 'networkidle' });
  await page.getByLabel('Usuário', { exact: true }).tap(); await page.getByLabel('Usuário', { exact: true }).pressSequentially('servidor', { delay: DELAY });
  await page.getByLabel('Senha', { exact: true }).tap(); await page.getByLabel('Senha', { exact: true }).pressSequentially(SENHA, { delay: DELAY });
  await navega(page, () => page.getByRole('button', { name: 'Entrar', exact: true }).tap());
  const mPainel = await medidas(page);
  const titulo = await linhasDoTexto(page, 'Prefeitura Municipal de Vila Serena');
  const serena = await linhasDoTexto(page, 'Serena');
  const tabela = await page.evaluate(() => {
    const t = document.querySelector('table');
    if (!t) return 'sem elemento table';
    const r = t.getBoundingClientRect(); const ths = [...t.querySelectorAll('thead th')].filter(th => th.offsetParent !== null).map(th => th.innerText.trim());
    return `table: largura ${Math.round(r.width)}, esquerda ${Math.round(r.left)}, direita ${Math.round(r.right)}, scrollWidth ${t.scrollWidth}; colunas visíveis: ${JSON.stringify(ths)}; contêiner: scrollWidth ${t.parentElement.scrollWidth} / clientWidth ${t.parentElement.clientWidth}`;
  });
  log('4B-1', `Entra no celular (usuário "servidor", senha correta [senha omitida], toca em "Entrar"). URL: ${page.url()}. Tela: ${JSON.stringify(await textoTela(page))}. Medidas: ${resumoMedidas(mPainel)}. Título do topo "Prefeitura Municipal de Vila Serena": ${JSON.stringify(titulo)}. Ocorrências de "Serena" na tela: ${JSON.stringify(serena)}. Lista do painel: ${tabela}. Captura: ${await captura(page, '4B-1', 'painel_celular_continuacao')}`);
  await page.getByRole('button', { name: 'Abrir menu' }).tap(); await page.waitForTimeout(1500);
  const itens = await page.evaluate(() => [...document.querySelectorAll('nav a, nav .nav-link, nav span')].filter(e => e.offsetParent !== null).map(e => { const cs = getComputedStyle(e); return `${e.innerText.trim()} (cor ${cs.color})`; }));
  log('4B-1', `Toca no botão do menu (ícone de três traços, sem texto visível; nome acessível "Abrir menu") e aguarda 1,5 s. Itens do menu: ${JSON.stringify(itens)}. Medidas: ${resumoMedidas(await medidas(page))}. Captura: ${await captura(page, '4B-1', 'menu_aberto_continuacao')}`);
  await page.getByRole('button', { name: /menu/i }).tap(); await page.waitForTimeout(1000);

  // ---------- 4B-2 (verificação do documento criado na parte 1) ----------
  const numerosPainel = (await textoTela(page)).match(/\d{4}\/\d{5}/g) || [];
  const repetidos = numerosPainel.filter((x, i) => numerosPainel.indexOf(x) !== i);
  log('4B-2', `Na lista do painel aparecem os números ${JSON.stringify(numerosPainel)}; repetidos: ${repetidos.length ? JSON.stringify(repetidos) : 'nenhum'}.`);
  await navega(page, () => page.getByRole('link', { name: NUMERO, exact: true }).tap());
  log('4B-2', `Toca no número ${NUMERO} na lista do painel. URL: ${page.url()}. Tela: ${JSON.stringify(await textoTela(page))}. Formato ano/sequencial: ${/^\d{4}\/\d+$/.test(NUMERO) ? 'sim' : 'não'}. CPF do interessado (linhas em que é desenhado): ${JSON.stringify(await linhasDoTexto(page, CPF))}. Medidas: ${resumoMedidas(await medidas(page))}. Captura: ${await captura(page, '4B-2', 'documento_criado_aberto')}`);

  // ---------- 4B-3 ----------
  const explicacoes = await page.evaluate(() => [...document.querySelectorAll('p, small, .form-text')].filter(e => e.offsetParent !== null).map(e => e.innerText.trim()).filter(Boolean));
  log('4B-3', `Lê os textos de explicação da tela do documento: ${JSON.stringify(explicacoes)}`);
  await page.getByLabel('Setor de destino', { exact: true }).selectOption({ label: 'Secretaria de Finanças (SEFIN)' });
  const DESPACHO = 'Para análise do pedido de certidão negativa de débitos.';
  await page.getByLabel('Despacho', { exact: true }).tap(); await page.getByLabel('Despacho', { exact: true }).pressSequentially(DESPACHO, { delay: DELAY });
  await page.getByLabel('Despacho', { exact: true }).blur();
  log('4B-3', `Escolhe "Secretaria de Finanças (SEFIN)" em "Setor de destino" e digita no Despacho: "${DESPACHO}". Medidas: ${resumoMedidas(await medidas(page))}. Captura: ${await captura(page, '4B-3', 'tramitacao_preenchida')}`);
  await navega(page, () => page.getByRole('button', { name: 'Tramitar', exact: true }).tap());
  const resp = await page.evaluate(() => {
    const vw = window.innerWidth;
    return [...document.querySelectorAll('body *')].filter(e => e.children.length === 0 && /Responsável/.test(e.textContent) && e.offsetParent !== null).map(e => {
      const r = e.getBoundingClientRect();
      return { texto: e.textContent.trim(), esquerda: Math.round(r.left), direita: Math.round(r.right), dentroDaTela: r.left >= 0 && r.right <= vw, cortado: e.scrollWidth > e.clientWidth + 1 };
    });
  });
  log('4B-3', `Toca em "Tramitar". URL: ${page.url()}. Tela: ${JSON.stringify(await textoTela(page))}. Textos "Responsável" do histórico: ${JSON.stringify(resp)}. Medidas: ${resumoMedidas(await medidas(page))}. Captura: ${await captura(page, '4B-3', 'apos_tramitar_historico')}`);

  await navega(page, () => page.getByRole('link', { name: 'Voltar ao painel', exact: true }).tap());
  const texto = await textoTela(page);
  log('4B-3', `Toca em "Voltar ao painel". O documento ${NUMERO} ${texto.includes(NUMERO) ? 'ainda aparece' : 'não aparece mais'} na lista do Protocolo Geral. Captura: ${await captura(page, '4B-3', 'painel_apos_tramitar')}`);
  await browser.close();
  log('fim', 'Fim da parte 2.');
})().catch(e => { log('ERRO', 'Execução interrompida: ' + e.message.split('\n')[0]); process.exit(1); });
}
else { console.error('Informe a parte: 1 ou 2'); }
