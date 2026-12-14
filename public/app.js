let direcaoAtual = 'kriolu-pt';
let ultimaGrafiaAlupec = '';
let ultimaTraducaoLimpa = '';
let tokensAtuais = [];
let debounceTimer = null;
let controladorBusca = null;

const inputTexto = document.getElementById('input-texto');
const outputTraducao = document.getElementById('output-traducao');
const labelOrigem = document.getElementById('label-origem');
const labelDestino = document.getElementById('label-destino');
const badgeModoOrigem = document.getElementById('badge-modo-origem');
const badgeModoDestino = document.getElementById('badge-modo-destino');

const btnTrocar = document.getElementById('btn-trocar');
const btnLimpar = document.getElementById('btn-limpar');
const btnCopiar = document.getElementById('btn-copiar');
const btnCopiarAlupec = document.getElementById('btn-copiar-alupec');
const contadorCaracteres = document.getElementById('contador-caracteres');

const bannerAlupec = document.getElementById('banner-alupec');
const sugestaoAlupecTexto = document.getElementById('sugestao-alupec-texto');
const btnAplicarAlupec = document.getElementById('btn-aplicar-alupec');
const btnVerRegrasAplicadas = document.getElementById('btn-ver-regras-aplicadas');

const painelDesconhecidas = document.getElementById('painel-desconhecidas');
const painelDetalhesRegras = document.getElementById('painel-detalhes-regras');
const listaRegrasAplicadas = document.getElementById('lista-regras-aplicadas');
const btnFecharDetalhes = document.getElementById('btn-fechar-detalhes');

const painelAnaliseTokens = document.getElementById('painel-analise-tokens');
const listaTokensAnalise = document.getElementById('lista-tokens-analise');
const cartaoDetalheToken = document.getElementById('cartao-detalhe-token');

const modalSugestao = document.getElementById('modal-sugestao');
const formSugestao = document.getElementById('form-sugestao');
const modalRegras = document.getElementById('modal-regras');
const toast = document.getElementById('toast');

function mostrarToast(mensagem) {
  toast.textContent = mensagem;
  toast.classList.remove('oculto');
  setTimeout(() => toast.classList.add('oculto'), 3000);
}

function escaparHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function atualizarCabecalhoIdiomas() {
  if (direcaoAtual === 'kriolu-pt') {
    labelOrigem.textContent = 'Kriolu (Santiago)';
    badgeModoOrigem.textContent = 'Escrita Livre / ALUPEC';
    labelDestino.textContent = 'Português';
    badgeModoDestino.textContent = 'Tradução Verificada';
    inputTexto.placeholder = 'Skrebi ou kola testu li... (ex.: n sta ku tcheu fomi)';
    if (!inputTexto.value.trim()) {
      outputTraducao.textContent = 'Traduson ta parse li...';
      outputTraducao.classList.add('placeholder-state');
    }
  } else {
    labelOrigem.textContent = 'Português';
    badgeModoOrigem.textContent = 'Texto de Partida';
    labelDestino.textContent = 'Kriolu (Santiago)';
    badgeModoDestino.textContent = 'Grafia Oficial ALUPEC';
    inputTexto.placeholder = 'Escreve ou cola texto aqui... (ex.: A minha casa)';
    if (!inputTexto.value.trim()) {
      outputTraducao.textContent = 'A tradução em ALUPEC aparece aqui...';
      outputTraducao.classList.add('placeholder-state');
    }
  }
}

function resetarEstadoSaida() {
  btnLimpar.classList.add('oculto');
  btnCopiar.classList.add('oculto');
  btnCopiarAlupec.classList.add('oculto');
  bannerAlupec.classList.add('oculto');
  painelDesconhecidas.classList.add('oculto');
  painelDetalhesRegras.classList.add('oculto');
  painelAnaliseTokens.classList.add('oculto');
  cartaoDetalheToken.classList.add('oculto');
  ultimaGrafiaAlupec = '';
  ultimaTraducaoLimpa = '';
  tokensAtuais = [];
  atualizarCabecalhoIdiomas();
}

function formatarSaidaComDestaques(textoTraduzido) {
  const seguro = escaparHtml(textoTraduzido);
  return seguro.replace(/\[([^\]]+\?)\]/g, '<span class="token-unknown">$1</span>');
}

function renderizarAnaliseTokens(tokens) {
  const validos = (tokens || []).filter((t) => t.encontrado && t.detalhes);
  if (validos.length === 0) {
    painelAnaliseTokens.classList.add('oculto');
    return;
  }

  tokensAtuais = validos;
  painelAnaliseTokens.classList.remove('oculto');
  cartaoDetalheToken.classList.add('oculto');

  listaTokensAnalise.innerHTML = validos
    .map((t, idx) => {
      const d = t.detalhes;
      return `
        <button type="button" class="token-pill" data-idx="${idx}">
          <span class="token-pill-word">${escaparHtml(d.kriolu_alupec)}</span>
          <span class="token-pill-pos">${escaparHtml(d.classe_gramatical)}</span>
        </button>
      `;
    })
    .join('');
}

