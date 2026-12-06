// Rodada 5, segunda reexecução: conferente de histórico.
// Uso: SENHA=... node execucao.js   (a senha é lida de process.env.SENHA)
//      ETAPA=verificacao NUMERO=2026/00041 SENHA=... node execucao.js   (execução complementar, somente leitura)
// Histórico das execuções (detalhes no log.txt):
//  1ª execução (03:13): parou na tarefa 5; a lista de interessados foi lida com allInnerTexts(), que voltou vazia,
//     o formulário foi enviado sem interessado e nenhum documento foi criado. Corrigido para allTextContents().
//  2ª execução (03:14): fluxo completo das tarefas 5A, 5, 7 e 5B.
//  3ª execução (03:15, ETAPA=verificacao): a conferência automática da linha "Situação" do comprovante lia a linha
//     do rótulo, e não o valor da linha seguinte; corrigido para campo(tc, 'Situação') e os comprovantes foram
//     reabertos só para leitura. Esta é a versão final, com as duas correções.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'https://sistema-protocolo-tramitacao.onrender.com';
const SAIDA = path.join(__dirname, 'saida');
const CAPT = path.join(SAIDA, 'capturas');
const BRUTO = path.join(__dirname, 'eventos_brutos.txt');
const SUFIXO = ' - R5 reexecução 2';
const INTERESSADO = 'Helena Castro Viana';
const ASSUNTO = 'Pedido de certidão negativa de débitos' + SUFIXO;

fs.mkdirSync(CAPT, { recursive: true });

const hora = () => new Date().toLocaleString('pt-BR', { timeZone: 'America/Manaus' });
const log = (tarefa, msg) => {
  const linha = `[${hora()}] [${tarefa}] ${msg}`;
  console.log(linha);
  fs.appendFileSync(BRUTO, linha + '\n');
};
const dialogos = [];

async function captura(page, nome, tarefa) {
  await page.screenshot({ path: path.join(CAPT, nome), fullPage: true });
  log(tarefa, `Captura: ${nome}`);
}

async function textoPrincipal(page) {
  const main = page.locator('main');
  return (await main.count()) ? main.first().innerText() : page.locator('body').innerText();
}

// Lê a tabela de histórico (a tabela cujo cabeçalho contém "Responsável")
async function lerHistorico(page) {
  return page.evaluate(() => {
    const tabs = [...document.querySelectorAll('table')];
    const t = tabs.find(tb => /Respons/i.test(tb.innerText) && /Origem/i.test(tb.innerText));
    if (!t) return null;
    const cab = [...t.querySelectorAll('thead th, tr:first-child th')].map(th => th.innerText.trim());
    const linhas = [...t.querySelectorAll('tbody tr')].map(tr => [...tr.querySelectorAll('td')].map(td => td.innerText.trim()));
    return { cab, linhas };
  });
}

// Lê pares rótulo/valor (dt/dd ou similares) a partir do texto
function campo(texto, rotulo) {
  const linhas = texto.split('\n').map(s => s.trim());
  const i = linhas.findIndex(l => l === rotulo);
  if (i >= 0) return linhas[i + 1];
  const j = linhas.findIndex(l => l.startsWith(rotulo));
  return j >= 0 ? linhas[j] : null;
}

function paraData(s) {
  const m = /(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})(?::(\d{2}))?/.exec(s || '');
  if (!m) return null;
  return new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], +(m[6] || 0));
}

