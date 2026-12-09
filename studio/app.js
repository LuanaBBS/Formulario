// Interface do Estúdio de Afiliada: liga as abas, os campos e o armazenamento local.

const CHAVE_ATUAL = "estudio:atual";
const CHAVE_SALVOS = "estudio:salvos";
const CHAVE_CONFIG = "estudio:config";

const $ = (id) => document.getElementById(id);

function novoEstado() {
  return {
    id: null,
    produto: { link: "", nome: "", preco: "", comissao: "", beneficios: "", publico: "", categoria: "casa" },
    estilo: { formato: "achadinho", numCenas: "3", persona: "", cenario: "" },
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

let estado = Object.assign(novoEstado(), ler(CHAVE_ATUAL, {}));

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
  if (nome === "montagem") preencherTextosVazios();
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

// ---------- 2. roteiro ----------
function aplicarRoteiro(r) {
  estado.roteiro = { cenas: r.cenas };
  estado.postagem = { legenda: r.legenda || Roteiro.gerarLegenda(estado.produto), hashtags: r.hashtags || Roteiro.gerarHashtags(estado.produto) };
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
  aplicarRoteiro(Roteiro.gerarModelo(estado.produto, estado.estilo));
  status("status-roteiro", "Roteiro criado! Revise e ajuste as falas abaixo.", "ok");
});

$("btn-copiar-pedido").addEventListener("click", () => {
  if (!produtoPreenchido()) return;
  copiar(Roteiro.montarPedido(estado.produto, estado.estilo), "Pedido copiado! Cole no chat da IA.");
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
    const texto = await Roteiro.gerarComGemini(cfg.chave, cfg.modelo, Roteiro.montarPedido(estado.produto, estado.estilo));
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
  if (!estado.postagem.hashtags) estado.postagem.hashtags = Roteiro.gerarHashtags(estado.produto);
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
function salvarProduto() {
  if (!estado.produto.nome.trim()) return avisar("Dê um nome ao produto antes de salvar.");
  const salvos = ler(CHAVE_SALVOS, []);
  if (!estado.id) estado.id = Date.now().toString(36);
  const registro = { ...JSON.parse(JSON.stringify(estado)), atualizado: new Date().toISOString() };
  const i = salvos.findIndex((s) => s.id === estado.id);
  if (i >= 0) salvos[i] = { ...salvos[i], ...registro };
  else salvos.unshift(registro);
  gravar(CHAVE_SALVOS, salvos);
  salvarAtual();
  avisar("Produto salvo!");
}

$("btn-salvar").addEventListener("click", salvarProduto);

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
          el("b", { textContent: p.nome }),
          el("small", { textContent: `${Roteiro.formatarPreco(p.preco) || "sem preço"} · ganho por venda ${ganho} · ${postado}` }),
        ]),
        el("div", { class: "botoes" }, [
          el("button", {
            class: "pequeno principal",
            textContent: "Abrir",
            onclick: () => {
              estado = Object.assign(novoEstado(), JSON.parse(JSON.stringify(s)));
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
  estado = novoEstado();
  salvarAtual();
  preencherFormulario();
  abrirAba("produto");
});

$("btn-exportar").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(ler(CHAVE_SALVOS, []), null, 2)], { type: "application/json" });
  const a = el("a", { href: URL.createObjectURL(blob), download: `backup-estudio-${new Date().toISOString().slice(0, 10)}.json` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

$("btn-importar").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try {
    const dados = JSON.parse(await f.text());
    if (!Array.isArray(dados)) throw new Error();
    const atuais = ler(CHAVE_SALVOS, []);
    const ids = new Set(atuais.map((s) => s.id));
    gravar(CHAVE_SALVOS, [...atuais, ...dados.filter((d) => d && d.id && d.produto && !ids.has(d.id))]);
    renderSalvos();
    avisar("Backup importado!");
  } catch (_) {
    avisar("Arquivo de backup inválido.");
  }
});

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