listaTokensAnalise.addEventListener('click', (e) => {
  const pill = e.target.closest('.token-pill');
  if (!pill) return;

  document.querySelectorAll('.token-pill').forEach((el) => el.classList.remove('selected'));
  pill.classList.add('selected');

  const item = tokensAtuais[Number(pill.dataset.idx)];
  if (!item || !item.detalhes) return;

  const d = item.detalhes;
  cartaoDetalheToken.classList.remove('oculto');
  cartaoDetalheToken.innerHTML = `
    <strong>${escaparHtml(d.kriolu_alupec)}</strong> → <strong>${escaparHtml(d.portugues)}</strong>
    <em>(${escaparHtml(d.classe_gramatical)})</em><br>
    <span><strong>Exemplo em ALUPEC:</strong> "${escaparHtml(d.exemplo_uso || '—')}"</span><br>
    <span class="rule-card-source"><strong>Referência Lexicográfica:</strong> ${escaparHtml(d.fonte_completa)}</span>
  `;
});

async function executarTraducao() {
  // Cancelar pedido anterior para evitar respostas desatualizadas sobrescreverem a mais recente.
  if (controladorBusca) controladorBusca.abort();
  controladorBusca = new AbortController();

  const texto = inputTexto.value.trim();
  contadorCaracteres.textContent = `${inputTexto.value.length} / 500`;

  if (!texto) {
    resetarEstadoSaida();
    return;
  }

  btnLimpar.classList.remove('oculto');

  try {
    const res = await fetch(
      `/api/traduzir?q=${encodeURIComponent(texto)}&direcao=${encodeURIComponent(direcaoAtual)}`,
      { signal: controladorBusca.signal }
    );
    const dados = await res.json();

    if (!res.ok) {
      outputTraducao.textContent = dados.erro || 'Erro ao traduzir.';
      outputTraducao.classList.add('placeholder-state');
      return;
    }

    ultimaTraducaoLimpa = dados.traducaoFinal || '';
    ultimaGrafiaAlupec = dados.grafiaAlupec || '';

    outputTraducao.innerHTML = formatarSaidaComDestaques(ultimaTraducaoLimpa);
    outputTraducao.classList.remove('placeholder-state');
    btnCopiar.classList.remove('oculto');

    if (direcaoAtual === 'kriolu-pt' && ultimaGrafiaAlupec) {
      btnCopiarAlupec.classList.remove('oculto');
    } else {
      btnCopiarAlupec.classList.add('oculto');
    }

    // Banner ALUPEC quando há normalização ortográfica
    if (direcaoAtual === 'kriolu-pt' && dados.houveCorrecaoAlupec && dados.grafiaAlupec) {
      sugestaoAlupecTexto.textContent = dados.grafiaAlupec;
      bannerAlupec.classList.remove('oculto');

      listaRegrasAplicadas.innerHTML = (dados.regrasAplicadas || [])
        .map(
          (r) => `
            <div class="rule-card">
              <div class="rule-card-title">${escaparHtml(r.regra)}</div>
              <div class="rule-card-diff">${escaparHtml(r.antes)} → ${escaparHtml(r.depois)}</div>
              <div class="rule-card-source">Base: ${escaparHtml(r.fundamento || 'DL 67/98')}</div>
            </div>
          `
        )
        .join('');
    } else {
      bannerAlupec.classList.add('oculto');
      painelDetalhesRegras.classList.add('oculto');
    }

    // Análise morfossintática dos tokens encontrados
    renderizarAnaliseTokens(dados.tokens);

    // Painel para palavras não encontradas + sugestões Levenshtein
    const desconhecidos = (dados.tokens || []).filter((t) => !t.encontrado);
    if (desconhecidos.length > 0) {
      painelDesconhecidas.innerHTML = desconhecidos
        .map((item) => {
          const termo = item.termoAlupec || item.termoOrigem;
          const sugsHtml = (item.sugestoes || [])
            .map((s) => {
              const palavraSugerida =
                direcaoAtual === 'kriolu-pt' ? s.kriolu_alupec : s.portugues;
              const traducaoAssociada =
                direcaoAtual === 'kriolu-pt' ? s.portugues : s.kriolu_alupec;
              return `<button type="button" class="btn-chip-sugestao" data-errada="${escaparHtml(termo)}" data-certa="${escaparHtml(palavraSugerida)}">${escaparHtml(palavraSugerida)} (${escaparHtml(traducaoAssociada)})</button>`;
            })
            .join('');

          return `
            <div class="unknown-row">
              Termo <strong>"${escaparHtml(termo)}"</strong> não encontrado.
              ${sugsHtml ? `Quiseste dizer: ${sugsHtml}` : ''}
              <button type="button" class="btn-link-inline btn-abrir-sugerir-termo" data-termo="${escaparHtml(termo)}">+ Sugerir ao dicionário</button>
            </div>
          `;
        })
        .join('');
      painelDesconhecidas.classList.remove('oculto');
    } else {
      painelDesconhecidas.classList.add('oculto');
    }
  } catch (err) {
    if (err.name === 'AbortError') return;
    outputTraducao.textContent = 'Falha de ligação ao servidor local.';
    outputTraducao.classList.add('placeholder-state');
  } finally {
    sincronizarUrl(texto);
    guardarNoHistorico(texto);
  }
}