function conferirHistorico(tarefa, hist) {
  if (!hist) { log(tarefa, 'FALHA: tabela de histórico não encontrada.'); return; }
  log(tarefa, `Cabeçalho do histórico: ${hist.cab.join(' | ')}`);
  hist.linhas.forEach((l, i) => log(tarefa, `Histórico linha ${i + 1}: ${l.join(' | ')}`));
  const ord = hist.linhas.every((l, i) => i === 0 || paraData(hist.linhas[i - 1][0]) <= paraData(l[0]));
  log(tarefa, `Conferência: datas em ordem crescente: ${ord ? 'sim' : 'NÃO'}`);
  const seg = hist.linhas.every(l => /\d{2}:\d{2}:\d{2}/.test(l[0]));
  log(tarefa, `Conferência: todas as linhas com segundos: ${seg ? 'sim' : 'NÃO'}`);
  for (let i = 1; i < hist.linhas.length; i++) {
    const dest = hist.linhas[i - 1][2], orig = hist.linhas[i][1];
    log(tarefa, `Conferência: destino da linha ${i} (${dest}) x origem da linha ${i + 1} (${orig}): ${dest === orig ? 'coincidem' : 'DIFEREM'}`);
  }
  hist.linhas.forEach((l, i) => { if (!l[4]) log(tarefa, `Conferência: linha ${i + 1} sem responsável.`); });
}

async function login(page, semCaptura) {
  log('5A', `Acesso a ${BASE} (primeira navegação, timeout 120 s)`);
  await page.goto(BASE, { timeout: 120000 });
  log('5A', `Tela carregada: ${page.url()}`);
  if (!semCaptura) await captura(page, '01_tarefa5A_tela_login.png', '5A');
  await page.getByLabel('Usuário', { exact: true }).fill('testador');
  await page.getByLabel('Senha', { exact: true }).fill(process.env.SENHA);
  log('5A', 'Preenchidos Usuário "testador" e Senha [senha omitida]; clique em "Entrar".');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForLoadState('networkidle');
  log('5A', `Após login: ${page.url()}. Texto: ${(await page.locator('body').innerText()).split('\n').slice(0, 12).join(' / ')}`);
  if (!semCaptura) await captura(page, '02_tarefa5A_painel.png', '5A');
}

async function consultar(page, numero, tarefa, nomeCaptura) {
  await page.getByRole('link', { name: 'Consulta', exact: true }).click();
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Número de protocolo', { exact: true }).fill(numero);
  await page.getByRole('button', { name: 'Consultar', exact: true }).click();
  await page.waitForLoadState('networkidle');
  log(tarefa, `Consulta pelo número ${numero}. Tela: ${(await textoPrincipal(page)).replace(/\n+/g, ' / ')}`);
  if (nomeCaptura) await captura(page, nomeCaptura, tarefa);
  await page.getByRole('link', { name: numero, exact: true }).first().click();
  await page.waitForLoadState('networkidle');
  log(tarefa, `Documento aberto: ${page.url()}`);
}

async function conferirDocumento(page, tarefa, nomeConta) {
  const t = await textoPrincipal(page);
  log(tarefa, `Texto da tela do documento:\n${t}`);
  const dp = campo(t, 'Data do protocolo');
  const ae = campo(t, 'Arquivado em');
  log(tarefa, `Campo "Data do protocolo": ${dp}`);
  log(tarefa, `Campo "Arquivado em": ${ae}`);
  log(tarefa, `Conferência: "Data do protocolo" com segundos: ${/\d{2}:\d{2}:\d{2}/.test(dp || '') ? 'sim' : 'NÃO'}`);
  log(tarefa, `Conferência: "Arquivado em" com segundos: ${/\d{2}:\d{2}:\d{2}/.test(ae || '') ? 'sim' : 'NÃO'}`);
  const hist = await lerHistorico(page);
  conferirHistorico(tarefa, hist);
  if (hist && hist.linhas.length) {
    const prim = hist.linhas[0][0], ult = hist.linhas[hist.linhas.length - 1];
    const dpData = (/\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}(:\d{2})?/.exec(dp || '') || [''])[0];
    const aeData = (/\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}(:\d{2})?/.exec(ae || '') || [''])[0];
    log(tarefa, `Conferência: "Data do protocolo" (${dpData}) x 1ª linha do histórico (${prim}): ${dpData === prim ? 'iguais' : 'DIFERENTES'}`);
    log(tarefa, `Conferência: "Arquivado em" (${aeData}) x última linha do histórico (${ult[0]}, destino ${ult[2]}, responsável ${ult[4]}): ${aeData === ult[0] ? 'iguais' : 'DIFERENTES'}`);
    if (nomeConta) {
      log(tarefa, `Conferência: "Arquivado em" contém o nome da conta (${nomeConta}): ${(ae || '').includes(nomeConta) ? 'sim' : 'NÃO'}`);
      log(tarefa, `Conferência: responsável da linha de arquivamento é ${ult[4]} (${ult[4] === nomeConta ? 'igual à conta' : 'DIFERENTE da conta'})`);
    }
  }
  return { t, dp, ae, hist };
}

