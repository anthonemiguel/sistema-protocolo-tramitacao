// Rodada 4, segunda reexecução - script Playwright (Node.js)
// Uso: SENHA=... node execucao.js   (a senha é lida de process.env.SENHA)
// Retomada: SENHA=... RETOMAR=4B-4 NUM_INICIAL=7 node execucao.js
//   (pula as medições da 4B-1 já feitas, continua a numeração das capturas e acrescenta ao log existente)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ENDERECO = 'https://sistema-protocolo-tramitacao.onrender.com';
const SAIDA = path.join(__dirname, 'saida');
const CAPT = path.join(SAIDA, 'capturas');
fs.mkdirSync(CAPT, { recursive: true });

const RETOMAR = process.env.RETOMAR || '';
const log = [];
let resultados = {};
let n = 0;
if (RETOMAR) {
  n = parseInt(process.env.NUM_INICIAL || '0', 10);
  try { log.push(...fs.readFileSync(path.join(SAIDA, 'log_execucao.txt'), 'utf8').trim().split('\n')); } catch (e) {}
  try { resultados = JSON.parse(fs.readFileSync(path.join(SAIDA, 'resultados.json'), 'utf8')); } catch (e) {}
}

function hora() {
  return new Date().toLocaleString('pt-BR', { timeZone: 'America/Manaus' });
}
function registra(tarefa, acao, tela, captura) {
  const linha = `[${hora()}] Tarefa ${tarefa} | Ação: ${acao} | Tela: ${tela}${captura ? ' | Captura: ' + captura : ''}`;
  log.push(linha);
  console.log(linha);
}
async function captura(p, tarefa, desc) {
  n += 1;
  const nome = `${String(n).padStart(2, '0')}_tarefa${tarefa}_${desc}.png`;
  await p.screenshot({ path: path.join(CAPT, nome), fullPage: true });
  return nome;
}
function gravaLog() {
  fs.writeFileSync(path.join(SAIDA, 'log_execucao.txt'), log.join('\n') + '\n');
  fs.writeFileSync(path.join(SAIDA, 'resultados.json'), JSON.stringify(resultados, null, 2));
}

// Mede, no navegador, a cor do texto e a cor de fundo efetiva de cada elemento e calcula a razão de contraste (WCAG).
async function medeContraste(p, seletor) {
  return p.$$eval(seletor, els => {
    const parse = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
    const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    const lum = c => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
    const mistura = (fg, bg, a) => ({ r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 });
    return els.filter(e => e.offsetWidth || e.offsetHeight).map(e => {
      const cs = getComputedStyle(e);
      const fg = parse(cs.color);
      // opacidade acumulada do elemento e dos ancestrais
      let opac = 1, k = e;
      while (k && k.nodeType === 1) { opac *= parseFloat(getComputedStyle(k).opacity); k = k.parentElement; }
      // primeiro fundo não transparente (elemento ou ancestral)
      let bgEl = e, bg = null, bgImg = 'none';
      while (bgEl && bgEl.nodeType === 1) {
        const c = getComputedStyle(bgEl);
        const pb = parse(c.backgroundColor);
        if (c.backgroundImage && c.backgroundImage !== 'none') bgImg = c.backgroundImage;
        if (pb && pb.a > 0) { bg = pb; break; }
        bgEl = bgEl.parentElement;
      }
      if (!bg) bg = { r: 255, g: 255, b: 255, a: 1 };
      const fgEf = mistura(fg, bg, fg.a * opac);
      const L1 = lum(fgEf), L2 = lum(bg);
      const razao = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      return {
        texto: (e.innerText || '').trim().replace(/\s+/g, ' '),
        cor: cs.color, opacidade: opac, fundo: `rgb(${bg.r}, ${bg.g}, ${bg.b})`,
        fundoDe: bgEl ? bgEl.tagName.toLowerCase() + (bgEl.className ? '.' + String(bgEl.className).trim().replace(/\s+/g, '.') : '') : 'padrão',
        imagemFundo: bgImg, razao: Math.round(razao * 100) / 100,
      };
    });
  });
}

