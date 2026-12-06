// Rodada 3 - perfil chefe de setor. Senha lida de process.env.SENHA.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = 'https://sistema-protocolo-tramitacao.onrender.com';
const OUT = path.join(__dirname, 'saida');
const CAP = path.join(OUT, 'capturas');
const LOG = path.join(OUT, 'log.txt');
fs.mkdirSync(CAP, { recursive: true });
const hora = () => new Date().toLocaleString('pt-BR', { timeZone: 'America/Manaus' });
const log = (s) => { const l = `[${hora()}] ${s}`; console.log(l); fs.appendFileSync(LOG, l + '\n'); };
let n = 0;
const cap = async (p, desc) => { n++; const f = `${String(n).padStart(2, '0')}_${desc}.png`; await p.screenshot({ path: path.join(CAP, f), fullPage: true }); return f; };
const texto = async (p) => (await p.locator('body').innerText()).replace(/^[\s\S]*?Sair\n/, '').trim();
const dialogos = [];

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.setDefaultTimeout(60000);
  p.on('dialog', async (d) => { dialogos.push(d.message()); log(`CAIXA DO NAVEGADOR (${d.type()}): "${d.message()}" -> aceita (OK)`); await d.accept(); });
  log('=== Início da execução de execucao.js ===');

  // TAREFA 1
  await p.goto(BASE, { timeout: 120000 });
  let f = await cap(p, 'tarefa1_tela_login');
  log(`Tarefa 1 | Acessou ${BASE}. URL: ${p.url()}. Tela: "${(await p.locator('body').innerText()).replace(/\n+/g, ' | ')}" | Captura: ${f}`);
  await p.getByLabel('Usuário').fill('servidor');
  await p.getByLabel('Senha').fill(process.env.SENHA);
  await p.getByRole('button', { name: 'Entrar' }).click();
  await p.waitForLoadState('load');
  f = await cap(p, 'tarefa1_painel');
  log(`Tarefa 1 | Preencheu Usuário "servidor" e Senha [senha omitida]; clicou "Entrar". URL: ${p.url()}. Tela:\n${await texto(p)}\n| Captura: ${f}`);

  // TAREFA 2
  await p.getByRole('link', { name: 'Protocolar documento' }).click();
  await p.waitForLoadState('load');
  f = await cap(p, 'tarefa2_formulario_protocolar');
  log(`Tarefa 2 | Clicou "Protocolar documento" no painel. URL: ${p.url()}. Tela:\n${await texto(p)}\n| Captura: ${f}`);
  const assunto2 = 'Pedido de certidão negativa de débitos - R3';
  await p.getByLabel('Interessado').selectOption({ label: 'Helena Castro Viana (835.270.164-90)' });
  await p.getByLabel('Tipo').selectOption({ label: 'Requerimento' });
  await p.getByLabel('Assunto').fill(assunto2);
  f = await cap(p, 'tarefa2_formulario_preenchido');
  log(`Tarefa 2 | Selecionou Interessado "Helena Castro Viana (835.270.164-90)", Tipo "Requerimento", Assunto "${assunto2}". Captura: ${f}`);
  await p.getByRole('button', { name: 'Protocolar' }).click();
  await p.waitForLoadState('load');
  const t2 = await texto(p);
  const num1 = (t2.match(/\d{4}\/\d{5}/) || [''])[0];
  const url1 = p.url();
  f = await cap(p, 'tarefa2_documento_protocolado');
  log(`Tarefa 2 | Clicou "Protocolar". URL: ${url1}. Número gerado: ${num1}. Tela:\n${t2}\n| Captura: ${f}`);

  // TAREFA 3
  await p.getByLabel('Setor de destino').selectOption({ label: 'Secretaria de Finanças (SEFIN)' });
  const desp = 'Encaminho para análise e emissão da certidão solicitada. - R3';
  await p.getByLabel('Despacho').fill(desp);
  f = await cap(p, 'tarefa3_tramitacao_preenchida');
  log(`Tarefa 3 | No documento ${num1}, selecionou Setor de destino "Secretaria de Finanças (SEFIN)" e Despacho "${desp}". Captura: ${f}`);
  await p.getByRole('button', { name: 'Tramitar' }).click();
  await p.waitForLoadState('load');
  f = await cap(p, 'tarefa3_apos_tramitar');
  log(`Tarefa 3 | Clicou "Tramitar". URL: ${p.url()}. Tela:\n${await texto(p)}\n| Captura: ${f}`);
  await p.getByRole('link', { name: 'Painel' }).first().click();
  await p.waitForLoadState('load');
  const t3p = await texto(p);
  f = await cap(p, 'tarefa3_painel_prot');
  log(`Tarefa 3 | Clicou "Painel". O número ${num1} ${t3p.includes(num1) ? 'APARECE' : 'NÃO aparece'} na lista do Protocolo Geral. Tela:\n${t3p}\n| Captura: ${f}`);

  // TAREFA 4
  await p.getByRole('link', { name: 'Consulta' }).first().click();
  await p.waitForLoadState('load');
  await p.getByLabel('Número de protocolo').fill(num1);
  await p.getByRole('button', { name: 'Consultar' }).click();
  await p.waitForLoadState('load');
  let t4 = await texto(p);
  f = await cap(p, 'tarefa4_consulta_por_numero');
  log(`Tarefa 4 | Em "Consulta", preencheu Número de protocolo "${num1}" e clicou "Consultar". URL: ${p.url()}. Tela:\n${t4}\n| Captura: ${f}`);
  await p.goto(BASE + '/consulta'); // equivalente a clicar no menu Consulta novamente
  await p.getByLabel('Ou interessado (nome, CPF ou CNPJ)').fill('Helena Castro Viana');
  await p.getByRole('button', { name: 'Consultar' }).click();
  await p.waitForLoadState('load');
  t4 = await texto(p);
  f = await cap(p, 'tarefa4_consulta_por_nome');
  log(`Tarefa 4 | Em "Consulta", preencheu Interessado "Helena Castro Viana" e clicou "Consultar". O número ${num1} ${t4.includes(num1) ? 'APARECE' : 'NÃO aparece'} no resultado. URL: ${p.url()}. Tela:\n${t4}\n| Captura: ${f}`);
  await p.getByRole('link', { name: num1 }).first().click();
  await p.waitForLoadState('load');
  f = await cap(p, 'tarefa4_documento_aberto_historico');
  log(`Tarefa 4 | Clicou no número ${num1} no resultado. URL: ${p.url()}. Tela:\n${await texto(p)}\n| Captura: ${f}`);

  // TAREFA 5
  await p.getByRole('link', { name: 'Protocolar' }).first().click();
  await p.waitForLoadState('load');
  const assunto5 = 'Encaminhamento de documentação complementar - R3';
  await p.getByLabel('Interessado').selectOption({ label: 'Luciana Farias Teles (613.902.447-17)' });
  await p.getByLabel('Tipo').selectOption({ label: 'Ofício' });
  await p.getByLabel('Assunto').fill(assunto5);
  await p.getByRole('button', { name: 'Protocolar' }).click();
  await p.waitForLoadState('load');
  const t5 = await texto(p);
  const num2 = (t5.match(/\d{4}\/\d{5}/) || [''])[0];
  const url2 = p.url();
  f = await cap(p, 'tarefa5_documento_protocolado');
  log(`Tarefa 5 | Menu "Protocolar"; Interessado "Luciana Farias Teles (613.902.447-17)", Tipo "Ofício", Assunto "${assunto5}"; clicou "Protocolar". URL: ${url2}. Número: ${num2}. Tela:\n${t5}\n| Captura: ${f}`);
  const antes = dialogos.length;
  await p.getByRole('button', { name: 'Arquivar documento' }).click();
  await p.waitForLoadState('load');
  await p.waitForTimeout(1000);
  log(`Tarefa 5 | Clicou "Arquivar documento". Caixa de confirmação exibida: ${dialogos.length > antes ? 'SIM - "' + dialogos[dialogos.length - 1] + '"' : 'NÃO'}.`);
  const t5b = await texto(p);
  f = await cap(p, 'tarefa5_apos_arquivar');
  const temTramitar = await p.getByRole('button', { name: 'Tramitar' }).count();
  const temSelect = await p.getByLabel('Setor de destino').count();
  log(`Tarefa 5 | Após arquivar. URL: ${p.url()}. Botão "Tramitar" presente: ${temTramitar > 0 ? 'SIM' : 'NÃO'}; campo "Setor de destino" presente: ${temSelect > 0 ? 'SIM' : 'NÃO'}. Tela:\n${t5b}\n| Captura: ${f}`);

  // TAREFA 6S
  await p.getByRole('link', { name: 'Painel' }).first().click();
  await p.waitForLoadState('load');
  const menu = (await p.locator('a').allInnerTexts()).map(s => s.trim()).filter(Boolean);
  const temCad = menu.some(s => /cadastr|interessad/i.test(s));
  f = await cap(p, 'tarefa6S_menu_sem_cadastros');
  log(`Tarefa 6S | No painel, procurou no menu um item de cadastro de interessados. Links visíveis: ${JSON.stringify(menu)}. Item de cadastro/interessados: ${temCad ? 'ENCONTRADO' : 'NÃO encontrado'}. Captura: ${f}`);
  const resp = await p.goto(BASE + '/interessados/');
  await p.waitForLoadState('load');
  f = await cap(p, 'tarefa6S_endereco_interessados');
  log(`Tarefa 6S | Digitou o endereço ${BASE}/interessados/ na barra. Código HTTP: ${resp ? resp.status() : 'n/d'}. URL final: ${p.url()}. Tela:\n${(await p.locator('body').innerText()).trim()}\n| Captura: ${f}`);

  // TAREFA 3A (documento em outro setor: o ${num1}, enviado à SEFIN na tarefa 3)
  await p.goto(BASE + '/painel');
  await p.getByRole('link', { name: 'Consulta' }).first().click();
  await p.waitForLoadState('load');
  await p.getByLabel('Número de protocolo').fill(num1);
  await p.getByRole('button', { name: 'Consultar' }).click();
  await p.waitForLoadState('load');
  await p.getByRole('link', { name: num1 }).first().click();
  await p.waitForLoadState('load');
  const t3a = await texto(p);
  f = await cap(p, 'tarefa3A_documento_em_outro_setor');
  log(`Tarefa 3A | Pela Consulta, abriu o documento ${num1} (setor atual SEFIN). Botão "Tramitar" presente: ${(await p.getByRole('button', { name: 'Tramitar' }).count()) > 0 ? 'SIM' : 'NÃO'}; botão "Arquivar documento" presente: ${(await p.getByRole('button', { name: 'Arquivar documento' }).count()) > 0 ? 'SIM' : 'NÃO'}. URL: ${p.url()}. Tela:\n${t3a}\n| Captura: ${f}`);

  // TAREFA 3B
  await p.getByRole('link', { name: 'Protocolar' }).first().click();
  await p.waitForLoadState('load');
  const opcoes = await p.getByLabel('Interessado').locator('option').allInnerTexts();
  const emp = opcoes.find(o => o.includes('Construtora Rio Serena'));
  const cnpj = (emp.match(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/) || [''])[0];
  f = await cap(p, 'tarefa3B_cnpj_no_formulario');
  log(`Tarefa 3B | Abriu "Protocolar" para ver a lista de interessados; opção "${emp}". CNPJ obtido: ${cnpj}. Clicou "Cancelar" sem protocolar. Captura: ${f}`);
  await p.getByRole('link', { name: 'Cancelar' }).click();
  await p.waitForLoadState('load');
  await p.getByRole('link', { name: 'Consulta' }).first().click();
  await p.waitForLoadState('load');
  await p.getByLabel('Ou interessado (nome, CPF ou CNPJ)').fill(cnpj);
  await p.getByRole('button', { name: 'Consultar' }).click();
  await p.waitForLoadState('load');
  f = await cap(p, 'tarefa3B_consulta_por_cnpj');
  log(`Tarefa 3B | Em "Consulta", preencheu Interessado "${cnpj}" e clicou "Consultar". URL: ${p.url()}. Tela:\n${await texto(p)}\n| Captura: ${f}`);

  log(`=== Fim da execução. Documentos criados: ${num1} (${url1}) e ${num2} (${url2}). ===`);
  await b.close();
})().catch(e => { log('ERRO NA EXECUÇÃO: ' + e.message); process.exit(1); });
