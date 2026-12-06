// Rodada 1, reexecução. Uso: SENHA=... node execucao.js  (a senha é lida de process.env.SENHA)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'https://sistema-protocolo-tramitacao.onrender.com';
const CAP = path.join(__dirname, 'capturas');
// RETOMAR=7: retomada só da tarefa 7 (só leitura), após a 1ª execução completa; refaz o login e reaproveita os números registrados na tarefa 2.
const RETOMAR = process.env.RETOMAR || '';
const SAIDA_JSON = path.join(__dirname, '..', RETOMAR ? `passos_retomada_t${RETOMAR}.json` : 'passos.json');
fs.mkdirSync(CAP, { recursive: true });

const passos = [];
let n = 0;
const hora = () => new Date().toLocaleString('pt-BR', { timeZone: 'America/Manaus' });
function reg(tarefa, acao, tela, captura = '') {
  const p = { hora: hora(), tarefa, acao, tela, captura };
  passos.push(p);
  console.log(JSON.stringify(p));
  fs.writeFileSync(SAIDA_JSON, JSON.stringify(passos, null, 2));
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(60000);

  const dialogos = [];
  page.on('dialog', async d => { dialogos.push(`[${d.type()}] ${d.message()}`); reg('-', `Caixa do navegador (${d.type()}) aceita`, `Texto: "${d.message()}"`); await d.accept(); });
  const erros = [];
  page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(BASE)) erros.push(`${r.status()} ${r.url().replace(BASE, '')}`); });

  const shot = async (desc, tarefa) => {
    n += 1;
    const nome = `${String(n).padStart(2, '0')}_tarefa${tarefa}_${desc}.png`;
    await page.screenshot({ path: path.join(CAP, nome), fullPage: true });
    return nome;
  };
  const corpo = async () => (await page.locator('main').first().innerText().catch(async () => page.locator('body').innerText())).replace(/\s+\n/g, '\n').trim();
  const alertas = async () => (await page.locator('.alert, .invalid-feedback, .text-danger, .errorlist').allInnerTexts()).map(s => s.trim()).filter(Boolean).join(' | ');
  const menu = async rotulo => { await page.locator('nav').getByRole('link', { name: rotulo, exact: true }).first().click(); await page.waitForLoadState('networkidle'); };
  const numeroDoc = async () => { const t = await page.locator('h1, h2').first().innerText(); const m = t.match(/\d{4}\/\d{5}/); return m ? m[0] : null; };
  const historico = async () => (await page.locator('table').last().innerText().catch(() => '')).trim();
  const tabela = async () => (await page.locator('table').first().innerText().catch(() => '(sem tabela)')).trim();

  // ---------------- Tarefa 1
  if (!RETOMAR) try {
    await page.goto(BASE, { timeout: 120000 });
    reg('1', `Acesso ao endereço do sistema`, `Tela de login (${page.url().replace(BASE, '')}): ${(await page.locator('body').innerText()).replace(/\n+/g, ' / ')}`, await shot('tela_login', '1'));
    await page.getByLabel('Usuário', { exact: true }).fill('testador');
    await page.getByLabel('Senha', { exact: true }).fill(process.env.SENHA);
    await page.getByLabel('Senha', { exact: true }).press('Enter');
    await page.waitForURL(/painel/, { timeout: 120000 });
    await page.waitForLoadState('networkidle');
    const t = await tabela();
    const arqNaLista = t.split('\n').filter(l => /Arquivado/.test(l));
    reg('1', 'Usuário "testador" e senha [senha omitida] preenchidos; Enter no campo Senha', `Painel aberto (${page.url().replace(BASE, '')}). Abas: "Em tramitação" e "Arquivados no setor". Lista principal:\n${t}\nLinhas com situação "Arquivado" na lista principal: ${arqNaLista.length}`, await shot('painel_em_tramitacao', '1'));
    await page.getByRole('link', { name: 'Arquivados no setor', exact: true }).click();
    await page.waitForLoadState('networkidle');
    reg('1', 'Clique em "Arquivados no setor"', `URL ${page.url().replace(BASE, '')}. Lista:\n${await tabela()}`, await shot('painel_arquivados', '1'));
  } catch (e) { reg('1', 'ERRO na execução', e.message.split('\n')[0], await shot('erro', '1').catch(() => '')); }

  // ---------------- Tarefa 2 e 1A
  let docs = []; // {numero, url, interessado, assunto}
  const lote = [
    ['Helena Castro Viana', 'Pedido de certidão negativa de débitos - R1 reexecução'],
    ['Luciana Farias Teles', 'Pedido de revisão de lançamento de IPTU - R1 reexecução'],
    ['Antônio Carlos Bezerra', 'Pedido de isenção de taxa de coleta de lixo - R1 reexecução'],
  ];
  if (RETOMAR === '7') {
    await page.goto(BASE, { timeout: 120000 });
    await page.getByLabel('Usuário', { exact: true }).fill('testador');
    await page.getByLabel('Senha', { exact: true }).fill(process.env.SENHA);
    await page.getByLabel('Senha', { exact: true }).press('Enter');
    await page.waitForURL(/painel/, { timeout: 120000 });
    reg('7', 'Retomada: login com usuário "testador" e senha [senha omitida]; Enter', `URL ${page.url().replace(BASE, '')}.`);
    n = 21;
    docs = [{ numero: '2026/00031' }, { numero: '2026/00033' }, { numero: '2026/00034' }];
  }
  if (!RETOMAR) for (let i = 0; i < lote.length; i++) {
    const [interessado, assunto] = lote[i];
    try {
      await menu('Protocolar');
      const opt = await page.locator('#id_interessado option', { hasText: interessado }).first().innerText();
      await page.getByLabel('Interessado', { exact: true }).selectOption({ label: opt.trim() });
      await page.getByLabel('Tipo', { exact: true }).selectOption({ label: 'Requerimento' });
      await page.getByLabel('Assunto', { exact: true }).fill(assunto);
      if (i === 0) reg('2', `Menu "Protocolar": formulário preenchido (interessado ${opt.trim()}, tipo Requerimento, assunto "${assunto}")`, 'Formulário "Protocolar documento" preenchido.', await shot('form_protocolar_doc1', '2'));
      await page.getByLabel('Assunto', { exact: true }).press('Enter');
      await page.waitForLoadState('networkidle');
      const num = await numeroDoc();
      const h = await historico();
      docs.push({ numero: num, url: page.url(), interessado, assunto });
      reg('2', `Documento ${i + 1}: Enter no campo Assunto (interessado ${interessado}, Requerimento, "${assunto}")`, `URL ${page.url().replace(BASE, '')}. Mensagens: ${await alertas() || '(nenhuma)'}. Número exibido: ${num}. Histórico:\n${h}`, await shot(`doc${i + 1}_registrado`, '2'));
    } catch (e) { reg('2', `ERRO no documento ${i + 1}`, e.message.split('\n')[0], await shot(`erro_doc${i + 1}`, '2').catch(() => '')); }
  }
  const nums = docs.map(d => d.numero);
  if (!RETOMAR) reg('2', 'Verificação dos números gerados', `Números: ${nums.join(', ')}. Formato ano/sequencial: ${nums.every(x => /^\d{4}\/\d{5}$/.test(x || '')) ? 'sim' : 'não'}. Repetição: ${new Set(nums).size !== nums.length ? 'SIM' : 'não'}.`);

  // ---------------- Tarefa 3
  const d1 = docs[0];
  if (!RETOMAR) try {
    await menu('Painel');
    await page.getByRole('main').getByRole('link', { name: d1.numero, exact: true }).click();
    await page.waitForLoadState('networkidle');
    await page.getByLabel('Setor de destino', { exact: true }).selectOption({ label: 'Secretaria de Finanças (SEFIN)' });
    await page.getByLabel('Despacho', { exact: true }).fill('Para análise e emissão da certidão. - R1 reexecução');
    reg('3', `Painel > ${d1.numero}; setor de destino "Secretaria de Finanças (SEFIN)"; despacho "Para análise e emissão da certidão. - R1 reexecução"`, 'Formulário de tramitação preenchido.', await shot('form_tramitar_sefin', '3'));
    await page.getByRole('button', { name: 'Tramitar', exact: true }).click();
    await page.waitForLoadState('networkidle');
    reg('3', 'Clique em "Tramitar"', `URL ${page.url().replace(BASE, '')}. Mensagens: ${await alertas() || '(nenhuma)'}.\nTela:\n${await corpo()}`, await shot('apos_tramitar', '3'));
    await menu('Painel');
    const t = await tabela();
    reg('3', 'Menu "Painel"', `Documento ${d1.numero} na lista do PROT: ${t.includes(d1.numero) ? 'SIM' : 'não'}.\nLista:\n${t}`, await shot('painel_apos_tramitar', '3'));
  } catch (e) { reg('3', 'ERRO', e.message.split('\n')[0], await shot('erro', '3').catch(() => '')); }

  // ---------------- Tarefa 4
  if (!RETOMAR) try {
    await menu('Consulta');
    await page.getByLabel('Número de protocolo', { exact: true }).fill(d1.numero);
    await page.getByLabel('Número de protocolo', { exact: true }).press('Enter');
    await page.waitForLoadState('networkidle');
    reg('4', `Menu "Consulta"; número "${d1.numero}"; Enter`, `URL ${page.url().replace(BASE, '')}. Mensagens: ${await alertas() || '(nenhuma)'}.\nTela:\n${await corpo()}`, await shot('consulta_por_numero', '4'));
    if (!/\/documentos\/\d+$/.test(page.url())) {
      await page.getByRole('main').getByRole('link', { name: d1.numero, exact: true }).click();
      await page.waitForLoadState('networkidle');
    }
    reg('4', `Abertura do documento ${d1.numero} a partir da consulta por número`, `URL ${page.url().replace(BASE, '')}.\nTela:\n${await corpo()}`, await shot('doc_aberto_pela_consulta_numero', '4'));
    await menu('Consulta');
    await page.getByLabel('Ou interessado (nome, CPF ou CNPJ)', { exact: true }).fill(d1.interessado);
    await page.getByLabel('Ou interessado (nome, CPF ou CNPJ)', { exact: true }).press('Enter');
    await page.waitForLoadState('networkidle');
    const t = await corpo();
    reg('4', `Menu "Consulta"; interessado "${d1.interessado}"; Enter`, `URL ${page.url().replace(BASE, '')}. ${d1.numero} na lista: ${t.includes(d1.numero) ? 'sim' : 'NÃO'}.\nTela:\n${t}`, await shot('consulta_por_interessado', '4'));
    await page.getByRole('main').getByRole('link', { name: d1.numero, exact: true }).click();
    await page.waitForLoadState('networkidle');
    reg('4', `Clique em ${d1.numero} no resultado`, `URL ${page.url().replace(BASE, '')}. Histórico:\n${await historico()}`, await shot('doc_aberto_pela_consulta_interessado', '4'));
  } catch (e) { reg('4', 'ERRO', e.message.split('\n')[0], await shot('erro', '4').catch(() => '')); }

  // ---------------- Tarefa 4R
  if (!RETOMAR) try {
    await menu('Painel');
    reg('4R', 'Menu "Painel"', `URL ${page.url().replace(BASE, '')}.`);
    for (const d of docs) {
      await menu('Consulta');
      await page.getByLabel('Número de protocolo', { exact: true }).fill(d.numero);
      await page.getByRole('button', { name: 'Consultar', exact: true }).click();
      await page.waitForLoadState('networkidle');
      const t = await corpo();
      reg('4R', `Menu "Consulta"; número "${d.numero}"; clique em "Consultar"`, `URL ${page.url().replace(BASE, '')}. Mensagens: ${await alertas() || '(nenhuma)'}.\nTela:\n${t}`, await shot(`consulta_${d.numero.replace('/', '-')}`, '4R'));
    }
  } catch (e) { reg('4R', 'ERRO', e.message.split('\n')[0], await shot('erro', '4R').catch(() => '')); }

  // ---------------- Tarefa 5
  if (!RETOMAR) try {
    await menu('Protocolar');
    const opt = await page.locator('#id_interessado option', { hasText: 'Ricardo Moura Sampaio' }).first().innerText();
    await page.getByLabel('Interessado', { exact: true }).selectOption({ label: opt.trim() });
    await page.getByLabel('Tipo', { exact: true }).selectOption({ label: 'Requerimento' });
    await page.getByLabel('Assunto', { exact: true }).fill('Pedido de cancelamento de inscrição municipal - R1 reexecução');
    await page.getByLabel('Assunto', { exact: true }).press('Enter');
    await page.waitForLoadState('networkidle');
    const num5 = await numeroDoc();
    reg('5', 'Menu "Protocolar"; Ricardo Moura Sampaio, Requerimento, "Pedido de cancelamento de inscrição municipal - R1 reexecução"; Enter', `Número: ${num5}. Mensagens: ${await alertas() || '(nenhuma)'}.`, await shot('doc_registrado_para_arquivar', '5'));
    docs.push({ numero: num5, url: page.url() });
    const antes = dialogos.length;
    await page.getByRole('button', { name: 'Arquivar documento', exact: true }).click();
    await page.waitForLoadState('networkidle');
    reg('5', 'Clique em "Arquivar documento"', `Caixa de confirmação exibida: ${dialogos.length > antes ? 'sim — ' + dialogos.slice(antes).join(' / ') : 'NÃO'}. URL ${page.url().replace(BASE, '')}. Mensagens: ${await alertas() || '(nenhuma)'}.\nTela:\n${await corpo()}`, await shot('apos_arquivar', '5'));
    const temTramitar = await page.getByRole('button', { name: 'Tramitar', exact: true }).count();
    const temSetor = await page.getByLabel('Setor de destino', { exact: true }).count();
    reg('5', 'Verificação da opção de envio a outro setor', `Botão "Tramitar" presente: ${temTramitar ? 'SIM' : 'não'}; campo "Setor de destino" presente: ${temSetor ? 'SIM' : 'não'}.`);
  } catch (e) { reg('5', 'ERRO', e.message.split('\n')[0], await shot('erro', '5').catch(() => '')); }

  // ---------------- Tarefa 6
  if (!RETOMAR) try {
    await menu('Interessados');
    await page.getByRole('main').getByRole('link', { name: 'Novo interessado', exact: true }).click();
    await page.waitForLoadState('networkidle');
    await page.getByLabel('Nome ou razão social', { exact: true }).fill('Interessado CPF repetido - R1 reexecução');
    await page.getByLabel('CPF ou CNPJ', { exact: true }).fill('111.111.111-11');
    reg('6', 'Menu "Interessados" > "Novo interessado"; nome "Interessado CPF repetido - R1 reexecução"; CPF "111.111.111-11"', 'Formulário preenchido.', await shot('form_interessado_cpf', '6'));
    await page.getByLabel('CPF ou CNPJ', { exact: true }).press('Enter');
    await page.waitForLoadState('networkidle');
    const valor = await page.getByLabel('CPF ou CNPJ', { exact: true }).inputValue().catch(() => '(campo não encontrado)');
    const valid = await page.getByLabel('CPF ou CNPJ', { exact: true }).evaluate(e => e.validationMessage).catch(() => '');
    reg('6', 'Enter no campo CPF ou CNPJ', `URL ${page.url().replace(BASE, '')}. Mensagens: ${await alertas() || '(nenhuma)'}. Mensagem de validação do navegador: ${valid || '(nenhuma)'}. Valor do campo após o envio: "${valor}".\nTela:\n${await corpo()}`, await shot('apos_enviar_cpf', '6'));
  } catch (e) { reg('6', 'ERRO', e.message.split('\n')[0], await shot('erro', '6').catch(() => '')); }

  // ---------------- Tarefa 7
  try {
    await menu('Painel');
    await page.getByRole('main').getByRole('link', { name: docs[1].numero, exact: true }).click();
    await page.waitForLoadState('networkidle');
    reg('7', `Menu "Painel"; clique no número ${docs[1].numero}`, `Botões/links visíveis: ${(await page.getByRole('main').getByRole('link').allInnerTexts()).join(' | ')}`, await shot('doc_tela_com_opcoes', '7'));
    const [nova] = await Promise.all([
      ctx.waitForEvent('page', { timeout: 5000 }).catch(() => null),
      page.getByRole('link', { name: 'Imprimir comprovante', exact: true }).click(),
    ]);
    const alvo = nova || page;
    await alvo.waitForLoadState('networkidle');
    const txt = (await alvo.locator('body').innerText()).trim();
    n += 1; const nome = `${String(n).padStart(2, '0')}_tarefa7_comprovante.png`;
    await alvo.screenshot({ path: path.join(CAP, nome), fullPage: true });
    reg('7', 'Clique em "Imprimir comprovante"', `${nova ? 'Abriu em nova aba. ' : ''}URL ${alvo.url().replace(BASE, '')}.\nTela:\n${txt}`, nome);
  } catch (e) { reg('7', 'ERRO', e.message.split('\n')[0], await shot('erro', '7').catch(() => '')); }

  reg('-', 'Fim', `Respostas HTTP com erro durante a execução: ${erros.length ? erros.join('; ') : 'nenhuma'}. Caixas do navegador: ${dialogos.length ? dialogos.join(' / ') : 'nenhuma'}.`);
  await browser.close();
})().catch(e => { console.error('ERRO GERAL', e.message); process.exit(1); });