// Partilha: ?q=...&direcao=... na barra de endereço.
function sincronizarUrl(texto) {
  if (!texto) return;
  try {
    const url = new URL(location.href);
    url.searchParams.set('q', texto);
    url.searchParams.set('direcao', direcaoAtual);
    history.replaceState(null, '', url.toString());
  } catch (_) { /* URL inválida: ignorar */ }
}

function carregarDaUrl() {
  try {
    const url = new URL(location.href);
    const q = url.searchParams.get('q');
    const dir = url.searchParams.get('direcao');
    if (q) {
      direcaoAtual = dir === 'pt-kriolu' ? 'pt-kriolu' : 'kriolu-pt';
      inputTexto.value = q.slice(0, 500);
      atualizarCabecalhoIdiomas();
      executarTraducao();
    }
  } catch (_) { /* ignorar */ }
}

// Histórico local (apenas termos consultados; nenhum dado pessoal).
const HISTORICO_KEY = 'tradutor-kriolu-historico';
function guardarNoHistorico(texto) {
  if (!texto) return;
  try {
    const atual = JSON.parse(localStorage.getItem(HISTORICO_KEY) || '[]');
    const novo = [texto, ...atual.filter((t) => t !== texto)].slice(0, 12);
    localStorage.setItem(HISTORICO_KEY, JSON.stringify(novo));
  } catch (_) { /* armazenamento indisponível */ }
}

function renderizarHistorico() {
  const container = document.getElementById('historico-lista');
  if (!container) return;
  let historico = [];
  try { historico = JSON.parse(localStorage.getItem(HISTORICO_KEY) || '[]'); } catch (_) {}
  container.innerHTML = historico.length
    ? historico.map((t) => `<button type="button" class="example-chip" data-texto="${escaparHtml(t)}">${escaparHtml(t)}</button>`).join('')
    : '<span class="lexicon-hint">Ainda não há consultas guardadas.</span>';
}

containerHistorico = document.getElementById('historico-lista');
if (containerHistorico) {
  containerHistorico.addEventListener('click', (e) => {
    const chip = e.target.closest('.example-chip');
    if (!chip) return;
    inputTexto.value = chip.dataset.texto;
    executarTraducao();
  });
}
let containerHistorico;

// Entrada por voz (Web Speech API), quando suportada pelo navegador.
const btnVoz = document.getElementById('btn-voz');
if (btnVoz && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const reconhecimento = new Recognition();
  reconhecimento.lang = direcaoAtual === 'kriolu-pt' ? 'pt-CV' : 'pt-PT';
  reconhecimento.interimResults = false;
  reconhecimento.onresult = (evento) => {
    inputTexto.value = evento.results[0][0].transcript;
    executarTraducao();
  };
  btnVoz.classList.remove('oculto');
  btnVoz.addEventListener('click', () => {
    reconhecimento.lang = direcaoAtual === 'kriolu-pt' ? 'pt-CV' : 'pt-PT';
    reconhecimento.start();
    mostrarToast('A ouvir... fala agora.');
  });
}

// Modo escuro com preferência do sistema e botão de alternância.
const btnTema = document.getElementById('btn-tema');
function aplicarTema(tema) {
  document.documentElement.dataset.tema = tema;
  if (btnTema) btnTema.textContent = tema === 'escuro' ? '☀' : '☾';
  try { localStorage.setItem('tradutor-kriolu-tema', tema); } catch (_) {}
}
try {
  const salvo = localStorage.getItem('tradutor-kriolu-tema');
  aplicarTema(salvo || (matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro'));
} catch (_) { aplicarTema('claro'); }
if (btnTema) btnTema.addEventListener('click', () => {
  aplicarTema(document.documentElement.dataset.tema === 'escuro' ? 'claro' : 'escuro');
});

inputTexto.addEventListener('input', () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(executarTraducao, 200);
});

// Atalhos de teclado (Ctrl+Enter traduz imediatamente, Ctrl+Shift+S troca idiomas)
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    executarTraducao();
  }
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 's') {
    e.preventDefault();
    btnTrocar.click();
  }
});

