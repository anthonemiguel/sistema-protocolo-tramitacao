// Rodada 2 - perfil: atendente recém-contratado
// Uso: SENHA=... node execucao.js
// Consolida os dois scripts executados nesta rodada: parte1 (tarefas 1 a 2B, executada como execucao.js)
// e parte2 (verificação complementar da tarefa 6, executada como complemento.js).
// A senha é lida de process.env.SENHA e nunca é gravada em arquivo.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'https://sistema-protocolo-tramitacao.onrender.com';
const USUARIO = 'testador';
const SAIDA = path.basename(__dirname) === 'saida' ? __dirname : path.join(__dirname, 'saida');
const CAPT = path.join(SAIDA, 'capturas');
const LOG = path.join(SAIDA, 'log_execucao_parcial.txt');
const DADOS = path.join(SAIDA, 'dados_execucao.json');
fs.mkdirSync(CAPT, { recursive: true });

const CPF_FICTICIO = '285.163.947-19'; // dígitos verificadores calculados pelo algoritmo público do CPF
const SUFIXO = ' - R2';

let n = 0;
const passos = [];
const dialogos = [];

function hora() {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Manaus', day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  }).format(new Date());
}

function registrar(tarefa, acao, tela, captura) {
  const p = { horario: hora(), tarefa, acao, tela, captura: captura || '-' };
  passos.push(p);
  const txt = `[${p.horario}] Tarefa ${p.tarefa}\n  Ação: ${p.acao}\n  Tela: ${p.tela}\n  Captura: ${p.captura}\n\n`;
  fs.appendFileSync(LOG, txt);
  console.log(txt);
}

async function capturar(page, tarefa, descricao) {
  n += 1;
  const nome = `${String(n).padStart(2, '0')}_tarefa${tarefa}_${descricao}.png`;
  await page.screenshot({ path: path.join(CAPT, nome), fullPage: true });
  return nome;
}

// Texto principal da página (sem o menu), compactado
async function textoPrincipal(page) {
  const sel = (await page.$('main')) ? 'main' : 'body';
  return (await page.innerText(sel)).replace(/\s*\n\s*/g, ' | ').trim();
}

// Mensagens de aviso/erro/sucesso exibidas
async function mensagens(page) {
  const textos = await page.$$eval(
    '[role=alert], .alert, .flash, .mensagem, .msg, .toast, .notice, .erro, .error, .sucesso, .success, .invalid-feedback',
    els => els.filter(e => e.offsetParent !== null).map(e => e.innerText.trim()).filter(Boolean));
  return [...new Set(textos)];
}

async function validacaoNativa(page) {
  return page.$$eval('input, select, textarea', els => els
    .filter(e => e.willValidate && !e.checkValidity())
    .map(e => (e.name || e.id) + ': ' + e.validationMessage));
}

async function historico(page) {
  const tabelas = await page.$$('table');
  for (const t of tabelas) {
    const cab = await t.innerText();
    if (/Origem/.test(cab) && /Destino/.test(cab)) {
      return t.$$eval('tbody tr', trs => trs.map(tr => Array.from(tr.querySelectorAll('td')).map(td => td.innerText.trim()).join(' / ')));
    }
  }
  return [];
}

async function campo(page, rotulo) {
  // Lê o valor exibido logo após um rótulo na tela de detalhe do documento
  const txt = await page.innerText('main').catch(() => page.innerText('body'));
  const linhas = txt.split('\n').map(s => s.trim()).filter(Boolean);
  const i = linhas.indexOf(rotulo);
  return i >= 0 ? linhas[i + 1] : '(rótulo não encontrado)';
}

async function irMenu(page, rotulo) {
  const noMenu = page.locator('nav a', { hasText: rotulo });
  if (await noMenu.count()) await noMenu.first().click();
  else await page.getByRole('link', { name: rotulo, exact: true }).first().click();
  await page.waitForLoadState('networkidle');
}

