// Rodada 4 - perfil: servidor com pouca familiaridade com computador
// Execução: SENHA=... node execucao.js   (a senha é lida de process.env.SENHA)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'https://sistema-protocolo-tramitacao.onrender.com';
const SAIDA = path.join(__dirname, 'saida');
const CAPT = path.join(SAIDA, 'capturas');
const EVENTOS = path.join(__dirname, 'eventos.json');
const SENHA = process.env.SENHA;
if (!SENHA) { console.error('Defina SENHA no ambiente.'); process.exit(1); }
const ATRASO = 150; // digitação lenta, tecla a tecla

// Retomada: a 1a execução parou na tarefa 3 (após o envio a SEFIN). Com RETOMAR=3, os eventos e
// a numeração de capturas anteriores são mantidos e a execução continua da conferência do painel.
const RETOMAR = process.env.RETOMAR || '';
const eventos = RETOMAR ? JSON.parse(fs.readFileSync(EVENTOS, 'utf8')) : [];
let nn = RETOMAR ? fs.readdirSync(CAPT).filter((f) => f.endsWith('.png')).length : 0;
const hora = () => new Date().toLocaleString('pt-BR', { timeZone: 'America/Manaus' });
const salvar = () => fs.writeFileSync(EVENTOS, JSON.stringify(eventos, null, 2));
function reg(tarefa, acao, tela, captura) {
  // nunca registrar a senha
  const limpa = (s) => (s || '').split(SENHA).join('[senha omitida]');
  const e = { hora: hora(), tarefa, acao: limpa(acao), tela: limpa(tela), captura: captura || '' };
  eventos.push(e); salvar();
  console.log(`[${e.hora}] ${tarefa} | ${e.acao} | ${e.tela.slice(0, 400).replace(/\n/g, ' / ')} | ${e.captura}`);
}
async function cap(page, tarefa, desc) {
  nn += 1;
  const nome = `${String(nn).padStart(2, '0')}_tarefa${tarefa}_${desc}.png`;
  await page.screenshot({ path: path.join(CAPT, nome), fullPage: true });
  return nome;
}
const texto = async (page, sel = 'main, body') => (await page.locator(sel).first().innerText()).trim();
const corpo = async (page) => (await page.locator('body').innerText()).trim();
async function digitar(locator, valor) { await locator.click(); await locator.pressSequentially(valor, { delay: ATRASO }); }
async function esperar(page) { await page.waitForLoadState('load'); await page.waitForTimeout(800); }

function ligarDialogos(page, tarefaRef) {
  page.on('dialog', async (d) => {
    reg(tarefaRef.atual, `Caixa de diálogo do navegador (${d.type()}) exibida; aceita (OK)`, `Texto literal: "${d.message()}"`, '');
    await d.accept();
  });
}

async function analisarCelular(page) {
  return await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const r = { larguraJanela: vw, larguraPagina: document.documentElement.scrollWidth, rolagemLateralPagina: document.documentElement.scrollWidth > vw };
    r.tabelas = Array.from(document.querySelectorAll('table')).map((t) => {
      const pai = t.parentElement;
      return { larguraTabela: Math.round(t.getBoundingClientRect().width), larguraContainer: pai.clientWidth, containerRolavel: pai.scrollWidth > pai.clientWidth, overflowX: getComputedStyle(pai).overflowX };
    });
    r.foraDaTela = Array.from(document.querySelectorAll('a,button,input,select,textarea')).filter((e) => {
      const b = e.getBoundingClientRect(); const st = getComputedStyle(e);
      if (st.display === 'none' || st.visibility === 'hidden' || b.width === 0) return false;
      if (e.closest('.table-responsive')) return false;
      return b.right > vw + 1 || b.left < -1;
    }).map((e) => (e.innerText || e.name || e.tagName).trim().slice(0, 40));
    r.textoCortado = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,p,label,a,button,td,th,dt,dd,span,div.alert')).filter((e) => {
      const st = getComputedStyle(e);
      if (st.display === 'none' || st.visibility === 'hidden') return false;
      if (e.closest('.table-responsive')) return false;
      return e.scrollWidth > e.clientWidth + 1 && (st.overflow === 'hidden' || st.textOverflow === 'ellipsis' || st.overflowX === 'hidden');
    }).map((e) => (e.innerText || '').trim().slice(0, 40));
    r.botoesPequenos = Array.from(document.querySelectorAll('a.btn,button,input,select,textarea')).filter((e) => {
      const b = e.getBoundingClientRect(); const st = getComputedStyle(e);
      return st.display !== 'none' && b.width > 0 && b.height < 32;
    }).map((e) => `${(e.innerText || e.name || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 30)} (${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)})`);
    r.fonteCorpo = getComputedStyle(document.body).fontSize;
    return r;
  });
}

