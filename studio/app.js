// Interface do Estúdio de Afiliada: liga as abas, os campos e o armazenamento local.

const CHAVE_ATUAL = "estudio:atual";
const CHAVE_SALVOS = "estudio:salvos";
const CHAVE_CONFIG = "estudio:config";
const CHAVE_CANDIDATOS = "estudio:candidatos";
const CHAVE_CONTAS = "estudio:contas";

const CONTAS_PADRAO = {
  feminina: {
    nome: "Conta feminina",
    publico: "mulheres de 18 a 40 anos",
    persona: "mulher brasileira de uns 28 anos, cabelo castanho longo, maquiagem leve, blusa casual",
    cenario: "quarto aconchegante e bem iluminado, luz natural da janela",
    hashtags: "#achadinhosfemininos #comprinhas",
    fixo: "🛒 Carrinho laranja",
  },
  masculina: {
    nome: "Conta masculina",
    publico: "homens de 18 a 40 anos",
    persona: "homem brasileiro de uns 30 anos, barba curta, camiseta lisa escura",
    cenario: "quarto moderno com mesa de setup, luz natural",
    hashtags: "#achadosmasculinos #setup",
    fixo: "🛒 Carrinho laranja",
  },
};

const $ = (id) => document.getElementById(id);

function novoEstado(conta = "feminina") {
  const c = lerContas()[conta];
  return {
    id: null,
    conta,
    produto: { loja: "tiktok", link: "", nome: "", preco: "", comissao: "", beneficios: "", publico: "", categoria: "casa" },
    estilo: { formato: "achadinho", numCenas: "3", persona: c.persona, cenario: c.cenario },
    roteiro: null,
    postagem: { legenda: "", hashtags: "" },
  };
}

function ler(chave, padrao) {
  try {
    const v = localStorage.getItem(chave);
    return v ? JSON.parse(v) : padrao;
  } catch (_) {
    return padrao;
  }
}

function gravar(chave, valor) {
  localStorage.setItem(chave, JSON.stringify(valor));
}

function lerContas() {
  const salvas = ler(CHAVE_CONTAS, {});
  return {
    feminina: { ...CONTAS_PADRAO.feminina, ...(salvas.feminina || {}) },
    masculina: { ...CONTAS_PADRAO.masculina, ...(salvas.masculina || {}) },
  };
}

function contaAtual() {
  const chave = estado.conta === "masculina" ? "masculina" : "feminina";
  return { ...lerContas()[chave], chave };
}

function outraConta(c) {
  return c === "masculina" ? "feminina" : "masculina";
}

function carregarEstado(dados) {
  const e = novoEstado(dados.conta || "feminina");
  e.id = dados.id ?? null;
  e.candidatoId = dados.candidatoId ?? null;
  Object.assign(e.produto, dados.produto || {});
  Object.assign(e.estilo, dados.estilo || {});
  e.roteiro = dados.roteiro || null;
  Object.assign(e.postagem, dados.postagem || {});
  return e;
}

let estado = carregarEstado(ler(CHAVE_ATUAL, {}));

function salvarAtual() {
  gravar(CHAVE_ATUAL, estado);
}

// ---------- utilidades de interface ----------
let temporizadorAviso;
function avisar(msg) {
  const a = $("aviso");
  a.textContent = msg;
  a.hidden = false;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => (a.hidden = true), 2500);
}

async function copiar(texto, msg = "Copiado!") {
  try {
    await navigator.clipboard.writeText(texto);
  } catch (_) {
    const t = document.createElement("textarea");
    t.value = texto;
    document.body.appendChild(t);
    t.select();
    document.execCommand("copy");
    t.remove();
  }
  avisar(msg);
}

function status(id, msg, tipo = "") {
  const el = $(id);
  el.textContent = msg;
  el.className = "status " + tipo;
}

function el(tag, props = {}, filhos = []) {
  const e = document.createElement(tag);
  Object.entries(props).forEach(([k, v]) => {
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k in e) e[k] = v;
    else e.setAttribute(k, v);
  });
  [].concat(filhos).forEach((f) => f != null && e.append(f));
  return e;
}

// ---------- abas ----------
function abrirAba(nome) {
  document.querySelectorAll(".abas button").forEach((b) => b.classList.toggle("ativa", b.dataset.aba === nome));
  document.querySelectorAll(".aba").forEach((s) => s.classList.toggle("ativa", s.id === "aba-" + nome));
  if (nome === "flow") renderFlow();
  if (nome === "postar") renderPostar();
  if (nome === "salvos") renderSalvos();
  if (nome === "montagem") {
    preencherTextosVazios();
    if (!$("m-fixo").value) {
      $("m-fixo").value = contaAtual().fixo || "";
      previa();
    }
  }
  if (nome === "minerar") renderCandidatos();
  if (nome === "config") renderContas();
  window.scrollTo({ top: 0 });
}

