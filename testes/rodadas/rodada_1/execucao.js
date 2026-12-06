// Rodada 1 - teste de usuário (perfil: servidor experiente do setor de protocolo)
// Uso: SENHA=... node execucao.js   (a senha é lida de process.env.SENHA e nunca gravada)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'https://sistema-protocolo-tramitacao.onrender.com';
const SAIDA = '/home/user/testes/rodadas/rodada_1';
const CAPT = path.join(SAIDA, 'capturas');
const TRABALHO = process.env.TRABALHO || '.';
const USUARIO = 'testador';
const SENHA = process.env.SENHA;
if (!SENHA) { console.error('Defina a variável de ambiente SENHA.'); process.exit(1); }

fs.mkdirSync(CAPT, { recursive: true });
// Execução em partes: INICIO=1 (tarefas 1 a 3), INICIO=4 (tarefas 4 em diante, com DOC2 = número gerado na tarefa 2)
// e INICIO=C (verificações complementares e repetição das tarefas 2 a 4). NUM_INICIAL = número da primeira captura.
const INICIO = process.env.INICIO || '1';
const NUM_INICIAL = parseInt(process.env.NUM_INICIAL || '1', 10);
const registros = [];
const resultados = {};
let nCap = NUM_INICIAL - 1;
let ultimoDialogo = null;