async function protocolar(page, tarefa, interessadoTexto, tipo, assunto, descCaptura) {
  await irMenu(page, 'Protocolar');
  let c = await capturar(page, tarefa, 'formulario_protocolar');
  registrar(tarefa, 'Clique no menu "Protocolar".', 'Formulário "Protocolar documento": ' + (await textoPrincipal(page)).slice(0, 400), c);
  const opcoes = await page.$$eval('#id_interessado option', os => os.map(o => ({ v: o.value, t: o.textContent.trim() })));
  const op = opcoes.find(o => o.t.startsWith(interessadoTexto));
  if (!op) {
    registrar(tarefa, `Procura do interessado "${interessadoTexto}" na lista "Interessado".`, 'O interessado não aparece na lista. Opções: ' + opcoes.map(o => o.t).join('; '), c);
    return null;
  }
  await page.selectOption('#id_interessado', op.v);
  await page.selectOption('#tipo', { label: tipo });
  await page.fill('#assunto', assunto);
  c = await capturar(page, tarefa, descCaptura + '_preenchido');
  registrar(tarefa, `Preenchimento: Interessado "${op.t}", Tipo "${tipo}", Assunto "${assunto}".`, 'Campos preenchidos, antes de clicar em "Protocolar".', c);
  await page.locator('form button', { hasText: 'Protocolar' }).click();
  await page.waitForLoadState('networkidle');
  const titulo = (await page.locator('main h1, main h2, h1').first().innerText().catch(() => '')).trim();
  const numero = (titulo.match(/\d{4}\/\d{5}/) || [null])[0];
  c = await capturar(page, tarefa, descCaptura + '_numero_gerado');
  const msgs = await mensagens(page);
  const hist = await historico(page);
  registrar(tarefa, 'Clique em "Protocolar".',
    `URL ${page.url().replace(BASE, '')}. Título: "${titulo}". Mensagens: ${msgs.length ? msgs.map(m => '"' + m + '"').join(' ; ') : '(nenhuma mensagem destacada)'}. ` +
    `Situação: "${await campo(page, 'Documento ' + numero) }". Setor atual: "${await campo(page, 'Setor atual')}". Histórico: ${hist.join(' || ') || '(vazio)'}`, c);
  return { numero, url: page.url(), assunto };
}

async function cadastrarInteressado(page, tarefa, nome, cpf, tel, email, desc) {
  await irMenu(page, 'Interessados');
  await page.locator('a', { hasText: 'Novo interessado' }).click();
  await page.waitForLoadState('networkidle');
  await page.fill('#nome', nome);
  await page.fill('#cpf_cnpj', cpf);
  if (tel) await page.fill('#telefone', tel);
  if (email) await page.fill('#email', email);
  let c = await capturar(page, tarefa, desc + '_preenchido');
  registrar(tarefa, `Menu "Interessados" > "Novo interessado". Preenchimento: Nome "${nome}", CPF ou CNPJ "${cpf}"${tel ? ', Telefone "' + tel + '"' : ''}${email ? ', E-mail "' + email + '"' : ''}.`, 'Formulário "Novo interessado" preenchido.', c);
  await page.locator('form button', { hasText: 'Salvar' }).click();
  await page.waitForLoadState('networkidle');
  const nat = await validacaoNativa(page);
  c = await capturar(page, tarefa, desc + '_resultado');
  const msgs = await mensagens(page);
  registrar(tarefa, 'Clique em "Salvar".',
    `URL ${page.url().replace(BASE, '')}. Mensagens: ${msgs.length ? msgs.map(m => '"' + m + '"').join(' ; ') : '(nenhuma mensagem destacada)'}. ` +
    (nat.length ? 'Validação do navegador: ' + nat.join('; ') + '. ' : '') + 'Texto da tela: ' + (await textoPrincipal(page)).slice(0, 700), c);
  return { url: page.url(), msgs };
}

async function contarNaLista(page, nome, cpf) {
  await irMenu(page, 'Interessados');
  const linhas = await page.$$eval('table tbody tr', trs => trs.map(tr => tr.innerText.replace(/\s+/g, ' ').trim()));
  const digitos = cpf.replace(/\D/g, '');
  const comNome = linhas.filter(l => l.includes(nome));
  const comCpf = linhas.filter(l => l.replace(/\D/g, '').includes(digitos));
  return { comNome, comCpf, total: linhas.length };
}