$("abas").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-aba]");
  if (b) abrirAba(b.dataset.aba);
});

document.addEventListener("click", (e) => {
  const ir = e.target.closest("[data-ir]");
  if (ir) abrirAba(ir.dataset.ir);
  const c = e.target.closest("[data-copiar]");
  if (c) copiar($(c.dataset.copiar).textContent);
});

// ---------- 1. produto ----------
const CAMPOS_PRODUTO = {
  "p-loja": "loja",
  "p-link": "link",
  "p-nome": "nome",
  "p-preco": "preco",
  "p-comissao": "comissao",
  "p-beneficios": "beneficios",
  "p-publico": "publico",
  "p-categoria": "categoria",
};
const CAMPOS_ESTILO = {
  "v-formato": "formato",
  "v-cenas": "numCenas",
  "v-persona": "persona",
  "v-cenario": "cenario",
};

function atualizarGanho() {
  const preco = Number(estado.produto.preco);
  const comissao = Number(estado.produto.comissao);
  $("p-ganho").textContent =
    preco && comissao
      ? `Você ganha por venda: ${Roteiro.formatarPreco((preco * comissao) / 100)} (aprox.)`
      : "Você ganha por venda: —";
}

function preencherFormulario() {
  Object.entries(CAMPOS_PRODUTO).forEach(([id, campo]) => ($(id).value = estado.produto[campo] ?? ""));
  Object.entries(CAMPOS_ESTILO).forEach(([id, campo]) => ($(id).value = estado.estilo[campo] ?? ""));
  $("p-conta").value = estado.conta;
  atualizarGanho();
  renderEditor();
}

Object.entries(CAMPOS_PRODUTO).forEach(([id, campo]) =>
  $(id).addEventListener("input", (e) => {
    estado.produto[campo] = e.target.value;
    atualizarGanho();
    salvarAtual();
  })
);
Object.entries(CAMPOS_ESTILO).forEach(([id, campo]) =>
  $(id).addEventListener("input", (e) => {
    estado.estilo[campo] = e.target.value;
    salvarAtual();
  })
);

function aplicarConta(conta) {
  estado.conta = conta;
  const c = contaAtual();
  estado.estilo.persona = c.persona;
  estado.estilo.cenario = c.cenario;
  if (estado.postagem.hashtags) estado.postagem.hashtags = Roteiro.gerarHashtags(estado.produto, c);
  $("m-fixo").value = c.fixo || "";
  salvarAtual();
  preencherFormulario();
}

$("p-conta").addEventListener("change", (e) => {
  aplicarConta(e.target.value);
  avisar(`Persona e cenário da ${contaAtual().nome} aplicados.`);
});

// ---------- 2. roteiro ----------
function aplicarRoteiro(r) {
  estado.roteiro = { cenas: r.cenas };
  estado.postagem = {
    legenda: r.legenda || Roteiro.gerarLegenda(estado.produto),
    hashtags: r.hashtags || Roteiro.gerarHashtags(estado.produto, contaAtual()),
  };
  salvarAtual();
  renderEditor();
}

function produtoPreenchido() {
  if (!estado.produto.nome.trim()) {
    status("status-roteiro", "Preencha pelo menos o nome do produto na etapa 1.", "erro");
    return false;
  }
  return true;
}

$("btn-modelo").addEventListener("click", () => {
  if (!produtoPreenchido()) return;
  aplicarRoteiro(Roteiro.gerarModelo(estado.produto, estado.estilo, contaAtual()));
  status("status-roteiro", "Roteiro criado! Revise e ajuste as falas abaixo.", "ok");
});

$("btn-copiar-pedido").addEventListener("click", () => {
  if (!produtoPreenchido()) return;
  copiar(Roteiro.montarPedido(estado.produto, estado.estilo, contaAtual()), "Pedido copiado! Cole no chat da IA.");
  status("status-roteiro", "Pedido copiado. Cole no Gemini, ChatGPT ou Claude.ai e traga a resposta para cá.", "ok");
});

$("btn-usar-resposta").addEventListener("click", () => {
  try {
    aplicarRoteiro(Roteiro.lerResposta($("resposta-ia").value));
    $("resposta-ia").value = "";
    status("status-roteiro", "Resposta da IA aplicada! Revise abaixo.", "ok");
  } catch (e) {
    status("status-roteiro", e.message, "erro");
  }
});