async function entra(p, tarefa, prefixo) {
  const t0 = Date.now();
  await p.goto(ENDERECO, { timeout: 120000, waitUntil: 'load' });
  const intro = (await p.locator('body').innerText()).replace(/\s+/g, ' ').trim();
  let c = await captura(p, tarefa, `${prefixo}tela_de_entrada`);
  registra(tarefa, `Abre o endereço do sistema (carregou em ${Date.now() - t0} ms)`, `Tela de entrada: "${intro}"`, c);
  await p.getByLabel('Usuário', { exact: true }).click();
  await p.getByLabel('Usuário', { exact: true }).pressSequentially('servidor', { delay: 180 });
  await p.getByLabel('Senha', { exact: true }).click();
  await p.getByLabel('Senha', { exact: true }).pressSequentially(process.env.SENHA, { delay: 180 });
  c = await captura(p, tarefa, `${prefixo}usuario_e_senha_digitados`);
  registra(tarefa, 'Digita tecla a tecla o usuário "servidor" e a senha [senha omitida]', 'Campos preenchidos (senha mascarada)', c);
  await Promise.all([p.waitForLoadState('load'), p.getByRole('button', { name: 'Entrar', exact: true }).click()]);
  await p.waitForLoadState('networkidle');
  const txt = (await p.locator('body').innerText()).replace(/\s+/g, ' ').trim();
  c = await captura(p, tarefa, `${prefixo}painel_apos_entrar`);
  registra(tarefa, 'Toca/clica no botão "Entrar"', `Endereço ${new URL(p.url()).pathname}. Início do texto da tela: "${txt.slice(0, 260)}..."`, c);
}