btnTrocar.addEventListener('click', () => {
  direcaoAtual = direcaoAtual === 'kriolu-pt' ? 'pt-kriolu' : 'kriolu-pt';
  atualizarCabecalhoIdiomas();

  if (ultimaTraducaoLimpa && !ultimaTraducaoLimpa.includes('[') && inputTexto.value.trim()) {
    inputTexto.value = ultimaTraducaoLimpa;
  }

  if (inputTexto.value.trim()) {
    executarTraducao();
  }
});

btnLimpar.addEventListener('click', () => {
  inputTexto.value = '';
  contadorCaracteres.textContent = '0 / 500';
  resetarEstadoSaida();
  inputTexto.focus();
});

btnAplicarAlupec.addEventListener('click', () => {
  if (!ultimaGrafiaAlupec) return;
  inputTexto.value = ultimaGrafiaAlupec;
  executarTraducao();
  mostrarToast('Texto atualizado para a grafia oficial ALUPEC.');
});

btnVerRegrasAplicadas.addEventListener('click', () => {
  painelDetalhesRegras.classList.toggle('oculto');
});

btnFecharDetalhes.addEventListener('click', () => {
  painelDetalhesRegras.classList.add('oculto');
});

btnCopiar.addEventListener('click', async () => {
  if (!ultimaTraducaoLimpa) return;
  await navigator.clipboard.writeText(ultimaTraducaoLimpa);
  mostrarToast('Tradução copiada!');
});

btnCopiarAlupec.addEventListener('click', async () => {
  if (!ultimaGrafiaAlupec) return;
  await navigator.clipboard.writeText(ultimaGrafiaAlupec);
  mostrarToast('Grafia oficial ALUPEC copiada!');
});

painelDesconhecidas.addEventListener('click', (e) => {
  const btnSug = e.target.closest('.btn-chip-sugestao');
  if (btnSug) {
    const errada = btnSug.dataset.errada;
    const certa = btnSug.dataset.certa;
    const regex = new RegExp(`\\b${errada}\\b`, 'i');
    inputTexto.value = inputTexto.value.replace(regex, certa);
    executarTraducao();
    return;
  }

  const btnNovo = e.target.closest('.btn-abrir-sugerir-termo');
  if (btnNovo) {
    const termo = btnNovo.dataset.termo || '';
    if (direcaoAtual === 'kriolu-pt') {
      document.getElementById('termoKriolu').value = termo;
      document.getElementById('traducaoPortugues').value = '';
    } else {
      document.getElementById('traducaoPortugues').value = termo;
      document.getElementById('termoKriolu').value = '';
    }
    modalSugestao.showModal();
  }
});

document.querySelectorAll('.example-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    direcaoAtual = chip.dataset.dir;
    atualizarCabecalhoIdiomas();
    inputTexto.value = chip.dataset.texto;
    executarTraducao();
  });
});

document.getElementById('btn-abrir-sugestao').addEventListener('click', () => {
  modalSugestao.showModal();
});
document.getElementById('btn-fechar-modal').addEventListener('click', () => {
  modalSugestao.close();
});
document.getElementById('btn-cancelar-modal').addEventListener('click', () => {
  modalSugestao.close();
});

formSugestao.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    termoKriolu: document.getElementById('termoKriolu').value.trim(),
    traducaoPortugues: document.getElementById('traducaoPortugues').value.trim(),
    contextoUso: document.getElementById('contextoUso').value.trim(),
  };

  const res = await fetch('/api/sugestoes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const dados = await res.json();

  if (res.ok) {
    formSugestao.reset();
    modalSugestao.close();
    mostrarToast(dados.mensagem);
  } else {
    mostrarToast(dados.erro || 'Erro ao submeter sugestão.');
  }
});

document.getElementById('btn-abrir-regras').addEventListener('click', async () => {
  const res = await fetch('/api/regras');
  const dados = await res.json();

  document.getElementById('conteudo-fontes-legais').innerHTML = (dados.fontes || [])
    .map((f) => `<div><strong>${escaparHtml(f.titulo_curto)}:</strong> ${escaparHtml(f.referencia_completa)}</div>`)
    .join('');

  document.getElementById('conteudo-todas-regras').innerHTML = (dados.regras || [])
    .map(
      (r) => `
        <div class="rule-card">
          <div class="rule-card-title">${r.ordem_aplicacao}. ${escaparHtml(r.regra_fonetica)}</div>
          <div class="rule-card-diff">${escaparHtml(r.descricao)}</div>
          <div class="rule-card-source">${escaparHtml(r.fundamento_teorico)}</div>
        </div>
      `
    )
    .join('');

  modalRegras.showModal();
});

document.getElementById('btn-fechar-modal-regras').addEventListener('click', () => {
  modalRegras.close();
});


carregarDaUrl();
renderizarHistorico();