$("btn-gemini").addEventListener("click", async () => {
  if (!produtoPreenchido()) return;
  const cfg = ler(CHAVE_CONFIG, {});
  if (!cfg.chave) {
    status("status-roteiro", "Coloque sua chave gratuita do Gemini em Configurações primeiro.", "erro");
    return;
  }
  const botao = $("btn-gemini");
  botao.disabled = true;
  status("status-roteiro", "Gerando com o Gemini...");
  try {
    const texto = await Roteiro.gerarComGemini(cfg.chave, cfg.modelo, Roteiro.montarPedido(estado.produto, estado.estilo, contaAtual()));
    aplicarRoteiro(Roteiro.lerResposta(texto));
    status("status-roteiro", "Roteiro criado pelo Gemini! Revise abaixo.", "ok");
  } catch (e) {
    status("status-roteiro", e.message, "erro");
  } finally {
    botao.disabled = false;
  }
});

function contadorPalavras(fala) {
  const n = Roteiro.contarPalavras(fala);
  return { texto: `${n} palavras${n > 20 ? " — pode não caber em 8 s" : ""}`, alerta: n > 20 };
}

function renderEditor() {
  const area = $("editor-roteiro");
  area.innerHTML = "";
  if (!estado.roteiro) return;
  const cenas = estado.roteiro.cenas;
  cenas.forEach((cena, i) => {
    const cont = contadorPalavras(cena.fala);
    const contador = el("span", { class: "contador" + (cont.alerta ? " alerta" : ""), textContent: cont.texto });
    const mudar = (campo) => (e) => {
      cena[campo] = e.target.value;
      if (campo === "fala") {
        const c = contadorPalavras(cena.fala);
        contador.textContent = c.texto;
        contador.className = "contador" + (c.alerta ? " alerta" : "");
      }
      salvarAtual();
    };
    area.append(
      el("div", { class: "cartao" }, [
        el("div", { class: "cena-cabecalho" }, [
          el("h3", { textContent: `Cena ${i + 1}` + (i === 0 ? " — gancho" : i === cenas.length - 1 ? " — chamada para o link" : "") }),
          el("div", {}, [
            el("button", {
              class: "pequeno",
              textContent: "↑",
              title: "Subir",
              disabled: i === 0,
              onclick: () => moverCena(i, -1),
            }),
            " ",
            el("button", {
              class: "pequeno",
              textContent: "↓",
              title: "Descer",
              disabled: i === cenas.length - 1,
              onclick: () => moverCena(i, 1),
            }),
            " ",
            el("button", { class: "pequeno", textContent: "Remover", onclick: () => removerCena(i) }),
          ]),
        ]),
        el("label", {}, ["O que aparece (ação)", el("input", { value: cena.acao, oninput: mudar("acao") })]),
        el("label", {}, [
          el("span", {}, ["Fala ", contador]),
          el("textarea", { rows: 2, value: cena.fala, oninput: mudar("fala") }),
        ]),
        el("label", {}, ["Texto na tela", el("input", { value: cena.textoTela, oninput: mudar("textoTela") })]),
      ])
    );
  });
  area.append(
    el("div", { class: "acoes" }, [
      el("button", {
        textContent: "+ Adicionar cena",
        onclick: () => {
          cenas.splice(cenas.length - 1, 0, { acao: "", fala: "", textoTela: "" });
          salvarAtual();
          renderEditor();
        },
      }),
    ])
  );
}

function moverCena(i, d) {
  const c = estado.roteiro.cenas;
  [c[i], c[i + d]] = [c[i + d], c[i]];
  salvarAtual();
  renderEditor();
}

function removerCena(i) {
  estado.roteiro.cenas.splice(i, 1);
  if (!estado.roteiro.cenas.length) estado.roteiro = null;
  salvarAtual();
  renderEditor();
}

// ---------- 3. prompts do Flow ----------
function renderFlow() {
  const area = $("lista-flow");
  area.innerHTML = "";
  $("prompt-capa").textContent = Roteiro.promptCapa(estado.produto, estado.estilo);
  if (!estado.roteiro) {
    area.append(el("p", { class: "dica", textContent: "Crie o roteiro na etapa 2 para ver os prompts aqui." }));
    return;
  }
  estado.roteiro.cenas.forEach((cena, i) => {
    const texto = Roteiro.promptFlow(estado.produto, estado.estilo, cena);
    area.append(
      el("div", { class: "cartao" }, [
        el("div", { class: "cena-cabecalho" }, [
          el("h3", { textContent: `Cena ${i + 1}` }),
          el("button", { class: "principal pequeno", textContent: "Copiar prompt", onclick: () => copiar(texto) }),
        ]),
        el("pre", { textContent: texto }),
      ])
    );
  });
}

// ---------- 4. montagem ----------
let itens = [];
let selecionado = null;
let musicaUrl = null;
let ultimoVideoUrl = null;
const sinal = { cancelado: false };

function opcoesMontagem() {
  return {
    posicao: $("m-posicao").value,
    tamanho: Number($("m-tamanho").value),
    fixo: $("m-fixo").value,
    audioClipe: $("m-audio-clipe").checked,
    musicaUrl,
    volume: Number($("m-volume").value) / 100,
  };
}

