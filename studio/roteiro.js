// Geração de roteiro, legenda, hashtags e prompts para o Google Flow.
// Tudo aqui roda no navegador, sem servidor.

const Roteiro = (() => {
  const FORMATOS = {
    achadinho: "Achadinho da Shopee: tom animado de quem encontrou algo útil e barato.",
    problema: "Problema → solução: começa com uma dor do dia a dia e mostra o produto resolvendo.",
    review: "Review sincero: tom honesto, mostrando pontos fortes de forma objetiva.",
    preco: "Foco no preço: destaca que o produto é barato pelo que entrega.",
  };

  const HASHTAGS_CATEGORIA = {
    casa: ["#casa", "#cozinha", "#utilidadesdomesticas", "#casaorganizada"],
    beleza: ["#beleza", "#skincare", "#maquiagem", "#autocuidado"],
    moda: ["#moda", "#lookdodia", "#estilo"],
    eletronicos: ["#tecnologia", "#gadgets", "#eletronicos"],
    infantil: ["#maternidade", "#bebe", "#maedemenino", "#maedemenina"],
    pet: ["#pet", "#cachorro", "#gato", "#petlovers"],
    fitness: ["#fitness", "#saude", "#treino"],
    outros: ["#dicas"],
  };

  // ---------- utilitários ----------
  function formatarPreco(valor) {
    const n = Number(valor);
    if (!n) return "";
    return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function nomeCurto(nome, palavras = 5) {
    if (!nome) return "esse produto";
    const p = nome.trim().split(/\s+/);
    return p.length <= palavras ? nome.trim() : p.slice(0, palavras).join(" ");
  }

  function listaBeneficios(texto) {
    return (texto || "")
      .split(/\n|;/)
      .map((b) => b.replace(/^[-•*✅\s]+/, "").replace(/[.!\s]+$/, "").trim())
      .filter(Boolean);
  }

  function minusculaInicial(t) {
    return t ? t.charAt(0).toLowerCase() + t.slice(1) : t;
  }

  function maiusculaInicial(t) {
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  }

  function encurtar(t, max) {
    if (t.length <= max) return t;
    const corte = t.slice(0, max);
    const espaco = corte.lastIndexOf(" ");
    return (espaco > max * 0.5 ? corte.slice(0, espaco) : corte).trim();
  }

  function contarPalavras(t) {
    return (t || "").trim().split(/\s+/).filter(Boolean).length;
  }

  // ---------- ações visuais padrão ----------
  function acaoPadrao(tipo, temPersona) {
    if (temPersona) {
      return {
        gancho: "segura o produto perto da câmera com expressão de surpresa",
        beneficio: "demonstra o produto em uso, mostrando o detalhe de perto",
        cta: "segura o produto ao lado do rosto, sorri e aponta para baixo",
      }[tipo];
    }
    return {
      gancho: "close do produto sobre a bancada, câmera se aproximando devagar",
      beneficio: "mãos usando o produto, close nos detalhes",
      cta: "produto em destaque no centro, câmera se afastando devagar",
    }[tipo];
  }

  // ---------- roteiro por modelo (sem IA) ----------
  function gerarModelo(p, estilo) {
    const n = Math.max(2, Math.min(5, Number(estilo.numCenas) || 3));
    const temPersona = !!(estilo.persona || "").trim();
    const curto = nomeCurto(p.nome);
    const preco = formatarPreco(p.preco);
    const bens = listaBeneficios(p.beneficios);

    let gancho;
    switch (estilo.formato) {
      case "problema":
        gancho = {
          fala: p.publico
            ? `Para tudo! Isso aqui é perfeito pra ${p.publico.trim()}.`
            : "Para tudo! Isso aqui vai facilitar muito a sua vida.",
          textoTela: "PARA TUDO! 😱",
        };
        break;
      case "review":
        gancho = {
          fala: `Será que ${curto} da Shopee vale a pena? Olha só.`,
          textoTela: "VALE A PENA? 🤔",
        };
        break;
      case "preco":
        gancho = {
          fala: "Você não vai acreditar no preço disso aqui!",
          textoTela: preco ? `SÓ ${preco}! 😱` : "PREÇO ABSURDO 😱",
        };
        break;
      default:
        gancho = {
          fala: "Gente, olha esse achadinho que eu encontrei na Shopee!",
          textoTela: "ACHADINHO DA SHOPEE 🔥",
        };
    }

    const cta =
      estilo.formato === "preco" && preco
        ? { fala: `Tá saindo por ${preco}. O link tá aqui no vídeo!`, textoTela: "🔗 LINK AQUI 👇" }
        : { fala: "Gostou? O link tá aqui no vídeo, aproveita!", textoTela: "🔗 LINK AQUI 👇" };

    const prefixos = ["Olha isso: ", "E mais: ", "E o melhor: ", "Sem contar que "];
    const genericos = [
      "Olha só como é prático no dia a dia.",
      "E dá pra ver o capricho nos detalhes.",
      "É daqueles que você nem sabia que precisava.",
    ];

    const cenas = [{ ...gancho, acao: acaoPadrao("gancho", temPersona) }];
    const meio = n - 2;
    for (let i = 0; i < meio; i++) {
      const b = bens[i];
      cenas.push({
        acao: acaoPadrao("beneficio", temPersona),
        fala: b ? prefixos[i % prefixos.length] + minusculaInicial(b) + "." : genericos[i % genericos.length],
        textoTela: b ? "✅ " + encurtar(b.toUpperCase(), 32) : "✅ SUPER PRÁTICO",
      });
    }

    if (n === 2 && bens[0]) {
      cenas.push({
        acao: acaoPadrao("cta", temPersona),
        fala: `${maiusculaInicial(bens[0])}. O link tá aqui no vídeo!`,
        textoTela: cta.textoTela,
      });
    } else {
      cenas.push({ ...cta, acao: acaoPadrao("cta", temPersona) });
    }

    return { cenas, legenda: gerarLegenda(p), hashtags: gerarHashtags(p) };
  }

  function gerarLegenda(p) {
    const linhas = [`${nomeCurto(p.nome, 6)} 😍`, ""];
    listaBeneficios(p.beneficios)
      .slice(0, 4)
      .forEach((b) => linhas.push(`✅ ${maiusculaInicial(b)}`));
    const preco = formatarPreco(p.preco);
    if (preco) linhas.push(`💰 Por ${preco}`);
    linhas.push("", "🔗 O link tá no vídeo / na bio");
    return linhas.join("\n");
  }

  function gerarHashtags(p) {
    const base = ["#achadinhos", "#shopee", "#achadinhosdashopee", "#comprinhas"];
    const cat = HASHTAGS_CATEGORIA[p.categoria] || [];
    return [...base, ...cat].join(" ");
  }

  // ---------- prompts para o Google Flow ----------
  function promptFlow(p, estilo, cena) {
    const persona = (estilo.persona || "").trim();
    const cenario = (estilo.cenario || "").trim() || "ambiente doméstico bem iluminado, luz natural";
    const produto = (p.nome || "o produto").trim();
    const partes = [
      "Vídeo vertical 9:16, realista, com cara de vídeo caseiro gravado no celular para TikTok e Reels.",
    ];
    if (persona) partes.push(`Personagem: ${persona}.`);
    partes.push(`Cenário: ${cenario}.`);
    partes.push(`Produto: ${produto}.`);
    if (cena.acao) partes.push(`Ação: ${persona ? "a personagem " : ""}${cena.acao.trim().replace(/\.$/, "")}.`);
    if ((cena.fala || "").trim()) {
      partes.push(
        persona
          ? `A personagem olha para a câmera e fala em português do Brasil, com naturalidade e entusiasmo: "${cena.fala.trim()}"`
          : `Narração em off em português do Brasil, voz animada e natural: "${cena.fala.trim()}"`
      );
    }
    partes.push("Sem legendas, sem texto na tela e sem música de fundo.");
    return partes.join(" ");
  }

  function promptCapa(p, estilo) {
    const persona = (estilo.persona || "").trim();
    const cenario = (estilo.cenario || "").trim() || "uma bancada clara e organizada";
    const produto = (p.nome || "o produto").trim();
    return (
      `Foto vertical 9:16, realista, ${produto} em destaque` +
      (persona ? `, segurado por ${persona} sorrindo para a câmera` : "") +
      `, em ${cenario}. Iluminação bonita e suave, cores vivas, estilo foto de produto para redes sociais, sem texto e sem marca d'água.`
    );
  }

  // ---------- pedido para IA (chat gratuito ou Gemini) ----------
  function montarPedido(p, estilo) {
    const n = Math.max(2, Math.min(5, Number(estilo.numCenas) || 3));
    const persona = (estilo.persona || "").trim();
    const bens = listaBeneficios(p.beneficios);
    return `Você é roteirista de vídeos curtos para afiliados da Shopee (TikTok, Reels e Shorts).
Crie um roteiro em português do Brasil para o produto abaixo.

Produto: ${p.nome || "(sem nome)"}
Preço: ${formatarPreco(p.preco) || "(não informado)"}
Benefícios (tirados da página do produto):
${bens.length ? bens.map((b) => "- " + b).join("\n") : "- (não informados)"}
Público: ${p.publico || "(não informado)"}
Formato: ${FORMATOS[estilo.formato] || FORMATOS.achadinho}
Número de cenas: ${n} (cada cena vira um clipe de 8 segundos num gerador de vídeo por IA)
Quem aparece: ${persona ? persona : "ninguém, só o produto e mãos (a fala vira narração em off)"}
Cenário: ${estilo.cenario || "ambiente doméstico bem iluminado"}

Regras:
- A cena 1 é um gancho forte para prender a atenção nos 2 primeiros segundos.
- A última cena chama para o link (por exemplo: "o link tá aqui no vídeo").
- Cada fala tem no máximo 20 palavras (precisa caber em 8 segundos), em linguagem falada e natural.
- Use apenas os benefícios informados. Não invente características, números, garantias ou resultados.
- Não diga que comprou ou usou o produto.
- "acao": o que aparece na imagem, descrito numa frase para um gerador de vídeo.
- "textoTela": texto curto em MAIÚSCULAS para aparecer na tela (até 5 palavras, pode ter 1 emoji).
- "legenda": legenda do post com emojis, até 300 caracteres, sem hashtags.
- "hashtags": de 6 a 10 hashtags numa única string separada por espaços.

Responda SOMENTE com JSON válido, sem comentários e sem texto antes ou depois, exatamente neste formato:
{"cenas":[{"acao":"...","fala":"...","textoTela":"..."}],"legenda":"...","hashtags":"#... #..."}`;
  }

  function lerResposta(texto) {
    if (!texto || !texto.trim()) throw new Error("A resposta está vazia.");
    const inicio = texto.indexOf("{");
    const fim = texto.lastIndexOf("}");
    if (inicio < 0 || fim <= inicio) throw new Error("Não encontrei o JSON na resposta. Peça para a IA responder só com o JSON.");
    let dados;
    try {
      dados = JSON.parse(texto.slice(inicio, fim + 1));
    } catch (e) {
      throw new Error("A resposta não é um JSON válido. Tente gerar de novo.");
    }
    if (!Array.isArray(dados.cenas) || !dados.cenas.length) throw new Error("A resposta não tem cenas.");
    return {
      cenas: dados.cenas.map((c) => ({
        acao: String(c.acao || ""),
        fala: String(c.fala || ""),
        textoTela: String(c.textoTela || c.texto_tela || ""),
      })),
      legenda: String(dados.legenda || ""),
      hashtags: Array.isArray(dados.hashtags) ? dados.hashtags.join(" ") : String(dados.hashtags || ""),
    };
  }

  async function gerarComGemini(chave, modelo, pedido) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      modelo || "gemini-flash-latest"
    )}:generateContent`;
    let r;
    try {
      r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": chave },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: pedido }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.9 },
        }),
      });
    } catch (e) {
      throw new Error("Sem conexão com o Gemini. Verifique sua internet.");
    }
    if (!r.ok) {
      let msg = "";
      try {
        msg = (await r.json()).error?.message || "";
      } catch (_) {}
      if (r.status === 400 && /key/i.test(msg)) throw new Error("Chave do Gemini inválida. Confira em Configurações.");
      if (r.status === 403) throw new Error("A chave não tem permissão. Gere uma nova no AI Studio.");
      if (r.status === 404) throw new Error("Modelo não encontrado. Em Configurações, troque o modelo (ex.: gemini-flash-latest).");
      if (r.status === 429) throw new Error("Limite gratuito do Gemini atingido por agora. Tente mais tarde ou use a opção B.");
      throw new Error(`Erro do Gemini (${r.status}). ${msg}`);
    }
    const d = await r.json();
    const texto = (d.candidates?.[0]?.content?.parts || []).map((x) => x.text || "").join("");
    if (!texto) throw new Error("O Gemini não devolveu texto. Tente de novo.");
    return texto;
  }

  return {
    gerarModelo,
    gerarLegenda,
    gerarHashtags,
    promptFlow,
    promptCapa,
    montarPedido,
    lerResposta,
    gerarComGemini,
    formatarPreco,
    contarPalavras,
  };
})();
