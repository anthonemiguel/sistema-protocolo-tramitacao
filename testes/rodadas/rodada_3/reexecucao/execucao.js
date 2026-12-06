// Rodada 3 (reexecução) - perfil: chefe de setor do Protocolo Geral
// Execução: SENHA=[senha omitida] node saida/execucao.js   (rodado a partir da [pasta de trabalho])
// Grava capturas em saida/capturas/ e o registro dos passos em passos.txt (na [pasta de trabalho]).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'https://sistema-protocolo-tramitacao.onrender.com';
const CAP = path.join(__dirname, 'capturas');
const PASSOS = path.join(__dirname, '..', 'passos.txt');
const ASSUNTO = 'Pedido de certidão negativa de débitos - R3 reexecução';
const INTERESSADO = 'Helena Castro Viana (835.270.164-90)';
const DESPACHO = 'Para análise e emissão da certidão negativa de débitos.';

let n = 0;
const hora = () => new Date().toLocaleString('pt-BR', { timeZone: 'America/Manaus' });
const registra = (tarefa, acao, tela, captura) => {
  const linha = `[${hora()}] Tarefa ${tarefa} | Ação: ${acao}\n  Tela: ${tela.replace(/\n+/g, ' / ')}\n  Captura: ${captura || '-'}\n`;
  fs.appendFileSync(PASSOS, linha + '\n');
  console.log(linha);
};