function textosDoRoteiro() {
  return estado.roteiro ? estado.roteiro.cenas.map((c) => c.textoTela) : [];
}

function preencherTextosVazios() {
  const textos = textosDoRoteiro();
  let mudou = false;
  itens.forEach((it, i) => {
    if (!it.textoTocado && !it.texto && textos[i]) {
      it.texto = textos[i];
      mudou = true;
    }
  });
  if (mudou) renderItens();
}

$("m-arquivos").addEventListener("change", (e) => {
  const textos = textosDoRoteiro();
  [...e.target.files].forEach((arquivo) => {
    const tipo = arquivo.type.startsWith("video") ? "video" : arquivo.type.startsWith("image") ? "imagem" : null;
    if (!tipo) return;
    const item = {
      id: Math.random().toString(36).slice(2),
      tipo,
      nome: arquivo.name,
      url: URL.createObjectURL(arquivo),
      inicio: 0,
      fim: "",
      duracao: 3,
      texto: textos[itens.length] || "",
      textoTocado: false,
    };
    if (tipo === "video") {
      item.el = el("video", { class: "miniatura", muted: true, preload: "auto", src: item.url });
      item.el.addEventListener("loadedmetadata", () => {
        item.fim = item.fim || Number(item.el.duration.toFixed(1));
        item.el.currentTime = Math.min(0.1, item.el.duration);
        renderItens();
      });
      item.el.addEventListener("seeked", () => item.id === selecionado && previa());
    } else {
      item.el = el("img", { class: "miniatura", src: item.url });
      item.el.addEventListener("load", () => item.id === selecionado && previa());
    }
    itens.push(item);
    selecionado = item.id;
  });
  e.target.value = "";
  renderItens();
});

function renderItens() {
  const lista = $("m-lista");
  lista.innerHTML = "";
  if (!itens.length) {
    lista.append(el("p", { class: "dica", textContent: "Nenhum arquivo ainda. Os textos da tela do roteiro entram sozinhos, na ordem das cenas." }));
  }
  itens.forEach((it, i) => {
    const sel = () => {
      selecionado = it.id;
      previa();
    };
    const num = (campo) => (e) => {
      it[campo] = e.target.value;
      if (it.tipo === "video" && campo === "inicio") it.el.currentTime = Number(it.inicio) || 0;
      sel();
    };
    const campos =
      it.tipo === "video"
        ? [
            el("label", {}, ["Começa em (s)", el("input", { type: "number", min: 0, step: 0.1, value: it.inicio, oninput: num("inicio"), onfocus: sel })]),
            el("label", {}, ["Termina em (s)", el("input", { type: "number", min: 0, step: 0.1, value: it.fim, oninput: num("fim"), onfocus: sel })]),
          ]
        : [el("label", { class: "largo" }, ["Duração (s)", el("input", { type: "number", min: 0.5, step: 0.5, value: it.duracao, oninput: num("duracao"), onfocus: sel })])];
    lista.append(
      el("div", { class: "item", onclick: sel }, [
        it.el,
        el("div", { class: "campos" }, [
          el("div", { class: "nome", textContent: `${i + 1}. ${it.tipo === "video" ? "🎬" : "🖼️"} ${it.nome}` }),
          ...campos,
          el("label", { class: "largo" }, [
            "Texto na tela",
            el("input", {
              value: it.texto,
              onfocus: sel,
              oninput: (e) => {
                it.texto = e.target.value;
                it.textoTocado = true;
                previa();
              },
            }),
          ]),
        ]),
        el("div", { class: "botoes" }, [
          el("button", { class: "pequeno", textContent: "↑", disabled: i === 0, onclick: () => moverItem(i, -1) }),
          el("button", { class: "pequeno", textContent: "↓", disabled: i === itens.length - 1, onclick: () => moverItem(i, 1) }),
          el("button", { class: "pequeno", textContent: "✕", title: "Remover", onclick: () => removerItem(i) }),
        ]),
      ])
    );
  });
  previa();
}

function moverItem(i, d) {
  [itens[i], itens[i + d]] = [itens[i + d], itens[i]];
  renderItens();
}

function removerItem(i) {
  const [r] = itens.splice(i, 1);
  URL.revokeObjectURL(r.url);
  if (selecionado === r.id) selecionado = itens[0]?.id || null;
  renderItens();
}

function previa() {
  const ctx = $("m-canvas").getContext("2d");
  const it = itens.find((x) => x.id === selecionado) || itens[0];
  const op = opcoesMontagem();
  if (!it) return Montagem.desenharQuadro(ctx, null, 0, 0, "Seu vídeo aparece aqui", op);
  const fonte = it.el;
  const w = fonte.videoWidth || fonte.naturalWidth;
  const h = fonte.videoHeight || fonte.naturalHeight;
  Montagem.desenharQuadro(ctx, w ? fonte : null, w, h, it.texto, op);
}

