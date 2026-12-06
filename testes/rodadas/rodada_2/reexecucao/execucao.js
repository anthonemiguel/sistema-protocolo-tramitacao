// Reexecução da Rodada 2 (perfil: atendente recém-contratado).
// Uso: SENHA=[senha omitida] node execucao.js   (a senha é lida de process.env.SENHA)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'https://sistema-protocolo-tramitacao.onrender.com';
const CAP = path.join(__dirname, 'capturas');
const SAIDA_PASSOS = path.join(__dirname, '..', 'passos.json'); // registro bruto, fora de saida/
fs.mkdirSync(CAP, { recursive: true });

const passos = [];
const hora = () => new Date().toLocaleString('pt-BR', { timeZone: 'America/Manaus' });
function reg(tarefa, acao, tela, captura) {
  const p = { hora: hora(), tarefa, acao, tela, captura: captura || '' };
  passos.push(p);
  console.log(JSON.stringify(p));
  fs.writeFileSync(SAIDA_PASSOS, JSON.stringify(passos, null, 2));
}
let n = 0;
async function cap(page, tarefa, desc) {
  n += 1;
  const nome = `${String(n).padStart(2, '0')}_tarefa${tarefa}_${desc}.png`;
  await page.screenshot({ path: path.join(CAP, nome), fullPage: true });
  return nome;
}
const main = (p) => p.locator('main').count().then(c => c ? p.innerText('main') : p.innerText('body'));

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  const dialogos = [];
  context.on('page', pg => pg.on('dialog', async d => { dialogos.push(d.message()); reg('-', 'Caixa de diálogo do navegador aceita', `Texto: "${d.message()}"`); await d.accept(); }));
  page.on('dialog', async d => { dialogos.push(d.message()); reg('-', 'Caixa de diálogo do navegador aceita', `Texto: "${d.message()}"`); await d.accept(); });

  // ---------- Tarefa 1 ----------
  await page.goto(BASE, { timeout: 120000 });
  reg('1', 'Abrir o endereço do sistema', `Tela de entrada (${page.url().replace(BASE, '')}): ` + (await page.innerText('body')).replace(/\s+/g, ' ').trim(), await cap(page, '1', 'tela_entrada'));
  await page.getByLabel('Usuário', { exact: true }).fill('testador');
  await page.getByLabel('Senha', { exact: true }).fill(process.env.SENHA);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForLoadState('networkidle');
  reg('1', 'Preencher Usuário "testador" e Senha [senha omitida]; clicar em "Entrar"', `Painel (${page.url().replace(BASE, '')}): ` + (await main(page)), await cap(page, '1', 'painel_em_tramitacao'));
  await page.getByRole('link', { name: 'Arquivados no setor', exact: true }).click();
  await page.waitForLoadState('networkidle');
  reg('1', 'Clicar na aba "Arquivados no setor" do painel', `(${page.url().replace(BASE, '')}): ` + (await main(page)), await cap(page, '1', 'painel_arquivados'));
  await page.getByRole('link', { name: 'Em tramitação', exact: true }).click();
  await page.waitForLoadState('networkidle');
  reg('1', 'Clicar na aba "Em tramitação" para voltar', `(${page.url().replace(BASE, '')}): primeiras linhas: ` + (await main(page)).slice(0, 400));

  // ---------- Tarefa 6 e 2B ----------
  async function tentarCadastro(tarefa, nome, cpf, telefone, desc) {
    await page.getByRole('link', { name: 'Interessados', exact: true }).click();
    await page.waitForLoadState('networkidle');
    await page.getByRole('link', { name: 'Novo interessado', exact: true }).click();
    await page.waitForLoadState('networkidle');
    reg(tarefa, 'Menu "Interessados" > "Novo interessado"', `(${page.url().replace(BASE, '')}): ` + (await main(page)));
    await page.getByLabel('Nome ou razão social', { exact: true }).fill(nome);
    const campo = page.getByLabel('CPF ou CNPJ', { exact: true });
    await campo.click();
    await campo.pressSequentially(cpf, { delay: 60 });
    await page.getByLabel('Telefone', { exact: true }).fill(telefone);
    const antes = await campo.inputValue();
    reg(tarefa, `Preencher Nome "${nome}", digitar no campo CPF ou CNPJ "${cpf}" tecla a tecla, Telefone "${telefone}"`, `Valor no campo CPF ou CNPJ antes de salvar: "${antes}"`, await cap(page, tarefa, desc + '_preenchido'));
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    await page.waitForLoadState('networkidle');
    let depois = '';
    try { depois = await page.getByLabel('CPF ou CNPJ', { exact: true }).inputValue({ timeout: 5000 }); } catch (e) { depois = '(campo não presente na tela)'; }
    const alertas = await page.evaluate(() => [...document.querySelectorAll('.alert, .invalid-feedback, .error, .erro, [role=alert], .form-text, .flash')].map(e => e.innerText.trim()).filter(Boolean));
    reg(tarefa, 'Clicar em "Salvar"', `(${page.url().replace(BASE, '')}) Mensagens: ${JSON.stringify(alertas)} | Valor no campo CPF ou CNPJ após o retorno: "${depois}" | Texto da tela: ` + (await main(page)), await cap(page, tarefa, desc + '_apos_salvar'));
  }
  await tentarCadastro('6', 'Atendimento Balcão - R2 reexecução', '111.111.111-11', '(92) 90000-1111', 'cpf_repetido');
  await tentarCadastro('2B', 'Interessado Duplicado - R2 reexecução', '285.163.947-19', '(92) 90000-2222', 'cpf_ja_cadastrado');

  // ---------- Tarefa 2 ----------
  await page.getByRole('link', { name: 'Protocolar', exact: true }).click();
  await page.waitForLoadState('networkidle');
  reg('2', 'Menu "Protocolar"', `(${page.url().replace(BASE, '')}): ` + (await main(page)).replace(/\n(?=[A-ZÁ].*\(\d)/g, ' ; '));
  await page.getByLabel('Interessado', { exact: true }).selectOption({ label: 'Interessado Teste - R2 (285.163.947-19)' });
  await page.getByLabel('Tipo', { exact: true }).selectOption({ label: 'Requerimento' });
  const assunto = 'Pedido de certidão negativa de débitos - R2 reexecução';
  await page.getByLabel('Assunto', { exact: true }).fill(assunto);
  reg('2', `Selecionar Interessado "Interessado Teste - R2 (285.163.947-19)", Tipo "Requerimento", Assunto "${assunto}"`, 'Formulário preenchido', await cap(page, '2', 'formulario_protocolar'));
  await page.getByRole('button', { name: 'Protocolar', exact: true }).click();
  await page.waitForLoadState('networkidle');
  const urlDoc = page.url();
  reg('2', 'Clicar em "Protocolar"', `(${urlDoc.replace(BASE, '')}): ` + (await main(page)), await cap(page, '2', 'documento_protocolado'));

  // ---------- Tarefa 3 ----------
  await page.getByLabel('Setor de destino', { exact: true }).selectOption({ label: 'Secretaria de Finanças (SEFIN)' });
  const despacho = 'Para análise e emissão da certidão negativa de débitos solicitada pelo interessado.';
  await page.getByLabel('Despacho', { exact: true }).fill(despacho);
  reg('3', `Em "Tramitar para outro setor": Setor de destino "Secretaria de Finanças (SEFIN)", Despacho "${despacho}"`, 'Formulário de tramitação preenchido', await cap(page, '3', 'tramitar_preenchido'));
  await page.getByRole('button', { name: 'Tramitar', exact: true }).click();
  await page.waitForLoadState('networkidle');
  reg('3', 'Clicar em "Tramitar"', `(${page.url().replace(BASE, '')}): ` + (await main(page)), await cap(page, '3', 'apos_tramitar'));
  if (page.url() !== urlDoc) {
    // Volta ao documento pelos menus: Enviados
    await page.getByRole('link', { name: 'Enviados', exact: true }).click();
    await page.waitForLoadState('networkidle');
    reg('3', 'Menu "Enviados" para localizar o documento', `(${page.url().replace(BASE, '')}): ` + (await main(page)).slice(0, 1500), await cap(page, '3', 'enviados'));
    await page.getByRole('row').filter({ hasText: assunto }).getByRole('link').first().click();
    await page.waitForLoadState('networkidle');
    reg('3', 'Clicar no número do documento na lista', `(${page.url().replace(BASE, '')}): ` + (await main(page)), await cap(page, '3', 'documento_apos_tramitar'));
  }

  // ---------- Tarefa 7 ----------
  const lk = page.getByRole('link', { name: 'Imprimir comprovante', exact: true });
  const qt = await lk.count();
  reg('7', 'Procurar na tela do documento uma opção de comprovante', `Links "Imprimir comprovante" encontrados: ${qt}; target="${qt ? await lk.first().getAttribute('target') : ''}"`);
  if (qt) {
    const [nova] = await Promise.all([
      context.waitForEvent('page', { timeout: 8000 }).catch(() => null),
      lk.first().click(),
    ]);
    const cp = nova || page;
    await cp.waitForLoadState('networkidle');
    reg('7', 'Clicar em "Imprimir comprovante"', `${nova ? 'Abriu em nova aba' : 'Abriu na mesma aba'} (${cp.url().replace(BASE, '')}): ` + (await cp.innerText('body')), await cap(cp, '7', 'comprovante'));
    const botoes = await cp.evaluate(() => [...document.querySelectorAll('button, a, input[type=button]')].map(e => (e.innerText || e.value || '').trim()).filter(Boolean));
    reg('7', 'Listar botões e links da tela do comprovante', JSON.stringify(botoes));
    const imp = cp.getByRole('button', { name: /imprimir/i });
    if (await imp.count()) {
      await cp.evaluate(() => { window.__printChamado = false; const o = window.print; window.print = () => { window.__printChamado = true; }; });
      await imp.first().click();
      const chamado = await cp.evaluate(() => window.__printChamado);
      reg('7', `Clicar no botão "${(await imp.first().innerText()).trim()}"`, `Função de impressão do navegador acionada: ${chamado ? 'sim' : 'não'} (a janela de impressão foi interceptada, pois o Chromium sem interface não a exibe)`);
    } else {
      reg('7', 'Procurar botão de imprimir no comprovante', 'Nenhum botão com o rótulo "Imprimir" encontrado');
    }
  }
  reg('-', 'Fim da execução', `Caixas de diálogo registradas: ${JSON.stringify(dialogos)}`);
  await browser.close();
})().catch(e => { reg('-', 'ERRO de execução', String(e && e.stack || e)); process.exit(1); });