(async () => {
  const browser = await chromium.launch();
  const T = { atual: '4A' };
  let numDoc2 = null, numDoc5 = null, numDoc4B = null;

  // ================= DESKTOP 1280x800 =================
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  ligarDialogos(page, T);

  let urlDoc2 = null;
  if (!RETOMAR) {
  // ---------- Tarefa 4A ----------
  T.atual = '4A';
  const t0 = Date.now();
  await page.goto(BASE, { timeout: 120000, waitUntil: 'load' });
  await page.waitForTimeout(800);
  reg('4A', `Acesso ao endereço do sistema (carregou em ${Math.round((Date.now() - t0) / 1000)} s)`, `URL: ${page.url()}\n${await corpo(page)}`, await cap(page, '4A', 'tela_de_entrada'));

  await digitar(page.getByLabel('Usuário'), 'servidor');
  await digitar(page.getByLabel('Senha'), SENHA.slice(0, -1)); // erra a senha: esquece o último caractere
  await page.getByRole('button', { name: 'Entrar' }).click();
  await esperar(page);
  const usuarioMantido = await page.getByLabel('Usuário').inputValue();
  const senhaMantida = await page.getByLabel('Senha').inputValue();
  reg('4A', 'Digitado usuário "servidor" e senha errada ([senha incorreta omitida]: a senha certa sem o último caractere); clique em "Entrar"',
    `URL: ${page.url()}\n${await corpo(page)}\nCampo Usuário após o erro: "${usuarioMantido}"; campo Senha após o erro: ${senhaMantida ? 'preenchido' : 'vazio'}`,
    await cap(page, '4A', 'senha_errada_mensagem'));

  if (!usuarioMantido) await digitar(page.getByLabel('Usuário'), 'servidor');
  if (senhaMantida) await page.getByLabel('Senha').fill('');
  await digitar(page.getByLabel('Senha'), SENHA);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await esperar(page);
  reg('4A', `${usuarioMantido ? 'Usuário já estava preenchido; ' : 'Usuário digitado de novo; '}digitada a senha certa ([senha omitida]); clique em "Entrar"`,
    `URL: ${page.url()}\n${await corpo(page)}`, await cap(page, '4A', 'entrada_com_senha_certa'));

  // ---------- Tarefa 1 ----------
  T.atual = '1';
  const linksMenu = await page.locator('nav a').allInnerTexts();
  reg('1', 'Conferida a tela aberta após a entrada', `Título da aba: ${await page.title()}\nItens do menu superior: ${linksMenu.map((s) => s.trim()).filter(Boolean).join(' | ')}\nTítulo da tela: ${await page.locator('h1,h2,h3,h4,h5').allInnerTexts()}`, await cap(page, '1', 'painel_protocolo_geral'));

  // ---------- Tarefa 2 ----------
  T.atual = '2';
  await page.getByRole('link', { name: 'Protocolar documento' }).click();
  await esperar(page);
  reg('2', 'Clique no botão "Protocolar documento" do painel', `URL: ${page.url()}\n${await texto(page, 'main')}`, await cap(page, '2', 'formulario_protocolar'));

  await page.getByLabel('Interessado').selectOption({ label: 'Helena Castro Viana (835.270.164-90)' });
  await page.getByLabel('Tipo').selectOption({ label: 'Requerimento' });
  await digitar(page.getByLabel('Assunto'), 'Pedido de certidão negativa de débitos - R4');
  reg('2', 'Escolhido interessado "Helena Castro Viana (835.270.164-90)", tipo "Requerimento"; digitado o assunto "Pedido de certidão negativa de débitos - R4"', 'Formulário preenchido.', await cap(page, '2', 'formulario_preenchido'));
  await page.getByRole('button', { name: 'Protocolar', exact: true }).click();
  await esperar(page);
  const tit2 = await page.locator('h1,h2,h3,h4').first().innerText();
  numDoc2 = (tit2.match(/\d{4}\/\d{5}/) || [null])[0];
  reg('2', 'Clique no botão "Protocolar"', `URL: ${page.url()}\nNúmero lido no título: ${numDoc2}\n${await texto(page, 'main')}`, await cap(page, '2', 'documento_protocolado'));
  urlDoc2 = page.url();

  // ---------- Tarefa 3 ----------
  T.atual = '3';
  await page.getByLabel('Setor de destino').selectOption({ label: 'Secretaria de Finanças (SEFIN)' });
  await digitar(page.getByLabel('Despacho'), 'Encaminho para análise e emissão da certidão.');
  reg('3', 'No documento ' + numDoc2 + ', escolhido o setor de destino "Secretaria de Finanças (SEFIN)" e digitado o despacho "Encaminho para análise e emissão da certidão."', 'Campos preenchidos.', await cap(page, '3', 'tramitacao_preenchida'));
  await page.getByRole('button', { name: 'Tramitar' }).click();
  await esperar(page);
  reg('3', 'Clique no botão "Tramitar"', `URL: ${page.url()}\n${await texto(page, 'main')}`, await cap(page, '3', 'apos_tramitar'));
  if (page.url() !== urlDoc2) { await page.goto(urlDoc2); await esperar(page); }
  reg('3', 'Conferência do documento após o envio', `URL: ${page.url()}\n${await texto(page, 'main')}`, await cap(page, '3', 'documento_em_sefin'));
  } else {
    T.atual = '3';
    numDoc2 = process.env.NUM2; urlDoc2 = BASE + process.env.CAMINHO2;
    await page.goto(BASE, { timeout: 120000, waitUntil: 'load' });
    await digitar(page.getByLabel('Usuário'), 'servidor');
    await digitar(page.getByLabel('Senha'), SENHA);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await esperar(page);
    reg('3', 'RETOMADA após interrupção do script (erro de seletor no link "Painel"): nova entrada no sistema com usuário "servidor" e senha certa ([senha omitida])', `URL: ${page.url()}`, '');
    await page.goto(urlDoc2); await esperar(page);
    reg('3', 'RETOMADA: aberto o documento ' + numDoc2 + ' para continuar', `URL: ${page.url()}`, '');
  }
  await page.getByRole('link', { name: 'Painel', exact: true }).click();
  await esperar(page);
  const noPainel = numDoc2 ? await page.getByRole('link', { name: numDoc2 }).count() : -1;
  reg('3', 'Clique em "Painel" no menu para ver se o documento saiu da lista do Protocolo Geral', `Links com o número ${numDoc2} no painel: ${noPainel}\n${await texto(page, 'main')}`, await cap(page, '3', 'painel_sem_documento'));

  // ---------- Tarefa 4 ----------
  T.atual = '4';
  await page.getByRole('link', { name: 'Consulta' }).click();
  await esperar(page);
  reg('4', 'Clique em "Consulta" no menu', `URL: ${page.url()}\n${await texto(page, 'main')}`, await cap(page, '4', 'tela_consulta'));
  await digitar(page.getByLabel('Número de protocolo'), numDoc2);
  await page.getByRole('button', { name: 'Consultar' }).click();
  await esperar(page);
  reg('4', `Digitado o número "${numDoc2}" no campo "Número de protocolo"; clique em "Consultar"`, `URL: ${page.url()}\n${await texto(page, 'main')}`, await cap(page, '4', 'busca_por_numero'));
  let lk = page.getByRole('link', { name: numDoc2 });
  if (await lk.count()) {
    await lk.first().click(); await esperar(page);
    reg('4', `Clique no número ${numDoc2} no resultado`, `URL: ${page.url()}\n${await texto(page, 'main')}`, await cap(page, '4', 'documento_aberto_pela_busca_numero'));
  } else if (/\/documentos\/\d+/.test(page.url())) {
    reg('4', 'A busca abriu diretamente o documento', `URL: ${page.url()}`, '');
  } else {
    reg('4', `Procurado link com o número ${numDoc2} no resultado`, 'Nenhum link com o número encontrado.', '');
  }
  await page.getByRole('link', { name: 'Consulta' }).click();
  await esperar(page);
  await digitar(page.getByLabel('Ou interessado (nome, CPF ou CNPJ)'), 'Helena');
  await page.getByRole('button', { name: 'Consultar' }).click();
  await esperar(page);
  const qtd4 = await page.getByRole('link', { name: numDoc2 }).count();
  reg('4', 'Nova consulta: digitado "Helena" no campo "Ou interessado (nome, CPF ou CNPJ)"; clique em "Consultar"', `URL: ${page.url()}\nLinks com ${numDoc2} no resultado: ${qtd4}\n${await texto(page, 'main')}`, await cap(page, '4', 'busca_por_interessado'));
  lk = page.getByRole('link', { name: numDoc2 });
  if (await lk.count()) {
    await lk.first().click(); await esperar(page);
    reg('4', `Clique no número ${numDoc2} no resultado da busca por interessado`, `URL: ${page.url()}\n${await texto(page, 'main')}`, await cap(page, '4', 'documento_aberto_pela_busca_nome'));
  }

  // ---------- Tarefa 5 ----------
  T.atual = '5';
  await page.getByRole('link', { name: 'Protocolar', exact: true }).click();
  await esperar(page);
  await page.getByLabel('Interessado').selectOption({ label: 'Joaquim Pereira Lobo (527.114.830-02)' });
  await page.getByLabel('Tipo').selectOption({ label: 'Requerimento' });
  await digitar(page.getByLabel('Assunto'), 'Pedido de vistoria em calçada - R4');
  await page.getByRole('button', { name: 'Protocolar', exact: true }).click();
  await esperar(page);
  numDoc5 = ((await page.locator('h1,h2,h3,h4').first().innerText()).match(/\d{4}\/\d{5}/) || [null])[0];
  reg('5', 'Menu "Protocolar"; interessado "Joaquim Pereira Lobo (527.114.830-02)", tipo "Requerimento", assunto "Pedido de vistoria em calçada - R4"; clique em "Protocolar"', `URL: ${page.url()}\nNúmero: ${numDoc5}\n${await texto(page, 'main')}`, await cap(page, '5', 'segundo_documento_protocolado'));
  const urlDoc5 = page.url();
  const nDialogosAntes = eventos.filter((e) => e.acao.startsWith('Caixa de diálogo')).length;
  await page.getByRole('button', { name: 'Arquivar documento' }).click();
  await esperar(page);
  const nDialogosDepois = eventos.filter((e) => e.acao.startsWith('Caixa de diálogo')).length;
  reg('5', `Clique em "Arquivar documento" no documento ${numDoc5}`, `Caixa de confirmação exibida: ${nDialogosDepois > nDialogosAntes ? 'sim' : 'não'}\nURL: ${page.url()}\n${await texto(page, 'main')}`, await cap(page, '5', 'apos_arquivar'));
  if (page.url() !== urlDoc5) { await page.goto(urlDoc5); await esperar(page); }
  const formTramitar = await page.getByLabel('Setor de destino').count();
  const botaoTramitar = await page.getByRole('button', { name: 'Tramitar' }).count();
  reg('5', 'Procurado na tela do documento arquivado o campo "Setor de destino" e o botão "Tramitar"', `Campo "Setor de destino" presente: ${formTramitar ? 'sim' : 'não'}; botão "Tramitar" presente: ${botaoTramitar ? 'sim' : 'não'}\n${await texto(page, 'main')}`, await cap(page, '5', 'documento_arquivado'));
  if (formTramitar && botaoTramitar) {
    await page.getByLabel('Setor de destino').selectOption({ label: 'Secretaria de Obras e Urbanismo (SEOB)' });
    await digitar(page.getByLabel('Despacho'), 'Tentativa de envio após arquivamento.');
    await page.getByRole('button', { name: 'Tramitar' }).click();
    await esperar(page);
    reg('5', 'Tentativa de envio do documento arquivado para SEOB pelo formulário', `URL: ${page.url()}\n${await texto(page, 'main')}`, await cap(page, '5', 'tentativa_envio_arquivado'));
  }

  // ---------- Tarefa 6S ----------
  T.atual = '6S';
  await page.getByRole('link', { name: 'Painel', exact: true }).click();
  await esperar(page);
  const menu6 = (await page.locator('nav').first().innerText()).replace(/\n+/g, ' | ');
  const linksCadastro = await page.getByRole('link', { name: /cadastr|interessad/i }).count();
  reg('6S', 'Procurado no menu superior e no painel um item de cadastro de interessados', `Texto do menu: ${menu6}\nLinks com "cadastr" ou "interessad" no nome: ${linksCadastro}`, await cap(page, '6S', 'menu_sem_cadastros'));
  const resp = await page.goto(BASE + '/interessados/', { timeout: 120000 });
  await page.waitForTimeout(800);
  reg('6S', 'Digitado na barra de endereço o endereço do sistema seguido de "/interessados/"', `Código HTTP: ${resp ? resp.status() : 'sem resposta'}\nURL final: ${page.url()}\nTítulo da aba: ${await page.title()}\n${await corpo(page)}`, await cap(page, '6S', 'endereco_interessados'));
  const linkVoltar = page.getByRole('link', { name: /painel|voltar|início/i });
  if (await linkVoltar.count()) {
    await linkVoltar.first().click(); await esperar(page);
    reg('6S', 'Clique no link para voltar mostrado na tela', `URL: ${page.url()}`, '');
  }

  // ---------- Tarefa 4B (sair no desktop) ----------
  T.atual = '4B';
  if (!(await page.getByRole('link', { name: 'Sair' }).count())) { await page.goto(BASE + '/painel'); await esperar(page); }
  await page.getByRole('link', { name: 'Sair' }).click();
  await esperar(page);
  reg('4B', 'Clique em "Sair" no menu (tela 1280x800)', `URL: ${page.url()}\n${await corpo(page)}`, await cap(page, '4B', 'saida_desktop'));
  await ctx.close();

  // ================= CELULAR 390x844 =================
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const m = await mctx.newPage();
  ligarDialogos(m, T);
  await m.goto(BASE, { timeout: 120000, waitUntil: 'load' });
  await m.waitForTimeout(800);
  reg('4B', 'Celular: acesso ao endereço do sistema', `URL: ${m.url()}\n${await corpo(m)}\nAnálise de layout: ${JSON.stringify(await analisarCelular(m))}`, await cap(m, '4B', 'celular_tela_de_entrada'));
  await digitar(m.getByLabel('Usuário'), 'servidor');
  await digitar(m.getByLabel('Senha'), SENHA);
  await m.getByRole('button', { name: 'Entrar' }).tap();
  await esperar(m);
  const menuVisivel = await m.getByRole('link', { name: 'Protocolar', exact: true }).isVisible();
  const toggler = m.locator('button.navbar-toggler, nav button[aria-controls], nav button[data-bs-toggle="collapse"]');
  const togglerInfo = (await toggler.count()) ? `${await toggler.first().isVisible() ? 'visível' : 'oculto'}; aria-label="${await toggler.first().getAttribute('aria-label')}"; texto="${(await toggler.first().innerText()).trim()}"` : 'não encontrado';
  reg('4B', 'Celular: digitado usuário e senha ([senha omitida]); toque em "Entrar"', `URL: ${m.url()}\nItem "Protocolar" do menu visível sem abrir menu: ${menuVisivel ? 'sim' : 'não'}\nBotão de menu: ${togglerInfo}\n${await corpo(m)}\nAnálise de layout: ${JSON.stringify(await analisarCelular(m))}`, await cap(m, '4B', 'celular_painel'));
  if (!menuVisivel && (await toggler.count())) {
    await toggler.first().tap();
    await m.waitForTimeout(800);
    reg('4B', 'Celular: toque no botão de menu (ícone de três traços no topo)', `Itens visíveis: Painel=${await m.getByRole('link', { name: 'Painel', exact: true }).isVisible()}, Protocolar=${await m.getByRole('link', { name: 'Protocolar', exact: true }).isVisible()}, Consulta=${await m.getByRole('link', { name: 'Consulta' }).isVisible()}, Sair=${await m.getByRole('link', { name: 'Sair' }).isVisible()}`, await cap(m, '4B', 'celular_menu_aberto'));
  }
  // Tabela do painel: rolagem lateral
  await m.evaluate(() => { const t = document.querySelector('.table-responsive'); if (t) t.scrollLeft = t.scrollWidth; });
  await m.waitForTimeout(300);
  reg('4B', 'Celular: tabela do painel rolada para a direita (rolagem lateral)', 'Captura após rolagem lateral da tabela.', await cap(m, '4B', 'celular_painel_tabela_rolada'));
  await m.evaluate(() => { const t = document.querySelector('.table-responsive'); if (t) t.scrollLeft = 0; });

  // Protocolar pelo menu (se aberto) ou pelo botão do painel
  if (await m.getByRole('link', { name: 'Protocolar', exact: true }).isVisible()) {
    await m.getByRole('link', { name: 'Protocolar', exact: true }).tap();
  } else {
    await m.getByRole('link', { name: 'Protocolar documento' }).tap();
  }
  await esperar(m);
  reg('4B', 'Celular: toque em "Protocolar"', `URL: ${m.url()}\n${await texto(m, 'main')}\nAnálise de layout: ${JSON.stringify(await analisarCelular(m))}`, await cap(m, '4B', 'celular_formulario'));
  await m.getByLabel('Interessado').selectOption({ label: 'Marta Regina Albuquerque (418.236.951-32)' });
  await m.getByLabel('Tipo').selectOption({ label: 'Requerimento' });
  await digitar(m.getByLabel('Assunto'), 'Pedido de isenção de taxa - R4 celular');
  reg('4B', 'Celular: interessado "Marta Regina Albuquerque (418.236.951-32)", tipo "Requerimento", assunto "Pedido de isenção de taxa - R4 celular"', 'Formulário preenchido.', await cap(m, '4B', 'celular_formulario_preenchido'));
  await m.getByRole('button', { name: 'Protocolar', exact: true }).tap();
  await esperar(m);
  numDoc4B = ((await m.locator('h1,h2,h3,h4').first().innerText()).match(/\d{4}\/\d{5}/) || [null])[0];
  reg('4B', 'Celular: toque em "Protocolar"', `URL: ${m.url()}\nNúmero: ${numDoc4B}\n${await texto(m, 'main')}\nAnálise de layout: ${JSON.stringify(await analisarCelular(m))}`, await cap(m, '4B', 'celular_documento_protocolado'));
  const urlDoc4B = m.url();
  await m.getByLabel('Setor de destino').selectOption({ label: 'Secretaria de Finanças (SEFIN)' });
  await digitar(m.getByLabel('Despacho'), 'Encaminho para análise.');
  await m.getByRole('button', { name: 'Tramitar' }).scrollIntoViewIfNeeded();
  reg('4B', 'Celular: setor de destino "Secretaria de Finanças (SEFIN)" e despacho "Encaminho para análise."', 'Campos preenchidos.', await cap(m, '4B', 'celular_tramitacao_preenchida'));
  await m.getByRole('button', { name: 'Tramitar' }).tap();
  await esperar(m);
  if (m.url() !== urlDoc4B) { await m.goto(urlDoc4B); await esperar(m); }
  reg('4B', 'Celular: toque em "Tramitar"', `URL: ${m.url()}\n${await texto(m, 'main')}\nAnálise de layout: ${JSON.stringify(await analisarCelular(m))}`, await cap(m, '4B', 'celular_apos_tramitar'));
  await m.evaluate(() => { document.querySelectorAll('.table-responsive').forEach((t) => { t.scrollLeft = t.scrollWidth; }); });
  await m.waitForTimeout(300);
  reg('4B', 'Celular: tabela do histórico rolada para a direita', 'Captura após rolagem lateral.', await cap(m, '4B', 'celular_historico_rolado'));
  // volta ao painel
  const tg = m.locator('button.navbar-toggler');
  if ((await tg.count()) && (await tg.first().isVisible())) { await tg.first().tap(); await m.waitForTimeout(600); }
  await m.getByRole('link', { name: 'Painel', exact: true }).tap();
  await esperar(m);
  const noPainelM = numDoc4B ? await m.getByRole('link', { name: numDoc4B }).count() : -1;
  reg('4B', 'Celular: abre o menu e toca em "Painel"', `Links com ${numDoc4B} no painel: ${noPainelM}`, await cap(m, '4B', 'celular_painel_final'));

  fs.writeFileSync(path.join(__dirname, 'numeros.json'), JSON.stringify({ numDoc2, numDoc5, numDoc4B }));
  await browser.close();
  console.log('FIM', numDoc2, numDoc5, numDoc4B);
})().catch((e) => { salvar(); console.error('ERRO', e); process.exit(1); });