["m-posicao", "m-tamanho", "m-fixo"].forEach((id) => $(id).addEventListener("input", previa));

$("m-musica").addEventListener("change", (e) => {
  if (musicaUrl) URL.revokeObjectURL(musicaUrl);
  const f = e.target.files[0];
  musicaUrl = f ? URL.createObjectURL(f) : null;
});

$("m-gerar").addEventListener("click", async () => {
  const gerar = $("m-gerar");
  const cancelar = $("m-cancelar");
  gerar.disabled = true;
  cancelar.hidden = false;
  sinal.cancelado = false;
  $("m-resultado").innerHTML = "";
  status("m-status", "Preparando arquivos...");
  try {
    const resultado = await Montagem.renderizar({
      itens: itens.map((it) => ({ tipo: it.tipo, url: it.url, inicio: it.inicio, fim: it.fim, duracao: it.duracao, texto: it.texto })),
      opcoes: opcoesMontagem(),
      canvas: $("m-canvas"),
      sinal,
      aoProgredir: (f) => status("m-status", `Gravando... ${Math.min(100, Math.round(f * 100))}% — não troque de aba`),
    });
    if (!resultado) {
      status("m-status", "Cancelado.");
      return;
    }
    if (ultimoVideoUrl) URL.revokeObjectURL(ultimoVideoUrl);
    ultimoVideoUrl = URL.createObjectURL(resultado.blob);
    const nome = `video-${(estado.produto.nome || "produto").toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "produto"}.${resultado.extensao}`;
    $("m-resultado").append(
      el("video", { src: ultimoVideoUrl, controls: true }),
      el("div", { class: "acoes" }, [el("a", { class: "botao-arquivo", href: ultimoVideoUrl, download: nome, textContent: "⬇ Baixar vídeo" })])
    );
    status(
      "m-status",
      resultado.extensao === "mp4"
        ? "Pronto! Baixe o vídeo e siga para a etapa 5."
        : "Pronto! Seu navegador gerou o vídeo em .webm. Se a rede social não aceitar, atualize o Chrome/Edge ou converta grátis no CapCut.",
      "ok"
    );
  } catch (e) {
    status("m-status", e.message || "Algo deu errado na gravação.", "erro");
  } finally {
    gerar.disabled = false;
    cancelar.hidden = true;
    previa();
  }
});

$("m-cancelar").addEventListener("click", () => (sinal.cancelado = true));

// ---------- 5. postar ----------
function renderPostar() {
  if (!estado.postagem.legenda && estado.produto.nome) estado.postagem.legenda = Roteiro.gerarLegenda(estado.produto);
  if (!estado.postagem.hashtags) estado.postagem.hashtags = Roteiro.gerarHashtags(estado.produto, contaAtual());
  $("post-legenda").value = estado.postagem.legenda;
  $("post-hashtags").value = estado.postagem.hashtags;
}

$("post-legenda").addEventListener("input", (e) => {
  estado.postagem.legenda = e.target.value;
  salvarAtual();
});
$("post-hashtags").addEventListener("input", (e) => {
  estado.postagem.hashtags = e.target.value;
  salvarAtual();
});

$("btn-copiar-post").addEventListener("click", () =>
  copiar(`${estado.postagem.legenda}\n\n${estado.postagem.hashtags}`.trim(), "Legenda copiada!")
);
$("btn-copiar-link").addEventListener("click", () => {
  if (!estado.produto.link) return avisar("Coloque o link de afiliada na etapa 1.");
  copiar(estado.produto.link, "Link copiado!");
});

// ---------- meus produtos ----------
function salvarProduto(silencioso = false) {
  if (!estado.produto.nome.trim()) {
    avisar("Dê um nome ao produto antes de salvar.");
    return false;
  }
  const salvos = ler(CHAVE_SALVOS, []);
  if (!estado.id) estado.id = Date.now().toString(36);
  const registro = { ...JSON.parse(JSON.stringify(estado)), atualizado: new Date().toISOString() };
  const i = salvos.findIndex((s) => s.id === estado.id);
  if (i >= 0) salvos[i] = { ...salvos[i], ...registro };
  else salvos.unshift(registro);
  gravar(CHAVE_SALVOS, salvos);
  salvarAtual();
  if (!silencioso) avisar("Produto salvo!");
  return true;
}

$("btn-salvar").addEventListener("click", () => salvarProduto());

$("btn-outra-conta").addEventListener("click", () => {
  if (!salvarProduto(true)) return;
  const destino = outraConta(estado.conta);
  const tinhaRoteiro = !!estado.roteiro;
  estado = carregarEstado({ ...JSON.parse(JSON.stringify(estado)), id: null, conta: destino, roteiro: null, postagem: {} });
  aplicarConta(destino);
  if (tinhaRoteiro) aplicarRoteiro(Roteiro.gerarModelo(estado.produto, estado.estilo, contaAtual()));
  abrirAba("roteiro");
  status(
    "status-roteiro",
    `Versão da ${contaAtual().nome} criada (a anterior foi salva em "Meus produtos"). Ajuste as falas ou gere de novo com IA.`,
    "ok"
  );
});