function hora() {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Manaus', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date());
}
function limpa(t) { return (t || '').replace(/\s+/g, ' ').trim(); }

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const p = await context.newPage();
  p.setDefaultTimeout(60000);
  p.on('dialog', async d => {
    ultimoDialogo = { tipo: d.type(), texto: d.message() };
    await d.accept();
  });

  async function textoPrincipal() {
    if (await p.locator('main').count()) return p.innerText('main');
    return p.innerText('body');
  }
  async function alertas() {
    const t = await p.$$eval('.alert', as => as.map(a => a.innerText.replace(/\s+/g, ' ').trim()));
    return t.filter(Boolean);
  }
  async function cap(tarefa, desc) {
    nCap++;
    const nome = `${String(nCap).padStart(2, '0')}_tarefa${tarefa}_${desc}.png`;
    await p.screenshot({ path: path.join(CAPT, nome), fullPage: true });
    return nome;
  }
  async function passo(tarefa, acao, desc, extra) {
    const nome = await cap(tarefa, desc);
    const msgs = await alertas();
    const titulo = limpa(await p.locator('h1').first().innerText({ timeout: 3000 }).catch(() => ''));
    const r = { hora: hora(), tarefa, acao, url: p.url().replace(BASE, ''), titulo, mensagens: msgs, dialogo: ultimoDialogo, extra: extra || '', captura: nome };
    ultimoDialogo = null;
    registros.push(r);
    fs.writeFileSync(path.join(TRABALHO, `tela_${String(nCap).padStart(2, '0')}.txt`), await p.innerText('body').catch(() => ''));
    console.log(JSON.stringify(r));
    return r;
  }
  async function historico() {
    return p.$$eval('table', ts => {
      const t = ts.find(x => /Origem/.test(x.innerText));
      if (!t) return [];
      return [...t.querySelectorAll('tbody tr')].map(tr => [...tr.querySelectorAll('td')].map(td => td.innerText.replace(/\s+/g, ' ').trim()).join(' | '));
    });
  }
  async function dadosDocumento() {
    const numero = limpa(await p.locator('main h1').first().innerText()).replace('Documento ', '');
    const texto = limpa(await textoPrincipal());
    const setor = (texto.match(/Setor atual (.+?) (Tramitar|Arquivar|Histórico|Documento arquivado|Este documento)/) || [])[1] || '';
    const situacao = (texto.match(/Documento \d{4}\/\d+ (.+?) Tipo /) || [])[1] || '';
    return { numero, setor, situacao, historico: await historico(), temFormTramitar: await p.getByRole('button', { name: 'Tramitar' }).count(), temBotaoArquivar: await p.getByRole('button', { name: 'Arquivar documento' }).count() };
  }
  async function menu(nome) {
    const nav = (await p.locator('nav').count()) ? p.locator('nav').first() : p;
    await nav.getByRole('link', { name: nome, exact: true }).first().click();
    await p.waitForLoadState('load');
  }
  async function escolheOpcao(rotulo, contem) {
    const sel = p.getByLabel(rotulo);
    const valor = await sel.locator('option', { hasText: contem }).first().getAttribute('value');
    await sel.selectOption(valor);
  }
  async function protocolar(tarefa, interessado, tipo, assunto, desc) {
    await menu('Protocolar');
    await escolheOpcao('Interessado', interessado);
    await p.getByLabel('Tipo').selectOption({ label: tipo });
    await p.getByLabel('Assunto').fill(assunto);
    await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByLabel('Assunto').press('Enter')]);
    const d = await dadosDocumento();
    const r = await passo(tarefa, `Protocolar: interessado "${interessado}", tipo "${tipo}", assunto "${assunto}"; envio com a tecla Enter no campo Assunto.`, desc, `Número exibido: ${d.numero}. Situação: ${d.situacao}. Setor atual: ${d.setor}. Histórico: ${d.historico.join(' || ')}`);
    return { ...d, r };
  }

  try {
    // ===== Entrada (tarefa 1 na primeira parte; nova entrada na segunda parte)
    const t0 = Date.now();
    await p.goto(BASE, { timeout: 120000, waitUntil: 'load' });
    if (INICIO === '1') await passo('1', `Acessar o endereço do sistema (carregamento em ${((Date.now() - t0) / 1000).toFixed(1)} s).`, 'tela_de_entrada');
    await p.getByLabel('Usuário').fill(USUARIO);
    await p.getByLabel('Senha').fill(SENHA);
    await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByLabel('Senha').press('Enter')]);
    const painelTxt = limpa(await textoPrincipal());
    if (INICIO === '1') await passo('1', 'Preencher Usuário "testador" e Senha "[senha omitida]" e pressionar Enter.', 'painel_apos_entrada', `Título do painel: ${(painelTxt.match(/Documentos em [^)]+\)/) || [''])[0]}`);
    else await passo('4', 'Nova sessão do navegador (nova parte da execução): entrar com Usuário "testador" e Senha "[senha omitida]" e pressionar Enter.', 'nova_entrada', `Título do painel: ${(painelTxt.match(/Documentos em [^)]+\)/) || [''])[0]}`);

    if (INICIO === 'C') {
      // ===== Parte complementar: verificações após a perda do documento da tarefa 2
      await menu('Consulta');
      await p.getByLabel('Número de protocolo').fill('2026/00015');
      await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByLabel('Número de protocolo').press('Enter')]);
      let t = limpa(await textoPrincipal());
      await passo('4', 'Consulta: digitar "2026/00015" em Número de protocolo e pressionar Enter (verificação do número gerado na tarefa 2).', 'consulta_2026_00015_reutilizado', `Texto exibido: ${t.slice(0, 600)}`);
      if (/\/documentos\/\d+$/.test(p.url()) || await p.getByRole('link', { name: '2026/00015' }).count()) {
        if (!/\/documentos\/\d+$/.test(p.url())) await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByRole('link', { name: '2026/00015' }).first().click()]);
        const d = await dadosDocumento();
        await passo('4', 'Abrir o documento 2026/00015 encontrado na consulta.', 'documento_2026_00015_atual', `Situação: ${d.situacao}. Setor atual: ${d.setor}. Texto: ${limpa(await textoPrincipal()).slice(0, 500)}`);
      }
      // Tarefa 6 repetida com digitação tecla a tecla
      await menu('Interessados');
      await p.getByRole('link', { name: 'Novo interessado' }).click();
      await p.waitForLoadState('load');
      await p.getByLabel('Nome ou razão social').fill('Teste CPF Invalido R1');
      await p.getByLabel('CPF ou CNPJ').pressSequentially('111.111.111-11', { delay: 40 });
      const antes = await p.getByLabel('CPF ou CNPJ').inputValue();
      await passo('6', 'Novo interessado: digitar tecla a tecla "111.111.111-11" no campo CPF ou CNPJ (antes de enviar).', 'cpf_digitado_antes_de_enviar', `Valor exibido no campo antes do envio: ${antes}`);
      await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByLabel('CPF ou CNPJ').press('Enter')]);
      const depois = await p.getByLabel('CPF ou CNPJ').inputValue().catch(() => '');
      await passo('6', 'Pressionar Enter no campo CPF ou CNPJ.', 'cpf_digitado_apos_envio', `Valor exibido no campo após o retorno da página: ${depois}`);
      await p.getByRole('link', { name: 'Cancelar' }).click();
      await p.waitForLoadState('load');
      // Tarefas 2, 3 e 4 repetidas
      const novo = await protocolar('2', 'Helena Castro Viana', 'Requerimento', 'Pedido de certidão negativa de débitos municipais - R1 (novo registro)', 'repeticao_numero_gerado');
      resultados.doc2b = novo.numero;
      await escolheOpcao('Setor de destino', 'SEFIN');
      await p.getByLabel('Despacho').fill('Encaminho para análise da situação fiscal do requerente.');
      await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByRole('button', { name: 'Tramitar' }).click()]);
      let d = await dadosDocumento();
      await passo('3', 'Repetição: escolher SEFIN em Setor de destino, digitar o despacho e clicar em "Tramitar".', 'repeticao_apos_tramitar_sefin', `Situação: ${d.situacao}. Setor atual: ${d.setor}. Histórico: ${d.historico.join(' || ')}`);
      await menu('Painel');
      t = limpa(await textoPrincipal());
      await passo('3', 'Abrir o Painel pelo menu.', 'repeticao_painel', `Documento ${novo.numero} no painel: ${t.includes(novo.numero) ? 'sim' : 'não'}. Documentos 2026/00016, 2026/00017, 2026/00018 no painel: ${['2026/00016','2026/00017','2026/00018'].map(n => t.includes(n) ? 'sim' : 'não').join(', ')}.`);
      await menu('Consulta');
      await p.getByLabel('Número de protocolo').fill(novo.numero);
      await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByLabel('Número de protocolo').press('Enter')]);
      t = limpa(await textoPrincipal());
      await passo('4', `Repetição: Consulta por "${novo.numero}" em Número de protocolo; Enter.`, 'repeticao_consulta_por_numero', `Texto exibido: ${t.slice(0, 500)}`);
      if (!/\/documentos\/\d+$/.test(p.url()) && await p.getByRole('link', { name: novo.numero }).count()) await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByRole('link', { name: novo.numero }).first().click()]);
      if (/\/documentos\/\d+$/.test(p.url())) {
        d = await dadosDocumento();
        await passo('4', `Abrir o documento ${novo.numero} a partir da consulta por número.`, 'repeticao_documento_da_busca_numero', `Setor atual: ${d.setor}. Histórico: ${d.historico.join(' || ')}`);
      }
      await menu('Consulta');
      await p.getByLabel('Ou interessado (nome, CPF ou CNPJ)').fill('Helena Castro Viana');
      await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByLabel('Ou interessado (nome, CPF ou CNPJ)').press('Enter')]);
      t = limpa(await textoPrincipal());
      await passo('4', 'Repetição: Consulta por "Helena Castro Viana" no campo de interessado; Enter.', 'repeticao_consulta_por_interessado', `Texto exibido: ${t.slice(0, 700)}`);
      if (await p.getByRole('link', { name: novo.numero }).count()) {
        await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByRole('link', { name: novo.numero }).first().click()]);
        d = await dadosDocumento();
        await passo('4', `Clicar em ${novo.numero} no resultado da consulta por interessado.`, 'repeticao_documento_da_busca_nome', `Setor atual: ${d.setor}. Histórico: ${d.historico.join(' || ')}`);
      }
      return;
    }

    let doc2;
    if (INICIO === '1') {
      // ===== Tarefa 2: registrar requerimento
      doc2 = await protocolar('2', 'Helena Castro Viana', 'Requerimento', 'Pedido de certidão negativa de débitos municipais - R1', 'numero_gerado');
      resultados.doc2 = doc2.numero;

      // ===== Tarefa 3: tramitar para SEFIN
      await escolheOpcao('Setor de destino', 'SEFIN');
      await p.getByLabel('Despacho').fill('Encaminho para análise da situação fiscal do requerente.');
      await p.getByLabel('Despacho').press('Enter');
      await p.waitForTimeout(1500);
      const valorDesp = await p.getByLabel('Despacho').inputValue().catch(() => '(campo não encontrado)');
      const histAposEnter = await historico();
      await passo('3', 'Escolher "Secretaria de Finanças (SEFIN)" em Setor de destino, digitar o despacho e pressionar Enter no campo Despacho.', 'enter_no_despacho', `Endereço após Enter: ${p.url().replace(BASE, '')}. Linhas no histórico: ${histAposEnter.length}. Conteúdo do campo Despacho contém quebra de linha: ${/\n/.test(valorDesp) ? 'sim' : 'não'}.`);
      await p.getByLabel('Despacho').fill('Encaminho para análise da situação fiscal do requerente.');
      await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByRole('button', { name: 'Tramitar' }).click()]);
      const d3 = await dadosDocumento();
      await passo('3', 'Clicar no botão "Tramitar".', 'apos_tramitar_sefin', `Situação: ${d3.situacao}. Setor atual: ${d3.setor}. Formulário Tramitar presente: ${d3.temFormTramitar ? 'sim' : 'não'}. Histórico: ${d3.historico.join(' || ')}`);
      await menu('Painel');
      const painel3 = limpa(await textoPrincipal());
      await passo('3', 'Abrir o Painel pelo menu.', 'painel_sem_documento', `Documento ${doc2.numero} presente no painel do Protocolo Geral: ${painel3.includes(doc2.numero) ? 'sim' : 'não'}.`);
    } else {
      doc2 = { numero: process.env.DOC2 };
      resultados.doc2 = doc2.numero;
    }

    // ===== Tarefa 4: localizar
    async function consultaNumero(numero, desc, acaoExtra) {
      await menu('Consulta');
      await p.getByLabel('Número de protocolo').fill(numero);
      await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByLabel('Número de protocolo').press('Enter')]);
      const txt = limpa(await textoPrincipal());
      const status = await p.evaluate(() => document.title);
      await passo('4', `Consulta: digitar "${numero}" em Número de protocolo e pressionar Enter.${acaoExtra || ''}`, desc, `Título da aba: ${status}. Número ${numero} aparece na tela: ${txt.includes(numero) ? 'sim' : 'não'}. Texto exibido (início): ${txt.slice(0, 300)}`);
      return txt;
    }
    let txt = await consultaNumero(doc2.numero, 'consulta_por_numero');
    const erro = t => /Internal Server Error/.test(t);
    if (erro(txt)) {
      txt = await consultaNumero(doc2.numero, 'consulta_por_numero_repetida', ' Nova tentativa (consulta repetida após a página de erro).');
    }
    if (erro(txt)) {
      await consultaNumero('2026/00013', 'consulta_por_numero_outro_documento', ' Tentativa com o número de outro documento já existente, exibido no painel.');
    }
    if (!erro(txt) && txt.includes(doc2.numero)) {
      if (!/^\/documentos\/\d+$/.test(p.url().replace(BASE, ''))) {
        await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByRole('link', { name: doc2.numero }).first().click()]);
      }
      const d = await dadosDocumento();
      await passo('4', `Abrir o documento ${doc2.numero} a partir da consulta por número.`, 'documento_aberto_da_busca_numero', `Setor atual: ${d.setor}. Histórico: ${d.historico.join(' || ')}`);
    }
    await menu('Consulta');
    await p.getByLabel('Ou interessado (nome, CPF ou CNPJ)').fill('Helena Castro Viana');
    await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByLabel('Ou interessado (nome, CPF ou CNPJ)').press('Enter')]);
    txt = limpa(await textoPrincipal());
    await passo('4', 'Consulta: digitar "Helena Castro Viana" em "Ou interessado (nome, CPF ou CNPJ)" e pressionar Enter.', 'consulta_por_interessado', `Número ${doc2.numero} aparece no resultado: ${txt.includes(doc2.numero) ? 'sim' : 'não'}. Texto exibido: ${txt.slice(0, 700)}`);
    if (txt.includes(doc2.numero) && !erro(txt)) {
      await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByRole('link', { name: doc2.numero }).first().click()]);
      const d = await dadosDocumento();
      await passo('4', `Clicar no número ${doc2.numero} no resultado da consulta por interessado.`, 'documento_aberto_da_busca_nome', `Situação: ${d.situacao}. Setor atual: ${d.setor}. Histórico: ${d.historico.join(' || ')}`);
    }

    // ===== Tarefa 5: arquivar e tentar tramitar
    const doc5 = await protocolar('5', 'Joaquim Pereira Lobo', 'Ofício', 'Solicitação de cópia de processo administrativo - R1', 'documento_para_arquivar');
    resultados.doc5 = doc5.numero;
    await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByRole('button', { name: 'Arquivar documento' }).click()]);
    const d5 = await dadosDocumento();
    await passo('5', 'Clicar em "Arquivar documento" e aceitar a caixa de confirmação do navegador.', 'documento_arquivado', `Situação: ${d5.situacao}. Setor atual: ${d5.setor}. Formulário/botão Tramitar presente: ${d5.temFormTramitar ? 'sim' : 'não'}. Botão Arquivar presente: ${d5.temBotaoArquivar ? 'sim' : 'não'}. Histórico: ${d5.historico.join(' || ')}. Texto da área principal: ${limpa(await textoPrincipal()).slice(0, 700)}`);
    if (d5.temFormTramitar) {
      await escolheOpcao('Setor de destino', 'SEMAD');
      await p.getByLabel('Despacho').fill('Tentativa de envio após arquivamento.');
      await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByRole('button', { name: 'Tramitar' }).click()]);
      const d = await dadosDocumento();
      await passo('5', 'Tentar tramitar o documento arquivado para SEMAD pelo formulário exibido.', 'tentativa_tramitar_arquivado', `Situação: ${d.situacao}. Setor atual: ${d.setor}. Histórico: ${d.historico.join(' || ')}`);
    }

    // ===== Tarefa 6: CPF inválido
    await menu('Interessados');
    await p.getByRole('link', { name: 'Novo interessado' }).click();
    await p.waitForLoadState('load');
    await p.getByLabel('Nome ou razão social').fill('Teste CPF Invalido R1');
    await p.getByLabel('CPF ou CNPJ').fill('111.111.111-11');
    await p.getByLabel('Telefone').fill('(92) 99999-0000');
    const nav6 = p.waitForNavigation({ waitUntil: 'load', timeout: 20000 }).then(() => true).catch(() => false);
    await p.getByLabel('Telefone').press('Enter');
    const navegou6 = await nav6;
    const validacaoNav = await p.getByLabel('CPF ou CNPJ').evaluate(e => e.validationMessage).catch(() => '');
    if (!navegou6) console.log('Sem navegação após Enter; validação do navegador:', validacaoNav);
    const invalidos = await p.$$eval('.invalid-feedback, .is-invalid', els => els.map(e => e.className + ': ' + e.innerText.replace(/\s+/g, ' ').trim()));
    await passo('6', 'Novo interessado: Nome "Teste CPF Invalido R1", CPF ou CNPJ "111.111.111-11", Telefone "(92) 99999-0000"; Enter no campo Telefone.', 'cpf_111_recusado', `Página recarregada pelo envio: ${navegou6 ? 'sim' : 'não'}. Mensagem de validação do navegador no campo CPF: ${validacaoNav || 'nenhuma'}. Campos marcados como inválidos: ${invalidos.join(' ; ') || 'nenhum'}. Valor mantido no campo CPF: ${await p.getByLabel('CPF ou CNPJ').inputValue().catch(() => '(campo ausente)')}`);
    await menu('Interessados');
    const lista6 = limpa(await textoPrincipal());
    await passo('6', 'Abrir a lista de Interessados pelo menu.', 'lista_interessados_apos_cpf', `"Teste CPF Invalido R1" presente na lista: ${lista6.includes('Teste CPF Invalido R1') ? 'sim' : 'não'}.`);

    // ===== Tarefa 1A: três documentos seguidos
    const seq = [];
    const lote = [
      ['Marta Regina Albuquerque', 'Requerimento', 'Pedido de alvará de funcionamento - R1 lote 1'],
      ['Construtora Rio Serena Ltda.', 'Ofício', 'Solicitação de vistoria de obra - R1 lote 2'],
      ['Ricardo Moura Sampaio', 'Requerimento', 'Pedido de parcelamento de débito - R1 lote 3'],
    ];
    for (let i = 0; i < lote.length; i++) {
      const d = await protocolar('1A', lote[i][0], lote[i][1], lote[i][2], `documento_${i + 1}_de_3`);
      seq.push(d.numero);
    }
    resultados.lote = seq;
    await menu('Painel');
    const painel1A = limpa(await textoPrincipal());
    await passo('1A', 'Abrir o Painel pelo menu após os três registros.', 'painel_apos_tres_registros', `Números gerados: ${seq.join(', ')}. Presentes no painel: ${seq.map(n => n + '=' + (painel1A.includes(n) ? 'sim' : 'não')).join(', ')}.`);

    // ===== Tarefa 1B: setor temporário
    await menu('Setores');
    await p.getByRole('link', { name: 'Novo setor' }).click();
    await p.waitForLoadState('load');
    await p.getByLabel('Nome').fill('Setor Temporário de Teste R1');
    await p.getByLabel('Sigla').fill('TMPR1');
    await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByLabel('Sigla').press('Enter')]);
    await passo('1B', 'Novo setor: Nome "Setor Temporário de Teste R1", Sigla "TMPR1"; Enter no campo Sigla.', 'setor_cadastrado', `TMPR1 na lista: ${limpa(await textoPrincipal()).includes('TMPR1') ? 'sim' : 'não'}.`);
    const linha = p.locator('tr', { hasText: 'TMPR1' });
    await linha.getByRole('link', { name: 'Editar' }).click();
    await p.waitForLoadState('load');
    await p.getByLabel('Nome').fill('Setor Temporário de Teste R1 (alterado)');
    await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.getByLabel('Nome').press('Enter')]);
    await passo('1B', 'Editar o setor TMPR1: Nome alterado para "Setor Temporário de Teste R1 (alterado)"; Enter no campo Nome.', 'setor_alterado', `Nome alterado na lista: ${limpa(await textoPrincipal()).includes('Setor Temporário de Teste R1 (alterado)') ? 'sim' : 'não'}.`);
    await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.locator('tr', { hasText: 'TMPR1' }).getByRole('button', { name: 'Excluir' }).click()]);
    await passo('1B', 'Clicar em "Excluir" na linha do setor TMPR1 e aceitar a caixa de confirmação do navegador.', 'setor_excluido', `TMPR1 na lista: ${limpa(await textoPrincipal()).includes('TMPR1') ? 'sim' : 'não'}.`);
  } catch (e) {
    console.error('ERRO', e);
    try { await passo('erro', `Erro de execução do script: ${e.message.split('\n')[0]}`, 'erro'); } catch (_) {}
  } finally {
    fs.writeFileSync(path.join(TRABALHO, 'registros.json'), JSON.stringify({ registros, resultados }, null, 2));
    await browser.close();
  }
})();
