// Gera docs/diagramas/linha_tempo_testes.png a partir do HTML ao lado (300 dpi para 5,9 polegadas).
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 566, height: 200 }, deviceScaleFactor: 3.2 });
  await p.goto('file://' + path.join(__dirname, 'linha_tempo_testes.html'));
  await p.locator('body').screenshot({ path: path.join(__dirname, 'linha_tempo_testes.png') });
  await b.close();
})();