function renderSalvos() {
  const area = $("lista-salvos");
  area.innerHTML = "";
  const salvos = ler(CHAVE_SALVOS, []);
  if (!salvos.length) {
    area.append(el("p", { class: "dica", textContent: 'Nenhum produto salvo ainda. Use "Salvar" na etapa 5.' }));
    return;
  }
  salvos.forEach((s) => {
    const p = s.produto;
    const ganho = Number(p.preco) && Number(p.comissao) ? Roteiro.formatarPreco((p.preco * p.comissao) / 100) : "—";
    const postado = s.postadoEm ? `✅ Postado em ${new Date(s.postadoEm).toLocaleDateString("pt-BR")}` : "Ainda não postado";
    area.append(
      el("div", { class: "salvo" }, [
        el("div", {}, [
          el("b", {}, [
            el("span", { class: "selo", textContent: s.conta === "masculina" ? "👨 Masculina" : "👩 Feminina" }),
            p.nome,
          ]),
          el("small", { textContent: `${Roteiro.formatarPreco(p.preco) || "sem preço"} · ganho por venda ${ganho} · ${postado}` }),
        ]),
        el("div", { class: "botoes" }, [
          el("button", {
            class: "pequeno principal",
            textContent: "Abrir",
            onclick: () => {
              estado = carregarEstado(JSON.parse(JSON.stringify(s)));
              salvarAtual();
              preencherFormulario();
              abrirAba("produto");
              avisar("Produto aberto.");
            },
          }),
          el("button", {
            class: "pequeno",
            textContent: s.postadoEm ? "Desmarcar postado" : "Marcar postado",
            onclick: () => {
              const lista = ler(CHAVE_SALVOS, []);
              const alvo = lista.find((x) => x.id === s.id);
              alvo.postadoEm = alvo.postadoEm ? null : new Date().toISOString();
              gravar(CHAVE_SALVOS, lista);
              renderSalvos();
            },
          }),
          el("button", {
            class: "pequeno",
            textContent: "Excluir",
            onclick: () => {
              if (!confirm(`Excluir "${p.nome}"?`)) return;
              gravar(
                CHAVE_SALVOS,
                ler(CHAVE_SALVOS, []).filter((x) => x.id !== s.id)
              );
              if (estado.id === s.id) estado.id = null;
              renderSalvos();
            },
          }),
        ]),
      ])
    );
  });
}

$("btn-novo").addEventListener("click", () => {
  if (!confirm("Começar um produto novo? O que não foi salvo em \"Meus produtos\" será perdido.")) return;
  estado = novoEstado(estado.conta);
  salvarAtual();
  preencherFormulario();
  abrirAba("produto");
});