(async () => {
  if (!process.env.SENHA) throw new Error('Defina SENHA no ambiente');
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  // Marca quando a página chama window.print (o diálogo de impressão não abre em modo headless)
  await ctx.addInitScript(() => {
    const orig = window.print;
    window.__printChamado = 0;
    window.print = function () { window.__printChamado++; try { return orig.call(window); } catch (e) {} };
  });
  const dialogos = [];
  ctx.on('page', p => p.on('dialog', async d => { dialogos.push(`${d.type()}: ${d.message()}`); await d.accept(); }));
  const page = await ctx.newPage();
  page.on('dialog', async d => { dialogos.push(`${d.type()}: ${d.message()}`); await d.accept(); });

  const shot = async (p, tarefa, desc) => {
    n++;
    const nome = `${String(n).padStart(2, '0')}_tarefa${tarefa}_${desc}.png`;
    await p.screenshot({ path: path.join(CAP, nome), fullPage: true });
    return nome;
  };
  const texto = async (p) => (await p.locator('main').first().innerText().catch(() => p.innerText('body'))).trim();

  // ===== Tarefa 1: entrar e observar o painel
  await page.goto(BASE, { timeout: 120000, waitUntil: 'load' });
  let c = await shot(page, 1, 'tela_login');
  registra(1, 'Abrir o endereço do sistema', await page.innerText('body'), c);

  await page.getByLabel('Usuário', { exact: true }).fill('servidor');
  await page.getByLabel('Senha', { exact: true }).fill(process.env.SENHA);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL(/\/painel/, { timeout: 60000 });
  c = await shot(page, 1, 'painel_em_tramitacao');
  const painel = await texto(page);
  registra(1, 'Preencher Usuário "servidor" e Senha [senha omitida]; clicar em "Entrar"', `URL ${page.url()} | ${painel}`, c);
  const situacoesPainel = await page.$$eval('main table tbody tr', rs => rs.map(r => r.cells[r.cells.length - 1].innerText.trim()));
  registra(1, 'Verificar a coluna Situação da lista "Em tramitação"', `Situações listadas: ${[...new Set(situacoesPainel)].join(', ')} (${situacoesPainel.length} linhas)`, null);

  await page.getByRole('link', { name: 'Arquivados no setor', exact: true }).click();
  await page.waitForLoadState('load');
  c = await shot(page, 1, 'painel_arquivados_no_setor');
  const situacoesArq = await page.$$eval('main table tbody tr', rs => rs.map(r => r.cells[r.cells.length - 1].innerText.trim()));
  registra(1, 'Clicar em "Arquivados no setor"', `URL ${page.url()} | ${await texto(page)} || Situações listadas: ${[...new Set(situacoesArq)].join(', ')} (${situacoesArq.length} linhas)`, c);

  await page.getByRole('link', { name: 'Em tramitação', exact: true }).click();
  await page.waitForLoadState('load');

  // ===== Tarefa 2: registrar requerimento de interessado já cadastrado
  await page.getByRole('link', { name: 'Protocolar', exact: true }).click();
  await page.waitForLoadState('load');
  await page.getByLabel('Interessado', { exact: true }).selectOption({ label: INTERESSADO });
  await page.getByLabel('Tipo', { exact: true }).selectOption({ label: 'Requerimento' });
  await page.getByLabel('Assunto', { exact: true }).fill(ASSUNTO);
  c = await shot(page, 2, 'formulario_preenchido');
  registra(2, `Clicar em "Protocolar" (menu); escolher Interessado "${INTERESSADO}", Tipo "Requerimento", Assunto "${ASSUNTO}"`, await texto(page), c);

  await page.getByRole('button', { name: 'Protocolar', exact: true }).click();
  await page.waitForLoadState('load');
  await page.waitForTimeout(1000);
  c = await shot(page, 2, 'documento_protocolado');
  const telaDoc = await texto(page);
  const m = telaDoc.match(/Documento\s+(\d{4}\/\d+)/);
  const numero = m ? m[1] : null;
  registra(2, 'Clicar no botão "Protocolar"', `URL ${page.url()} | ${telaDoc}`, c);
  registra(2, 'Verificar o formato do número', `Número exibido: ${numero}; formato ano/sequencial (AAAA/NNNNN): ${numero && /^\d{4}\/\d{5}$/.test(numero) ? 'sim' : 'não'}`, null);
  if (!numero) throw new Error('Número não identificado na tela');
  const urlDoc = page.url();

  // ===== Tarefa 3: despachar para a Secretaria de Finanças
  const secao = await page.locator('main').getByText('Tramitar é enviar', { exact: false }).first().innerText().catch(() => '(texto explicativo não encontrado)');
  const placeholder = await page.getByLabel('Despacho', { exact: true }).getAttribute('placeholder').catch(() => null);
  c = await shot(page, 3, 'secao_tramitar');
  registra(3, 'Localizar na tela do documento a ação de envio a outro setor', `Seção "Tramitar para outro setor": ${secao} | Texto de orientação do campo Despacho: ${placeholder}`, c);

  await page.getByLabel('Setor de destino', { exact: true }).selectOption({ label: 'Secretaria de Finanças (SEFIN)' });
  await page.getByLabel('Despacho', { exact: true }).fill(DESPACHO);
  c = await shot(page, 3, 'tramitar_preenchido');
  registra(3, `Escolher Setor de destino "Secretaria de Finanças (SEFIN)" e escrever o Despacho "${DESPACHO}"`, 'Campos preenchidos', c);

  const qtdDialogos = dialogos.length;
  await page.getByRole('button', { name: 'Tramitar', exact: true }).click();
  await page.waitForLoadState('load');
  await page.waitForTimeout(1000);
  c = await shot(page, 3, 'apos_tramitar_historico');
  const novosDialogos = dialogos.slice(qtdDialogos);
  registra(3, 'Clicar no botão "Tramitar"', `Caixas de confirmação: ${novosDialogos.length ? novosDialogos.join(' ; ') + ' (aceita)' : 'nenhuma'} | URL ${page.url()} | ${await texto(page)}`, c);
  const historico = await page.$$eval('main table tbody tr', rs => rs.map(r => Array.from(r.cells).map(td => td.innerText.trim()).join(' | ')));
  registra(3, 'Ler o Histórico de tramitação', historico.join(' // '), null);

  // ===== Tarefa 8: tela de documentos enviados pelo setor
  await page.getByRole('link', { name: 'Enviados', exact: true }).click();
  await page.waitForLoadState('load');
  c = await shot(page, 8, 'tela_enviados');
  const linhas = await page.$$eval('main table tbody tr', rs => rs.map(r => Array.from(r.cells).map(td => td.innerText.trim())));
  const minhas = linhas.filter(l => l[0] === numero);
  const cab = await page.$$eval('main table thead th', ths => ths.map(t => t.innerText.trim()));
  registra(8, 'Clicar em "Enviados" no menu', `URL ${page.url()} | Título e orientação: ${(await texto(page)).split('\n').slice(0, 3).join(' ')} | Colunas: ${cab.join(', ')} | Linhas com ${numero}: ${minhas.length} -> ${minhas.map(l => l.join(' | ')).join(' // ')}`, c);

  // ===== Tarefa 7: comprovante
  await page.getByRole('link', { name: numero, exact: true }).click();
  await page.waitForLoadState('load');
  const [popup] = await Promise.all([
    ctx.waitForEvent('page', { timeout: 5000 }).catch(() => null),
    page.getByRole('link', { name: 'Imprimir comprovante', exact: true }).click(),
  ]);
  const comp = popup || page;
  await comp.waitForLoadState('load');
  await comp.waitForTimeout(1000);
  c = await shot(comp, 7, 'comprovante');
  const compTexto = (await comp.innerText('body')).trim();
  registra(7, `Na tela Enviados, clicar em "${numero}"; na tela do documento, clicar em "Imprimir comprovante"`, `${popup ? 'Abriu em nova aba' : 'Abriu na mesma aba'} | URL ${comp.url()} | ${compTexto}`, c);
  const botoes = await comp.$$eval('button, a', els => els.map(e => e.innerText.trim()).filter(Boolean));
  registra(7, 'Procurar botão de impressão', `Botões/links na tela: ${botoes.join(', ')}`, null);
  const btnImprimir = comp.getByRole('button', { name: /imprimir/i }).first();
  if (await btnImprimir.count()) {
    await btnImprimir.click();
    await comp.waitForTimeout(1000);
    const chamadas = await comp.evaluate(() => window.__printChamado);
    registra(7, `Clicar no botão "${(await btnImprimir.innerText()).trim()}"`, `Chamadas a window.print registradas: ${chamadas} (o diálogo de impressão do navegador não é exibido em modo headless)`, null);
  } else {
    registra(7, 'Procurar botão "Imprimir"', 'Nenhum botão com o texto "Imprimir" encontrado', null);
  }

  fs.appendFileSync(PASSOS, `NUMERO=${numero}\nURL_DOC=${urlDoc}\nDIALOGOS=${JSON.stringify(dialogos)}\n`);
  await browser.close();
})().catch(e => { fs.appendFileSync(PASSOS, `[${hora()}] ERRO: ${e.message}\n`); console.error(e); process.exit(1); });
