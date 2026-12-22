/**
 * Gera as versões PDF dos documentos de entrega do Marco 2 a partir do Markdown
 * e das evidências reais (ct01_resultados.json), usando Chrome/Chromium em modo
 * headless. Requisito: google-chrome ou chromium instalado.
 *
 * Execução: node entrega-m2/gerar_pdfs.js
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const DIRETORIO = __dirname;

function escapar(texto) {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatarInline(texto) {
  const codigos = [];
  let saida = escapar(texto).replace(/`([^`]+)`/g, (_, codigo) => {
    codigos.push(`<code>${codigo}</code>`);
    return `\u0000${codigos.length - 1}\u0000`;
  });
  saida = saida
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>');
  return saida.replace(/\u0000(\d+)\u0000/g, (_, i) => codigos[Number(i)]);
}

function markdownParaHtml(markdown, titulo) {
  const linhas = markdown.trimEnd().split('\n');
  const corpo = [];
  let lista = null;
  let tabela = [];

  function fecharLista() {
    if (lista) {
      corpo.push(`</${lista}>`);
      lista = null;
    }
  }

  function fecharTabela() {
    if (!tabela.length) return;
    const linhasTabela = tabela.filter((l) => !/^\|[\s:|-]+\|$/.test(l.trim()));
    const parse = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
    const cabecalho = parse(linhasTabela.shift());
    const corpoTabela = linhasTabela.map(parse);
    corpo.push(
      '<table><thead><tr>' +
      cabecalho.map((c) => `<th>${formatarInline(c)}</th>`).join('') +
      '</tr></thead><tbody>' +
      corpoTabela.map((r) => '<tr>' + r.map((c) => `<td>${formatarInline(c)}</td>`).join('') + '</tr>').join('') +
      '</tbody></table>'
    );
    tabela = [];
  }

  for (const linha of linhas) {
    if (linha.trim().startsWith('|')) {
      fecharLista();
      tabela.push(linha);
      continue;
    }
    fecharTabela();
    if (!linha.trim()) {
      fecharLista();
      continue;
    }
    const titulo1 = linha.match(/^# (.+)$/);
    const titulo2 = linha.match(/^## (.+)$/);
    const item = linha.match(/^[-*] (.+)$/);
    const numerado = linha.match(/^\d+\. (.+)$/);
    if (titulo1) {
      fecharLista();
      corpo.push(`<h1>${formatarInline(titulo1[1])}</h1>`);
    } else if (titulo2) {
      fecharLista();
      corpo.push(`<h2>${formatarInline(titulo2[1])}</h2>`);
    } else if (item || numerado) {
      const tipo = item ? 'ul' : 'ol';
      if (lista !== tipo) {
        fecharLista();
        corpo.push(`<${tipo}>`);
        lista = tipo;
      }
      corpo.push(`<li>${formatarInline((item || numerado)[1])}</li>`);
    } else {
      fecharLista();
      corpo.push(`<p>${formatarInline(linha.trim())}</p>`);
    }
  }
  fecharLista();
  fecharTabela();

  const css = `
    @page { size: A4; margin: 14mm 13mm; }
    * { box-sizing: border-box; }
    body { font-family: "DejaVu Sans", "Noto Sans", Arial, sans-serif;
           font-size: 9pt; line-height: 1.38; color: #1e293b; margin: 0; }
    h1 { font-size: 15pt; color: #0B4F9F; margin: 0 0 10px; line-height: 1.25; }
    h2 { font-size: 11pt; color: #0B4F9F; margin: 13px 0 6px;
         border-bottom: 1px solid #CBD5E1; padding-bottom: 3px;
         break-after: avoid; }
    p { margin: 5px 0; }
    ul, ol { margin: 5px 0 5px 18px; padding: 0; }
    li { margin: 3px 0; }
    code { font-family: "DejaVu Sans Mono", "JetBrains Mono", monospace;
           font-size: 8.2pt; background: #F1F5F9; padding: 0 3px; border-radius: 2px; }
    table { width: 100%; border-collapse: collapse; margin: 7px 0 10px; font-size: 7.8pt; }
    th { background: #0B4F9F; color: #fff; text-align: left; padding: 4px 5px;
         border: 1px solid #0B4F9F; }
    td { border: 1px solid #CBD5E1; padding: 3px 5px; vertical-align: top; }
    tbody tr:nth-child(even) { background: #F8FAFC; }
    tr { break-inside: avoid; }
    strong { color: #0F172A; }
  `;
  return `<!DOCTYPE html><html lang="pt"><head><meta charset="utf-8"><title>${escapar(titulo)}</title><style>${css}</style></head><body>${corpo.join('\n')}</body></html>`;
}

function imprimirPdf(html, destinoPdf) {
  const chrome = ['google-chrome', 'chromium', 'chromium-browser']
    .map((c) => spawnSync('sh', ['-c', `command -v ${c}`], { encoding: 'utf8' }).stdout.trim())
    .find(Boolean);
  if (!chrome) throw new Error('Chrome/Chromium não encontrado para gerar PDF.');

  const temporario = path.join(os.tmpdir(), `lpm2_${path.basename(destinoPdf, '.pdf')}_${process.pid}.html`);
  fs.writeFileSync(temporario, html, 'utf8');
  const resultado = spawnSync(chrome, [
    '--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--no-pdf-header-footer', `--print-to-pdf=${destinoPdf}`, `file://${temporario}`,
  ], { encoding: 'utf8' });
  fs.unlinkSync(temporario);
  if (resultado.status !== 0 || !fs.existsSync(destinoPdf)) {
    throw new Error(`Falha ao gerar PDF: ${resultado.stderr || resultado.stdout}`);
  }
  console.log(`[PDF] ${destinoPdf}`);
}

function principal() {
  const evidencia = JSON.parse(fs.readFileSync(path.join(DIRETORIO, 'ct01_resultados.json'), 'utf8'));
  if (!evidencia.metaAtingida) throw new Error('CT-01 não atingiu a meta de 85%; não gerar PDF.');

  const blueprint = fs.readFileSync(path.join(DIRETORIO, 'BLUEPRINT_M2.md'), 'utf8');
  const relatorio = fs.readFileSync(path.join(DIRETORIO, 'RELATORIO_CT01.md'), 'utf8');

  imprimirPdf(
    markdownParaHtml(blueprint, 'Blueprint Revisto — M2'),
    path.join(DIRETORIO, 'BLUEPRINT_M2.pdf')
  );
  imprimirPdf(
    markdownParaHtml(relatorio, 'Relatório CT-01 — Evidências de Execução Real'),
    path.join(DIRETORIO, 'RELATORIO_CT01.pdf')
  );
}

principal();