// Procura formas de alterar/apagar registros do histórico
async function procurarAlteracao(page, tarefa, nomeCaptura) {
  const url0 = page.url();
  const txt0 = await page.locator('body').innerText();
  const inter = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('a, button, input, select, textarea, [onclick], [role=button], [contenteditable], svg, i, img, [title], [aria-label], form').forEach(e => {
      const rot = (e.innerText || e.value || e.getAttribute('aria-label') || e.getAttribute('title') || e.getAttribute('alt') || '').trim().replace(/\s+/g, ' ').slice(0, 50);
      out.push(`${e.tagName.toLowerCase()} "${rot}"${e.getAttribute('href') ? ' href=' + e.getAttribute('href') : ''}${e.getAttribute('action') ? ' action=' + e.getAttribute('action') : ''}`);
    });
    return out;
  });
  log(tarefa, `Elementos interativos/ícones na página (${page.url()}): ${inter.length ? inter.join(' ; ') : 'nenhum'}`);
  const nosHist = await page.evaluate(() => {
    const t = [...document.querySelectorAll('table')].find(tb => /Respons/i.test(tb.innerText) && /Origem/i.test(tb.innerText));
    if (!t) return null;
    return [...t.querySelectorAll('a, button, input, select, textarea, [onclick], [role=button], [contenteditable], svg, i, img')].map(e => e.tagName.toLowerCase() + ' ' + (e.innerText || '').trim());
  });
  log(tarefa, `Elementos interativos dentro da tabela de histórico: ${nosHist === null ? 'tabela não encontrada' : (nosHist.length ? nosHist.join(' ; ') : 'nenhum')}`);
  const tabela = page.locator('table').filter({ hasText: 'Origem' }).last();
  const linhas = tabela.locator('tbody tr');
  const n = await linhas.count();
  const dlgAntes = dialogos.length;
  for (let i = 0; i < n; i++) {
    const celulas = linhas.nth(i).locator('td');
    const nc = await celulas.count();
    for (let c = 0; c < nc; c++) {
      await celulas.nth(c).dblclick();
      await page.waitForTimeout(300);
      if (page.url() !== url0) {
        log(tarefa, `Duplo clique na linha ${i + 1}, coluna ${c + 1}: a URL mudou para ${page.url()}`);
        await page.goBack(); await page.waitForLoadState('networkidle');
      }
    }
  }
  const edit = await page.evaluate(() => document.querySelectorAll('input:not([type=hidden]), textarea, [contenteditable=true], [contenteditable=""]').length);
  const txt1 = await page.locator('body').innerText();
  log(tarefa, `Duplo clique em todas as ${n} linhas do histórico (cada célula). URL depois: ${page.url()} (${page.url() === url0 ? 'inalterada' : 'alterada'}); caixas de diálogo novas: ${dialogos.length - dlgAntes}; campos editáveis visíveis na página: ${edit}; texto da página ${txt0 === txt1 ? 'inalterado' : 'ALTERADO'}.`);
  await captura(page, nomeCaptura, tarefa);
}