$("btn-exportar").addEventListener("click", () => {
  const backup = { versao: 2, salvos: ler(CHAVE_SALVOS, []), candidatos: ler(CHAVE_CANDIDATOS, []), contas: ler(CHAVE_CONTAS, {}) };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const a = el("a", { href: URL.createObjectURL(blob), download: `backup-estudio-${new Date().toISOString().slice(0, 10)}.json` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

$("btn-importar").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try {
    const bruto = JSON.parse(await f.text());
    const backup = Array.isArray(bruto) ? { salvos: bruto } : bruto;
    if (!backup || typeof backup !== "object") throw new Error();
    const juntar = (chave, novos, valido) => {
      const atuais = ler(chave, []);
      const ids = new Set(atuais.map((s) => s.id));
      gravar(chave, [...atuais, ...(Array.isArray(novos) ? novos : []).filter((d) => d && d.id && valido(d) && !ids.has(d.id))]);
    };
    juntar(CHAVE_SALVOS, backup.salvos, (d) => d.produto);
    juntar(CHAVE_CANDIDATOS, backup.candidatos, (d) => d.nome);
    if (backup.contas && typeof backup.contas === "object" && !localStorage.getItem(CHAVE_CONTAS)) gravar(CHAVE_CONTAS, backup.contas);
    renderSalvos();
    avisar("Backup importado!");
  } catch (_) {
    avisar("Arquivo de backup inválido.");
  }
});

// ---------- minerador ----------
function notaCandidato(c) {
  const preco = Number(c.preco) || 0;
  const comissao = Number(c.comissao) || 0;
  const ganho = (preco * comissao) / 100;
  const vendidos = Number(c.vendidos) || 0;
  const aval = Number(c.avaliacao);
  const sGanho = Math.min(1, ganho / 15);
  const sComissao = Math.min(1, comissao / 20);
  const sVendidos = Math.min(1, Math.log10(vendidos + 1) / 4);
  const sAval = aval ? Math.max(0, Math.min(1, aval - 4)) : 0.5;
  const sPreco = preco >= 30 && preco <= 150 ? 1 : preco > 0 && preco <= 250 ? 0.5 : 0.2;
  return Math.round(100 * (0.3 * sGanho + 0.3 * sVendidos + 0.15 * sComissao + 0.15 * sAval + 0.1 * sPreco));
}

function classeNota(n) {
  if (n >= 70) return { classe: "campeao", rotulo: "🏆 campeão" };
  if (n >= 50) return { classe: "bom", rotulo: "👍 bom" };
  return { classe: "fraco", rotulo: "⚠️ fraco" };
}

const CAMPOS_CANDIDATO = ["nome", "link", "preco", "comissao", "vendidos", "avaliacao", "conta", "categoria", "obs"];
let editandoCandidato = null;

$("c-categoria").innerHTML = $("p-categoria").innerHTML;

function limparFormCandidato() {
  CAMPOS_CANDIDATO.forEach((k) => ($("c-" + k).value = ""));
  $("c-conta").value = $("c-filtro").value === "masculina" ? "masculina" : "feminina";
  $("c-categoria").value = "casa";
  $("c-amostra").checked = false;
  editandoCandidato = null;
  $("c-titulo-form").textContent = "Adicionar produto encontrado";
  $("c-adicionar").textContent = "+ Adicionar à lista";
  $("c-cancelar-edicao").hidden = true;
}

$("c-adicionar").addEventListener("click", () => {
  const dados = {};
  CAMPOS_CANDIDATO.forEach((k) => (dados[k] = $("c-" + k).value.trim()));
  dados.amostra = $("c-amostra").checked;
  if (!dados.nome) return avisar("Coloque pelo menos o nome do produto.");
  const lista = ler(CHAVE_CANDIDATOS, []);
  if (editandoCandidato) {
    const alvo = lista.find((c) => c.id === editandoCandidato);
    if (alvo) Object.assign(alvo, dados, { atualizado: new Date().toISOString() });
    avisar("Produto atualizado!");
  } else {
    lista.unshift({ id: Date.now().toString(36), criado: new Date().toISOString(), ...dados });
    avisar(`Adicionado! Nota ${notaCandidato(dados)}.`);
  }
  gravar(CHAVE_CANDIDATOS, lista);
  limparFormCandidato();
  renderCandidatos();
});

$("c-cancelar-edicao").addEventListener("click", limparFormCandidato);
$("c-filtro").addEventListener("change", renderCandidatos);
$("c-ordem").addEventListener("change", renderCandidatos);

function usarCandidato(c) {
  if (estado.produto.nome && !confirm(`Trocar o produto atual ("${estado.produto.nome}") por "${c.nome}"?\nSe quiser guardar o atual, salve antes em Postar → Salvar.`)) return;
  const conta = c.conta === "masculina" ? "masculina" : "feminina";
  estado = novoEstado(conta);
  estado.candidatoId = c.id;
  Object.assign(estado.produto, {
    loja: "tiktok",
    link: c.link || "",
    nome: c.nome,
    preco: c.preco || "",
    comissao: c.comissao || "",
    categoria: c.categoria || "casa",
  });
  $("m-fixo").value = contaAtual().fixo || "";
  salvarAtual();
  preencherFormulario();
  abrirAba("produto");
  avisar("Produto carregado! Agora preencha os benefícios.");
}

function renderCandidatos() {
  const area = $("lista-candidatos");
  area.innerHTML = "";
  const filtro = $("c-filtro").value;
  const ordem = $("c-ordem").value;
  let lista = ler(CHAVE_CANDIDATOS, []).map((c) => ({
    ...c,
    nota: notaCandidato(c),
    ganho: ((Number(c.preco) || 0) * (Number(c.comissao) || 0)) / 100,
  }));
  if (filtro !== "todas") lista = lista.filter((c) => c.conta === filtro || c.conta === "ambas");
  const ordenar = {
    nota: (a, b) => b.nota - a.nota,
    ganho: (a, b) => b.ganho - a.ganho,
    vendidos: (a, b) => (Number(b.vendidos) || 0) - (Number(a.vendidos) || 0),
    recentes: (a, b) => (b.criado || "").localeCompare(a.criado || ""),
  }[ordem];
  lista.sort(ordenar);
  if (!lista.length) {
    area.append(el("p", { class: "dica", textContent: "Nenhum produto na lista ainda. Adicione os que encontrar no TikTok Shop." }));
    return;
  }
  const contaRotulo = { feminina: "👩 Feminina", masculina: "👨 Masculina", ambas: "👩👨 As duas" };
  lista.forEach((c) => {
    const n = classeNota(c.nota);
    const detalhes = [
      Roteiro.formatarPreco(c.preco) || "sem preço",
      c.comissao ? `${c.comissao}% de comissão` : "sem comissão",
      `ganho ${Roteiro.formatarPreco(c.ganho) || "—"}`,
      c.vendidos ? `${Number(c.vendidos).toLocaleString("pt-BR")} vendidos` : null,
      c.avaliacao ? `⭐ ${c.avaliacao}` : null,
    ].filter(Boolean);
    area.append(
      el("div", { class: "candidato" }, [
        el("div", { class: "nota " + n.classe }, [String(c.nota), el("small", { textContent: n.rotulo })]),
        el("div", { class: "info" }, [
          el("b", { textContent: c.nome }),
          el("small", { textContent: detalhes.join(" · ") }),
          el("div", {}, [
            el("span", { class: "selo", textContent: contaRotulo[c.conta] || contaRotulo.feminina }),
            c.amostra ? el("span", { class: "selo", textContent: "🎁 amostra grátis" }) : null,
            c.obs ? el("small", { textContent: c.obs }) : null,
          ]),
        ]),
        el("div", { class: "botoes" }, [
          el("button", { class: "pequeno principal", textContent: "Criar vídeo", onclick: () => usarCandidato(c) }),
          el("button", {
            class: "pequeno",
            textContent: "Editar",
            onclick: () => {
              CAMPOS_CANDIDATO.forEach((k) => ($("c-" + k).value = c[k] ?? ""));
              $("c-amostra").checked = !!c.amostra;
              editandoCandidato = c.id;
              $("c-titulo-form").textContent = "Editar produto";
              $("c-adicionar").textContent = "Salvar alterações";
              $("c-cancelar-edicao").hidden = false;
              $("c-nome").scrollIntoView({ behavior: "smooth", block: "center" });
            },
          }),
          el("button", {
            class: "pequeno",
            textContent: "Excluir",
            onclick: () => {
              if (!confirm(`Excluir "${c.nome}" da lista?`)) return;
              gravar(CHAVE_CANDIDATOS, ler(CHAVE_CANDIDATOS, []).filter((x) => x.id !== c.id));
              renderCandidatos();
            },
          }),
        ]),
      ])
    );
  });
}

// ---------- contas ----------
function renderContas() {
  const area = $("config-contas");
  area.innerHTML = "";
  const contas = lerContas();
  const campos = [
    ["nome", "Nome da conta", "input"],
    ["publico", "Público", "input"],
    ["persona", "Persona padrão (quem aparece nos vídeos)", "textarea"],
    ["cenario", "Cenário padrão", "input"],
    ["hashtags", "Hashtags extras", "input"],
    ["fixo", "Texto fixo no vídeo", "input"],
  ];
  ["feminina", "masculina"].forEach((chave) => {
    area.append(
      el("div", { class: "cartao" }, [
        el("h3", { textContent: chave === "feminina" ? "👩 Conta feminina" : "👨 Conta masculina" }),
        ...campos.map(([campo, rotulo, tag]) =>
          el("label", {}, [
            rotulo,
            el(tag, {
              value: contas[chave][campo],
              rows: 2,
              oninput: (e) => {
                const salvas = ler(CHAVE_CONTAS, {});
                salvas[chave] = { ...lerContas()[chave], ...(salvas[chave] || {}), [campo]: e.target.value };
                gravar(CHAVE_CONTAS, salvas);
              },
            }),
          ])
        ),
        el("button", {
          class: "pequeno",
          textContent: "Restaurar padrão",
          onclick: () => {
            const salvas = ler(CHAVE_CONTAS, {});
            delete salvas[chave];
            gravar(CHAVE_CONTAS, salvas);
            renderContas();
          },
        }),
      ])
    );
  });
}

// ---------- configurações ----------
function preencherConfig() {
  const cfg = ler(CHAVE_CONFIG, {});
  $("c-chave").value = cfg.chave || "";
  $("c-modelo").value = cfg.modelo || "gemini-flash-latest";
}

$("btn-salvar-config").addEventListener("click", () => {
  gravar(CHAVE_CONFIG, { chave: $("c-chave").value.trim(), modelo: $("c-modelo").value.trim() || "gemini-flash-latest" });
  status("status-config", "Salvo neste navegador.", "ok");
});

$("btn-testar-config").addEventListener("click", async () => {
  const chave = $("c-chave").value.trim();
  if (!chave) return status("status-config", "Cole a chave primeiro.", "erro");
  status("status-config", "Testando...");
  try {
    await Roteiro.gerarComGemini(chave, $("c-modelo").value.trim(), 'Responda apenas com o JSON {"ok":true}');
    status("status-config", "Funcionou! Lembre de clicar em Salvar.", "ok");
  } catch (e) {
    status("status-config", e.message, "erro");
  }
});

// ---------- início ----------
preencherFormulario();
preencherConfig();
renderItens();
renderCandidatos();