async function parte1() {
  if (!process.env.SENHA) { console.error('Defina a variável de ambiente SENHA.'); process.exit(1); }
  fs.writeFileSync(LOG, '');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  page.on('dialog', async d => {
    dialogos.push({ horario: hora(), tipo: d.type(), mensagem: d.message() });
    registrar(page.__tarefa || '?', `Caixa do navegador (${d.type()}) exibida; aceita (OK).`, `Texto literal: "${d.message()}"`, '-');
    await d.accept();
  });
  const r = {};
  try {
    // ---------------- Tarefa 1 ----------------
    page.__tarefa = '1';
    const t0 = Date.now();
    await page.goto(BASE, { timeout: 120000, waitUntil: 'networkidle' });
    let c = await capturar(page, '1', 'tela_login');
    registrar('1', `Abertura do endereço ${BASE} (carregamento em ${((Date.now() - t0) / 1000).toFixed(1)} s).`, `URL ${page.url().replace(BASE, '')}. Texto: ${await textoPrincipal(page)}`, c);
    await page.getByLabel('Usuário').fill(USUARIO);
    await page.getByLabel('Senha').fill(process.env.SENHA);
    registrar('1', `Preenchimento de "Usuário" com "${USUARIO}" e "Senha" com [senha omitida].`, 'Campos preenchidos.', '-');
    await page.locator('button', { hasText: 'Entrar' }).click();
    await page.waitForLoadState('networkidle');
    c = await capturar(page, '1', 'painel_protocolo_geral');
    registrar('1', 'Clique em "Entrar".', `URL ${page.url().replace(BASE, '')}. Texto: ${(await textoPrincipal(page)).slice(0, 1200)}`, c);
    r.painelInicial = await page.$$eval('table tbody tr', trs => trs.map(tr => tr.innerText.replace(/\s+/g, ' ').trim()));

    // ---------------- Tarefa 2 ----------------
    page.__tarefa = '2';
    r.doc1 = await protocolar(page, '2', 'Helena Castro Viana', 'Requerimento', 'Pedido de certidão negativa de débitos' + SUFIXO, 'requerimento');

    // ---------------- Tarefa 3 ----------------
    page.__tarefa = '3';
    const temEnviar = await page.locator('main').getByText(/enviar|encaminhar/i).count();
    registrar('3', 'Procura, na tela do documento ' + r.doc1.numero + ', de botão ou seção com os termos "Enviar" ou "Encaminhar".',
      temEnviar ? `Foram encontrados ${temEnviar} elemento(s) com esses termos.` : 'Nenhum elemento com "Enviar" ou "Encaminhar". A seção disponível chama-se "Tramitar para outro setor", com o botão "Tramitar".', '-');
    await page.selectOption('#id_setor_destino', { label: 'Secretaria de Finanças (SEFIN)' });
    await page.fill('#despacho', 'Encaminho para análise e emissão da certidão' + SUFIXO + '.');
    c = await capturar(page, '3', 'tramitar_preenchido');
    registrar('3', 'Seleção de "Setor de destino" = "Secretaria de Finanças (SEFIN)" e preenchimento de "Despacho" = "Encaminho para análise e emissão da certidão - R2.".', 'Seção "Tramitar para outro setor" preenchida.', c);
    await page.locator('form button', { hasText: 'Tramitar' }).click();
    await page.waitForLoadState('networkidle');
    c = await capturar(page, '3', 'historico_apos_envio');
    r.histDoc1 = await historico(page);
    registrar('3', 'Clique em "Tramitar".',
      `URL ${page.url().replace(BASE, '')}. Mensagens: ${(await mensagens(page)).map(m => '"' + m + '"').join(' ; ') || '(nenhuma mensagem destacada)'}. Setor atual: "${await campo(page, 'Setor atual')}". Histórico: ${r.histDoc1.join(' || ')}. ` +
      `Seção "Tramitar para outro setor" ainda visível: ${(await page.locator('#id_setor_destino').count()) ? 'sim' : 'não'}.`, c);
    await irMenu(page, 'Painel');
    c = await capturar(page, '3', 'painel_apos_envio');
    const painel2 = await page.$$eval('table tbody tr', trs => trs.map(tr => tr.innerText.replace(/\s+/g, ' ').trim()));
    r.doc1NoPainel = painel2.some(l => l.includes(r.doc1.numero));
    registrar('3', 'Clique no menu "Painel" para conferir a lista do Protocolo Geral.',
      `O documento ${r.doc1.numero} ${r.doc1NoPainel ? 'AINDA aparece' : 'não aparece mais'} na lista "Documentos em Protocolo Geral (PROT)" (${painel2.length} linha(s)).`, c);

    // ---------------- Tarefa 4 ----------------
    page.__tarefa = '4';
    registrar('4', 'Procura do documento ' + r.doc1.numero + ' no Painel (primeiro lugar visitado).', 'O Painel lista apenas documentos do Protocolo Geral e não tem campo de busca; o documento não está ali. Próximo passo: menu "Consulta".', 'captura anterior');
    await irMenu(page, 'Consulta');
    await page.getByLabel('Número de protocolo').fill(r.doc1.numero);
    await page.locator('form button', { hasText: 'Consultar' }).click();
    await page.waitForLoadState('networkidle');
    c = await capturar(page, '4', 'busca_por_numero');
    registrar('4', `Menu "Consulta"; campo "Número de protocolo" = "${r.doc1.numero}"; clique em "Consultar".`, `URL ${page.url().replace(BASE, '')}. Texto: ${(await textoPrincipal(page)).slice(0, 900)}`, c);
    const linkNum = page.locator('main a', { hasText: r.doc1.numero });
    if (await linkNum.count()) {
      await linkNum.first().click();
      await page.waitForLoadState('networkidle');
    }
    c = await capturar(page, '4', 'documento_aberto_pela_busca_numero');
    registrar('4', 'Abertura do documento a partir do resultado (quando havia link; se a consulta já abriu o documento, nenhum clique adicional).', `URL ${page.url().replace(BASE, '')}. Título: "${(await page.locator('main h1, main h2, h1').first().innerText()).trim()}". Setor atual: "${await campo(page, 'Setor atual')}". Histórico: ${(await historico(page)).join(' || ')}`, c);

    await irMenu(page, 'Consulta');
    await page.getByLabel('Ou interessado (nome, CPF ou CNPJ)').fill('Helena Castro Viana');
    await page.locator('form button', { hasText: 'Consultar' }).click();
    await page.waitForLoadState('networkidle');
    c = await capturar(page, '4', 'busca_por_interessado');
    const txtBuscaNome = await textoPrincipal(page);
    r.achouPorNome = txtBuscaNome.includes(r.doc1.numero);
    registrar('4', 'Menu "Consulta"; campo "Ou interessado (nome, CPF ou CNPJ)" = "Helena Castro Viana"; clique em "Consultar".', `URL ${page.url().replace(BASE, '')}. O número ${r.doc1.numero} ${r.achouPorNome ? 'aparece' : 'NÃO aparece'} no resultado. Texto: ${txtBuscaNome.slice(0, 1200)}`, c);
    const linkNome = page.locator('main a', { hasText: r.doc1.numero });
    if (await linkNome.count()) {
      await linkNome.first().click();
      await page.waitForLoadState('networkidle');
      c = await capturar(page, '4', 'documento_aberto_pela_busca_interessado');
      registrar('4', `Clique no número ${r.doc1.numero} no resultado.`, `URL ${page.url().replace(BASE, '')}. Setor atual: "${await campo(page, 'Setor atual')}". Histórico: ${(await historico(page)).join(' || ')}`, c);
    }

    // ---------------- Tarefa 5 ----------------
    page.__tarefa = '5';
    r.doc2 = await protocolar(page, '5', 'Antônio Carlos Bezerra', 'Requerimento', 'Solicitação de segunda via de alvará' + SUFIXO, 'segundo_documento');
    const qtdDialogosAntes = dialogos.length;
    await page.locator('form button', { hasText: 'Arquivar documento' }).click();
    await page.waitForLoadState('networkidle');
    r.dialogoArquivar = dialogos.length > qtdDialogosAntes ? dialogos[dialogos.length - 1].mensagem : null;
    c = await capturar(page, '5', 'documento_arquivado');
    r.situacaoDoc2 = await campo(page, 'Documento ' + r.doc2.numero);
    const formTramitar = await page.locator('#id_setor_destino').count();
    const botaoTramitar = await page.locator('button', { hasText: 'Tramitar' }).count();
    registrar('5', 'Clique em "Arquivar documento".',
      `${r.dialogoArquivar ? 'Caixa de confirmação exibida e aceita (texto acima).' : 'NENHUMA caixa de confirmação foi exibida.'} URL ${page.url().replace(BASE, '')}. Mensagens: ${(await mensagens(page)).map(m => '"' + m + '"').join(' ; ') || '(nenhuma mensagem destacada)'}. Situação: "${r.situacaoDoc2}". ` +
      `Campo "Setor de destino" presente: ${formTramitar ? 'sim' : 'não'}; botão "Tramitar" presente: ${botaoTramitar ? 'sim' : 'não'}. Texto: ${(await textoPrincipal(page)).slice(0, 900)}`, c);
    r.envioBloqueado = !formTramitar && !botaoTramitar;
    // Reabre pela Consulta, como o atendente faria para tentar de novo
    await irMenu(page, 'Consulta');
    await page.getByLabel('Número de protocolo').fill(r.doc2.numero);
    await page.locator('form button', { hasText: 'Consultar' }).click();
    await page.waitForLoadState('networkidle');
    const linkNum2 = page.locator('main a', { hasText: r.doc2.numero });
    if (await linkNum2.count()) { await linkNum2.first().click(); await page.waitForLoadState('networkidle'); }
    c = await capturar(page, '5', 'arquivado_reaberto_sem_envio');
    registrar('5', `Nova abertura do documento ${r.doc2.numero} pelo menu "Consulta", à procura de opção para enviá-lo a outro setor.`,
      `Situação: "${await campo(page, 'Documento ' + r.doc2.numero)}". Campo "Setor de destino" presente: ${(await page.locator('#id_setor_destino').count()) ? 'sim' : 'não'}; botão "Tramitar" presente: ${(await page.locator('button', { hasText: 'Tramitar' }).count()) ? 'sim' : 'não'}. Texto: ${(await textoPrincipal(page)).slice(0, 700)}`, c);

    // ---------------- Tarefa 6 ----------------
    page.__tarefa = '6';
    r.t6 = await cadastrarInteressado(page, '6', 'Interessado CPF Inválido' + SUFIXO, '111.111.111-11', '', '', 'cpf_111');
    r.t6lista = await contarNaLista(page, 'Interessado CPF Inválido' + SUFIXO, '111.111.111-11');
    c = await capturar(page, '6', 'lista_interessados_apos_recusa');
    registrar('6', 'Menu "Interessados" para conferir a lista.', `Linhas com o nome "Interessado CPF Inválido - R2": ${r.t6lista.comNome.length}; linhas com o CPF 111.111.111-11: ${r.t6lista.comCpf.length}.`, c);

    // ---------------- Tarefa 2A ----------------
    page.__tarefa = '2A';
    registrar('2A', 'CPF fictício gerado para o teste.', `CPF usado: ${CPF_FICTICIO} (dígitos verificadores calculados pelo algoritmo público).`, '-');
    r.t2a = await cadastrarInteressado(page, '2A', 'Interessado Teste' + SUFIXO, CPF_FICTICIO, '(92) 90000-0002', 'interessado.teste.r2@exemplo.com', 'novo_interessado');
    r.t2alista = await contarNaLista(page, 'Interessado Teste' + SUFIXO, CPF_FICTICIO);
    c = await capturar(page, '2A', 'lista_interessados_com_novo');
    registrar('2A', 'Menu "Interessados" para conferir a lista.', `Linhas com o nome "Interessado Teste - R2": ${r.t2alista.comNome.length} (${r.t2alista.comNome.join(' ; ')}).`, c);
    r.doc3 = await protocolar(page, '2A', 'Interessado Teste' + SUFIXO, 'Requerimento', 'Pedido de informação sobre inscrição municipal' + SUFIXO, 'documento_novo_interessado');

    // ---------------- Tarefa 2B ----------------
    page.__tarefa = '2B';
    r.t2b = await cadastrarInteressado(page, '2B', 'Interessado Teste Duplicado' + SUFIXO, CPF_FICTICIO, '', '', 'cpf_repetido');
    r.t2blista = await contarNaLista(page, 'Interessado Teste Duplicado' + SUFIXO, CPF_FICTICIO);
    c = await capturar(page, '2B', 'lista_interessados_apos_repeticao');
    registrar('2B', 'Menu "Interessados" para conferir a lista.', `Linhas com o CPF ${CPF_FICTICIO}: ${r.t2blista.comCpf.length} (${r.t2blista.comCpf.join(' ; ')}).`, c);
    // Variante: mesmo CPF digitado sem pontos e traço (o formulário informa que é aceito)
    r.t2b2 = await cadastrarInteressado(page, '2B', 'Interessado Teste Duplicado sem pontuação' + SUFIXO, CPF_FICTICIO.replace(/\D/g, ''), '', '', 'cpf_repetido_sem_pontuacao');
    r.t2b2lista = await contarNaLista(page, 'Interessado Teste Duplicado', CPF_FICTICIO);
    c = await capturar(page, '2B', 'lista_interessados_apos_repeticao_sem_pontuacao');
    registrar('2B', 'Menu "Interessados" para conferir a lista.', `Linhas com o CPF ${CPF_FICTICIO}: ${r.t2b2lista.comCpf.length} (${r.t2b2lista.comCpf.join(' ; ')}).`, c);
  } catch (e) {
    const c = await capturar(page, page.__tarefa || 'X', 'erro_execucao').catch(() => '-');
    registrar(page.__tarefa || '?', 'Execução interrompida por erro do script.', String(e && e.message || e).split('\n')[0], c);
    r.erro = String(e && e.message || e);
  } finally {
    fs.writeFileSync(DADOS, JSON.stringify({ passos, dialogos, resultados: r }, null, 2));
    await browser.close();
  }
}