(async () => {
  if (!process.env.SENHA) { console.error('Defina SENHA'); process.exit(1); }
  const b = await chromium.launch();
  try {
    // ===================== Celular: 4B-1 e 4B-4 =====================
    const ctxM = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    const p = await ctxM.newPage();
    p.on('dialog', async d => { registra('4B', 'Caixa de diálogo do navegador', `Tipo ${d.type()}, texto: "${d.message()}" (aceita)`); await d.accept(); });

    await entra(p, RETOMAR ? '4B-4' : '4B-1', RETOMAR ? 'retomada_' : '');
    let c;
    if (RETOMAR) {
      registra('4B-4', 'RETOMADA: execução anterior parou por erro do script logo após o toque em "Protocolar" (a tela seguinte não foi lida). O documento daquela tentativa foi gravado (2026/00039, conferido no painel). Para observar a tela exibida logo após o registro, um novo requerimento é registrado', '-');
      await p.getByRole('button', { name: 'Menu', exact: true }).tap();
      await p.waitForTimeout(800);
      c = await captura(p, '4B-4', 'retomada_menu_aberto');
      registra('4B-4', 'Toca no botão "Menu"', 'Menu aberto com os itens Painel, Protocolar, Enviados, Consulta, Sair', c);
    }
    if (!RETOMAR) {
    // Procura o botão do menu
    const botoes = await p.$$eval('button', es => es.filter(e => e.offsetWidth || e.offsetHeight).map(e => ({ texto: (e.innerText || '').trim(), aria: e.getAttribute('aria-label') || '', expandido: e.getAttribute('aria-expanded') })));
    const btMenu = p.getByRole('button', { name: 'Menu', exact: true });
    const textoBotao = (await btMenu.innerText()).trim();
    const contrasteBotao = await medeContraste(p, 'nav button');
    resultados.botaoMenu = { textoVisivel: textoBotao, botoesVisiveis: botoes, contrasteBotao };
    c = await captura(p, '4B-1', 'botao_menu_fechado');
    registra('4B-1', 'Procura na parte de cima da tela como abrir o menu', `Botões visíveis: ${JSON.stringify(botoes)}. O botão do menu exibe o texto visível "${textoBotao}". Contraste do botão: ${JSON.stringify(contrasteBotao)}`, c);

    await btMenu.tap();
    await p.waitForTimeout(800);
    const expandido = await btMenu.getAttribute('aria-expanded');
    const itens = await medeContraste(p, 'nav .navbar-collapse a, nav .navbar-collapse button');
    resultados.menuCelular = { expandido, itens };
    c = await captura(p, '4B-1', 'menu_aberto');
    registra('4B-1', 'Toca no botão "Menu" e lê os itens', `aria-expanded=${expandido}. Itens visíveis e medição de contraste: ${itens.map(i => `"${i.texto}" cor ${i.cor} (opacidade ${i.opacidade}) sobre ${i.fundo} [fundo de ${i.fundoDe}, imagem de fundo ${i.imagemFundo}] = ${i.razao}:1`).join('; ')}`, c);
    gravaLog();
    }

    // ---------- 4B-4 ----------
    await Promise.all([p.waitForLoadState('load'), p.getByRole('link', { name: 'Protocolar', exact: true }).tap()]);
    await p.waitForLoadState('networkidle');
    let txt = (await p.locator('body').innerText()).replace(/\s+/g, ' ').trim();
    const swForm = await p.evaluate(() => document.documentElement.scrollWidth);
    c = await captura(p, '4B-4', 'formulario_protocolar');
    registra('4B-4', 'No menu aberto, toca no item "Protocolar"', `Endereço ${new URL(p.url()).pathname}. Texto: "${txt.slice(0, 700)}". scrollWidth=${swForm}`, c);

    const interessado = 'Helena Castro Viana (835.270.164-90)';
    const assunto = RETOMAR ? 'Pedido de certidão de tempo de serviço (segundo registro) - R4 reexecução 2' : 'Pedido de certidão de tempo de serviço - R4 reexecução 2';
    await p.getByLabel('Interessado', { exact: true }).selectOption({ label: interessado });
    await p.getByLabel('Tipo', { exact: true }).selectOption({ label: 'Requerimento' });
    await p.getByLabel('Assunto', { exact: true }).click();
    await p.getByLabel('Assunto', { exact: true }).pressSequentially(assunto, { delay: 120 });
    c = await captura(p, '4B-4', 'formulario_preenchido');
    registra('4B-4', `Escolhe o interessado "${interessado}", o tipo "Requerimento" e digita o assunto "${assunto}"`, 'Formulário preenchido', c);

    // espera a troca de página após o envio (correção: antes o script lia a tela durante o redirecionamento)
    await Promise.all([p.waitForURL(u => !u.pathname.endsWith('/documentos/novo'), { timeout: 60000 }), p.getByRole('button', { name: 'Protocolar', exact: true }).tap()]);
    await p.waitForLoadState('networkidle');
    const urlDepois = new URL(p.url()).pathname;
    const corpo = (await p.locator('body').innerText()).replace(/\s+/g, ' ').trim();
    const alertas = await p.$$eval('.alert, [role=alert], .toast, .mensagem, .flash', es => es.filter(e => e.offsetWidth || e.offsetHeight).map(e => (e.innerText || '').trim().replace(/\s+/g, ' ')));
    const numeros = corpo.match(/\b\d{4}\/\d{3,}\b/g) || [];
    const dims = await p.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, innerWidth: window.innerWidth, bodyScrollWidth: document.body.scrollWidth }));
    // elementos que passam da largura da tela, se houver
    const largos = await p.$$eval('body *', es => es.filter(e => e.getBoundingClientRect().right > window.innerWidth + 0.5).slice(0, 10).map(e => e.tagName.toLowerCase() + '.' + String(e.className).trim().replace(/\s+/g, '.') + ' right=' + Math.round(e.getBoundingClientRect().right)));
    resultados.aposRegistro = { urlDepois, alertas, numeros, dims, largos, corpo: corpo.slice(0, 1500) };
    c = await captura(p, '4B-4', 'tela_logo_apos_registro');
    registra('4B-4', 'Toca no botão "Protocolar"', `Endereço ${urlDepois}. Mensagens em destaque: ${JSON.stringify(alertas)}. Números no formato ano/sequencial na tela: ${JSON.stringify(numeros)}. Medidas: ${JSON.stringify(dims)}. Elementos além da largura da tela: ${JSON.stringify(largos)}. Texto da tela: "${corpo.slice(0, 900)}"`, c);
    // captura só da área visível, como o usuário vê sem rolar
    n += 1;
    const nomeVis = `${String(n).padStart(2, '0')}_tarefa4B-4_tela_apos_registro_area_visivel.png`;
    await p.screenshot({ path: path.join(CAPT, nomeVis), fullPage: false });
    registra('4B-4', 'Observa a área visível da tela sem rolar', 'Captura apenas da área visível (390x844)', nomeVis);
    gravaLog();
    await ctxM.close();

    // ===================== Desktop: 4D =====================
    const ctxD = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    const d = await ctxD.newPage();
    d.on('dialog', async dl => { registra('4D', 'Caixa de diálogo do navegador', `Tipo ${dl.type()}, texto: "${dl.message()}" (aceita)`); await dl.accept(); });
    await entra(d, '4D', 'desktop_');
    const itensD = await medeContraste(d, 'nav a, nav button');
    resultados.menuDesktop = itensD;
    c = await captura(d, '4D', 'desktop_menu_do_topo');
    registra('4D', 'Lê os itens do menu do topo', `Itens visíveis e medição de contraste: ${itensD.map(i => `"${i.texto}" cor ${i.cor} (opacidade ${i.opacidade}) sobre ${i.fundo} [fundo de ${i.fundoDe}, imagem de fundo ${i.imagemFundo}] = ${i.razao}:1`).join('; ')}`, c);
    await ctxD.close();
  } catch (e) {
    registra('-', 'ERRO na execução do script', String(e && e.message ? e.message.split('\n')[0] : e));
    process.exitCode = 1;
  } finally {
    gravaLog();
    await b.close();
  }
})();