(async () => {
  if (!process.env.SENHA) throw new Error('Defina a variável de ambiente SENHA.');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  page.on('dialog', async d => {
    dialogos.push(d.message());
    log('dialogo', `Caixa do navegador (${d.type()}): "${d.message()}" -> aceita`);
    await d.accept();
  });
  page.on('popup', p => log('popup', `Nova janela aberta: ${p.url()}`));

  if (process.env.ETAPA === 'verificacao') {
    // Execução complementar (somente leitura): reabre os dois comprovantes e confere a linha "Situação"
    // com a leitura corrigida (valor na linha seguinte ao rótulo).
    await login(page, true);
    const nomeConta = ((await page.locator('header, nav').first().innerText()).match(/(\S+) \(PROT\)/) || [])[1] || 'Testador';
    for (const [num, nome] of [[process.env.NUMERO, '14_tarefa7_verificacao_comprovante_novo.png'], ['2025/00003', '15_tarefa7_verificacao_comprovante_2025_00003.png']]) {
      await consultar(page, num, '7-verif', null);
      const t = await textoPrincipal(page);
      const ae = campo(t, 'Arquivado em') || '';
      await page.getByRole('link', { name: 'Imprimir comprovante', exact: true }).click();
      await page.waitForLoadState('networkidle');
      const tc = await page.locator('body').innerText();
      const sit = campo(tc, 'Situação') || '';
      log('7-verif', `Comprovante do ${num}: rótulo "Situação", valor: "${sit}"`);
      log('7-verif', `Tela do documento ${num}, "Arquivado em": "${ae}"`);
      const hs = (/\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2}/.exec(sit) || [''])[0];
      log('7-verif', `Conferência: data e hora com segundos na Situação: ${hs || 'NÃO'}; igual à do "Arquivado em" da tela: ${hs && ae.startsWith(hs) ? 'sim' : 'NÃO'}; ` +
        (num === '2025/00003' ? `informa responsável não registrado: ${/responsável não registrado/i.test(sit) ? 'sim' : 'NÃO'}` : `informa quem arquivou (${nomeConta}): ${sit.includes('por ' + nomeConta) ? 'sim' : 'NÃO'}`));
      await captura(page, nome, '7-verif');
      await page.getByRole('link', { name: 'Voltar ao documento', exact: true }).click();
      await page.waitForLoadState('networkidle');
    }
    await browser.close();
    return;
  }

  // ===== Tarefa 5A =====
  await login(page);
  const nomeConta = ((await page.locator('header, nav').first().innerText()).match(/(\S+) \(PROT\)/) || [])[1] || 'Testador';
  log('5A', `Nome da conta exibido no menu: ${nomeConta}`);
  await consultar(page, '2025/00003', '5A', '03_tarefa5A_consulta_2025_00003.png');
  const r5a = await conferirDocumento(page, '5A', null);
  log('5A', `Conferência: "Arquivado em" informa que o responsável não foi registrado: ${/não registrado/i.test(r5a.ae || '') ? 'sim' : 'NÃO'}`);
  await captura(page, '04_tarefa5A_documento_2025_00003.png', '5A');

  // ===== Tarefa 5 =====
  await page.getByRole('link', { name: 'Protocolar', exact: true }).click();
  await page.waitForLoadState('networkidle');
  const opcoes = await page.getByLabel('Interessado', { exact: true }).locator('option').allTextContents();
  const opc = opcoes.map(o => o.trim()).find(o => o.startsWith(INTERESSADO));
  if (!opc) throw new Error('Interessado não encontrado na lista: ' + opcoes.join(' | '));
  log('5', `Tela "Protocolar documento". Interessado escolhido na lista: ${opc}`);
  await page.getByLabel('Interessado', { exact: true }).selectOption({ label: opc });
  await page.getByLabel('Tipo', { exact: true }).selectOption({ label: 'Requerimento' });
  await page.getByLabel('Assunto', { exact: true }).fill(ASSUNTO);
  log('5', `Preenchidos: Tipo "Requerimento"; Assunto "${ASSUNTO}".`);
  await captura(page, '05_tarefa5_formulario_preenchido.png', '5');
  await page.getByRole('button', { name: 'Protocolar', exact: true }).click();
  await page.waitForLoadState('networkidle');
  const tProt = await textoPrincipal(page);
  log('5', `Após clicar em "Protocolar": ${page.url()}\n${tProt}`);
  const numero = (tProt.match(/Documento (\d{4}\/\d{5})/) || tProt.match(/(\d{4}\/\d{5})/) || [])[1];
  log('5', `Número gerado: ${numero}`);
  if (!numero) throw new Error('Documento não foi protocolado (número não exibido).');
  await captura(page, '06_tarefa5_documento_protocolado.png', '5');
  await conferirDocumento(page, '5', null);
  log('5', 'Clique em "Arquivar documento".');
  await page.getByRole('button', { name: 'Arquivar documento', exact: true }).click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);
  log('5', `Após arquivar: ${page.url()}`);
  const r5 = await conferirDocumento(page, '5', nomeConta);
  await captura(page, '07_tarefa5_documento_arquivado.png', '5');

  // ===== Tarefa 7 =====
  const docUrlNovo = page.url();
  await page.getByRole('link', { name: 'Imprimir comprovante', exact: true }).click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  let tc = await page.locator('body').innerText();
  log('7', `Comprovante do ${numero} (${page.url()}):\n${tc}`);
  let sit = campo(tc, 'Situação') || '';
  log('7', `Linha(s) "Situação": ${sit}`);
  log('7', `Conferência: Situação com hora em segundos: ${/\d{2}:\d{2}:\d{2}/.test(sit) ? 'sim' : 'NÃO'}; contém o nome da conta (${nomeConta}): ${sit.includes(nomeConta) ? 'sim' : 'NÃO'}; hora igual ao "Arquivado em" da tela (${(r5.ae || '').slice(0, 19)}): ${sit.includes((r5.ae || '').slice(0, 19)) ? 'sim' : 'NÃO'}`);
  await captura(page, '08_tarefa7_comprovante_novo.png', '7');
  await page.goBack(); await page.waitForLoadState('networkidle');
  log('7', `Voltar do navegador: ${page.url()}`);
  await consultar(page, '2025/00003', '7', null);
  await page.getByRole('link', { name: 'Imprimir comprovante', exact: true }).click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  tc = await page.locator('body').innerText();
  log('7', `Comprovante do 2025/00003 (${page.url()}):\n${tc}`);
  sit = campo(tc, 'Situação') || '';
  log('7', `Linha(s) "Situação": ${sit}`);
  log('7', `Conferência: Situação com hora em segundos: ${/\d{2}:\d{2}:\d{2}/.test(sit) ? 'sim' : 'NÃO'}; informa responsável não registrado: ${/não registrado/i.test(sit) ? 'sim' : 'NÃO'}`);
  await captura(page, '09_tarefa7_comprovante_2025_00003.png', '7');

  // ===== Tarefa 5B =====
  await procurarAlteracao(page, '5B', '10_tarefa5B_comprovante_2025_00003_duplo_clique.png');
  await page.goBack(); await page.waitForLoadState('networkidle');
  log('5B', `Voltar do navegador: ${page.url()}`);
  await procurarAlteracao(page, '5B', '11_tarefa5B_documento_2025_00003_duplo_clique.png');
  await consultar(page, numero, '5B', null);
  await procurarAlteracao(page, '5B', '12_tarefa5B_documento_novo_duplo_clique.png');
  await page.getByRole('link', { name: 'Imprimir comprovante', exact: true }).click();
  await page.waitForLoadState('networkidle');
  await procurarAlteracao(page, '5B', '13_tarefa5B_comprovante_novo_duplo_clique.png');
  log('fim', `Caixas de diálogo registradas no total: ${dialogos.length}${dialogos.length ? ' -> ' + dialogos.join(' | ') : ''}`);
  await browser.close();
})().catch(e => { log('ERRO', e.stack || e.message); process.exit(1); });