// Parte 2 - verificação complementar da tarefa 6 (executada originalmente como arquivo separado, complemento.js)
const CAPT2 = CAPT;
const LOG2 = path.join(SAIDA, 'log_complemento_parcial.txt');
const hora2 = () => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Manaus', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date());
function registrar2(tarefa, acao, tela, captura) {
  const txt = `[${hora2()}] Tarefa ${tarefa}\n  Ação: ${acao}\n  Tela: ${tela}\n  Captura: ${captura || '-'}\n\n`;
  fs.appendFileSync(LOG2, txt); console.log(txt);
}
async function parte2() {
  fs.writeFileSync(LOG2, '');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await page.goto(BASE, { timeout: 120000, waitUntil: 'networkidle' });
  await page.getByLabel('Usuário').fill('testador');
  await page.getByLabel('Senha').fill(process.env.SENHA);
  await page.locator('button', { hasText: 'Entrar' }).click();
  await page.waitForLoadState('networkidle');
  registrar2('6 (complemento)', 'Novo acesso: login com "testador" e [senha omitida].', `URL ${page.url().replace(BASE, '')}.`, '-');
  await page.locator('nav a', { hasText: 'Interessados' }).click();
  await page.locator('a', { hasText: 'Novo interessado' }).click();
  await page.waitForLoadState('networkidle');
  await page.fill('#nome', 'Interessado CPF Inválido - R2');
  await page.locator('#cpf_cnpj').pressSequentially('111.111.111-11', { delay: 60 });
  const digitado = await page.inputValue('#cpf_cnpj');
  await page.locator('form button', { hasText: 'Salvar' }).click();
  await page.waitForLoadState('networkidle');
  const atributo = await page.getAttribute('#cpf_cnpj', 'value');
  const exibido = await page.inputValue('#cpf_cnpj');
  const msg = (await page.locator('.alert').first().innerText().catch(() => '')).trim();
  await page.screenshot({ path: path.join(CAPT2, '33_tarefa6_cpf_111_digitado_tecla_a_tecla.png'), fullPage: true });
  registrar2('6 (complemento)', 'Menu "Interessados" > "Novo interessado"; Nome "Interessado CPF Inválido - R2"; CPF digitado tecla a tecla "111.111.111-11"; clique em "Salvar".',
    `Valor no campo antes de salvar: "${digitado}". Mensagem: "${msg}". Valor exibido no campo "CPF ou CNPJ" após a recusa: "${exibido}" (atributo value devolvido pela página: "${atributo}").`, '33_tarefa6_cpf_111_digitado_tecla_a_tecla.png');
  await page.locator('form button', { hasText: 'Salvar' }).click();
  await page.waitForLoadState('networkidle');
  const msg2 = (await page.locator('.alert').first().innerText().catch(() => '')).trim();
  const exibido2 = await page.inputValue('#cpf_cnpj');
  await page.screenshot({ path: path.join(CAPT2, '34_tarefa6_cpf_111_segundo_salvar.png'), fullPage: true });
  registrar2('6 (complemento)', 'Novo clique em "Salvar" sem alterar o campo (como faria quem não percebe a mudança no valor).',
    `Mensagem: "${msg2}". Valor exibido no campo "CPF ou CNPJ": "${exibido2}".`, '34_tarefa6_cpf_111_segundo_salvar.png');
  await page.locator('nav a', { hasText: 'Interessados' }).click();
  await page.waitForLoadState('networkidle');
  const linhas = await page.$$eval('table tbody tr', trs => trs.map(tr => tr.innerText.replace(/\s+/g, ' ').trim()));
  registrar2('6 (complemento)', 'Menu "Interessados" para conferir a lista.', `Linhas com "Interessado CPF Inválido - R2": ${linhas.filter(l => l.includes('Interessado CPF Inválido')).length}; total de linhas: ${linhas.length}.`, '-');
  await browser.close();
}

(async () => {
  await parte1();
  await parte2();
})();
