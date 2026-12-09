// Montagem do vídeo vertical (1080x1920) no navegador.
// Desenha clipes e imagens num <canvas>, coloca os textos por cima,
// mistura o áudio dos clipes com a música e grava tudo com MediaRecorder.

const Montagem = (() => {
  const W = 1080;
  const H = 1920;

  function escolherFormato() {
    const candidatos = [
      "video/mp4;codecs=avc1,mp4a.40.2",
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    if (typeof MediaRecorder === "undefined") return null;
    return candidatos.find((m) => MediaRecorder.isTypeSupported(m)) || null;
  }

  function cobrir(ctx, fonte, sw, sh, zoom = 1) {
    if (!sw || !sh) return;
    const s = Math.max(W / sw, H / sh) * zoom;
    const dw = sw * s;
    const dh = sh * s;
    ctx.drawImage(fonte, (W - dw) / 2, (H - dh) / 2, dw, dh);
  }

  function quebrarLinhas(ctx, texto, larguraMax) {
    const linhas = [];
    String(texto)
      .split("\n")
      .forEach((paragrafo) => {
        let atual = "";
        paragrafo.split(/\s+/).filter(Boolean).forEach((palavra) => {
          const teste = atual ? atual + " " + palavra : palavra;
          if (ctx.measureText(teste).width > larguraMax && atual) {
            linhas.push(atual);
            atual = palavra;
          } else {
            atual = teste;
          }
        });
        if (atual) linhas.push(atual);
      });
    return linhas;
  }

  function desenharTextoPrincipal(ctx, texto, opcoes) {
    if (!texto || !texto.trim()) return;
    const tam = Number(opcoes.tamanho) || 78;
    ctx.save();
    ctx.font = `900 ${tam}px "Arial Black", "Segoe UI Black", "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.lineJoin = "round";
    const linhas = quebrarLinhas(ctx, texto, W - 160);
    const alturaLinha = tam * 1.22;
    const total = linhas.length * alturaLinha;
    let y0;
    if (opcoes.posicao === "topo") y0 = 300;
    else if (opcoes.posicao === "meio") y0 = (H - total) / 2;
    else y0 = H - 520 - total; // acima dos botões do TikTok/Reels
    linhas.forEach((linha, i) => {
      const y = y0 + i * alturaLinha;
      ctx.lineWidth = tam * 0.24;
      ctx.strokeStyle = "rgba(0,0,0,0.95)";
      ctx.strokeText(linha, W / 2, y);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(linha, W / 2, y);
    });
    ctx.restore();
  }

  function desenharTextoFixo(ctx, texto, opcoes) {
    if (!texto || !texto.trim()) return;
    const tam = 46;
    ctx.save();
    ctx.font = `700 ${tam}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const largura = Math.min(ctx.measureText(texto).width + 60, W - 80);
    const altura = tam + 34;
    const y = opcoes.posicao === "topo" ? H - 560 : 190;
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect((W - largura) / 2, y - altura / 2, largura, altura, altura / 2);
    else ctx.rect((W - largura) / 2, y - altura / 2, largura, altura);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(texto, W / 2, y, W - 120);
    ctx.restore();
  }

  // Desenha um quadro completo: fundo, mídia e textos.
  function desenharQuadro(ctx, fonte, sw, sh, texto, opcoes, zoom = 1) {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    if (fonte) cobrir(ctx, fonte, sw, sh, zoom);
    desenharTextoPrincipal(ctx, texto, opcoes);
    desenharTextoFixo(ctx, opcoes.fixo, opcoes);
  }

  function esperarEvento(el, evento, erro = "error") {
    return new Promise((ok, falha) => {
      const sucesso = () => {
        limpar();
        ok();
      };
      const problema = () => {
        limpar();
        falha(new Error("Não consegui abrir um dos arquivos."));
      };
      const limpar = () => {
        el.removeEventListener(evento, sucesso);
        el.removeEventListener(erro, problema);
      };
      el.addEventListener(evento, sucesso);
      el.addEventListener(erro, problema);
    });
  }

  async function carregarVideo(url) {
    const v = document.createElement("video");
    v.preload = "auto";
    v.playsInline = true;
    v.src = url;
    if (v.readyState < 2) await esperarEvento(v, "loadeddata");
    return v;
  }

  async function posicionar(v, tempo) {
    if (Math.abs(v.currentTime - tempo) < 0.01) return;
    const p = esperarEvento(v, "seeked");
    v.currentTime = tempo;
    await p;
  }

  function carregarImagem(url) {
    return new Promise((ok, falha) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = () => falha(new Error("Não consegui abrir uma das imagens."));
      img.src = url;
    });
  }

  function tocarVideo(p, ctx, opcoes, sinal, aoAvancar) {
    return new Promise((ok) => {
      const v = p.el;
      let acabou = false;
      const terminar = () => {
        if (acabou) return;
        acabou = true;
        v.pause();
        v.removeEventListener("ended", terminar);
        ok();
      };
      v.addEventListener("ended", terminar);
      const passo = () => {
        if (acabou) return;
        desenharQuadro(ctx, v, v.videoWidth, v.videoHeight, p.item.texto, opcoes);
        aoAvancar(Math.max(0, v.currentTime - p.ini));
        if (sinal.cancelado || v.currentTime >= p.fim - 0.04) return terminar();
        requestAnimationFrame(passo);
      };
      v.play().then(() => requestAnimationFrame(passo), terminar);
    });
  }

  function mostrarImagem(p, ctx, opcoes, sinal, aoAvancar) {
    return new Promise((ok) => {
      const img = p.el;
      const comeco = performance.now();
      const duracaoMs = p.dur * 1000;
      const passo = () => {
        const t = Math.min(1, (performance.now() - comeco) / duracaoMs);
        desenharQuadro(ctx, img, img.naturalWidth, img.naturalHeight, p.item.texto, opcoes, 1 + 0.08 * t);
        aoAvancar(t * p.dur);
        if (sinal.cancelado || t >= 1) return ok();
        requestAnimationFrame(passo);
      };
      requestAnimationFrame(passo);
    });
  }

  /**
   * itens: [{ tipo: 'video'|'imagem', url, inicio, fim, duracao, texto }]
   * opcoes: { posicao, tamanho, fixo, audioClipe, musicaUrl, volume (0..1) }
   */
  async function renderizar({ itens, opcoes, canvas, aoProgredir, sinal }) {
    const formato = escolherFormato();
    if (!formato) throw new Error("Seu navegador não consegue gravar vídeo. Use o Chrome ou o Edge atualizado.");
    if (!itens.length) throw new Error("Adicione pelo menos um clipe ou imagem.");

    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    const audio = new AudioContext();
    await audio.resume();
    const destino = audio.createMediaStreamDestination();
    const altoFalante = audio.createGain();
    altoFalante.connect(audio.destination);

    // Prepara todos os arquivos antes de começar a gravar, para não ter tela preta entre as cenas.
    const preparados = [];
    for (const item of itens) {
      if (item.tipo === "video") {
        const v = await carregarVideo(item.url);
        const ini = Math.max(0, Math.min(Number(item.inicio) || 0, v.duration - 0.1));
        const fimInformado = Number(item.fim);
        const fim = fimInformado > ini ? Math.min(fimInformado, v.duration) : v.duration;
        if (opcoes.audioClipe) {
          const fonte = audio.createMediaElementSource(v);
          fonte.connect(destino);
          fonte.connect(altoFalante);
        } else {
          v.muted = true;
        }
        await posicionar(v, ini);
        preparados.push({ item, el: v, ini, fim, dur: fim - ini });
      } else {
        const img = await carregarImagem(item.url);
        preparados.push({ item, el: img, dur: Math.max(0.5, Number(item.duracao) || 3) });
      }
    }

    let musica = null;
    if (opcoes.musicaUrl) {
      musica = new Audio(opcoes.musicaUrl);
      musica.loop = true;
      if (musica.readyState < 3) await esperarEvento(musica, "canplay");
      const fonte = audio.createMediaElementSource(musica);
      const ganho = audio.createGain();
      ganho.gain.value = Number(opcoes.volume) || 0;
      fonte.connect(ganho);
      ganho.connect(destino);
      ganho.connect(altoFalante);
    }

    const total = preparados.reduce((s, p) => s + p.dur, 0);
    const streamVideo = canvas.captureStream(30);
    const stream = new MediaStream([...streamVideo.getVideoTracks(), ...destino.stream.getAudioTracks()]);
    const gravador = new MediaRecorder(stream, {
      mimeType: formato,
      videoBitsPerSecond: 8_000_000,
      audioBitsPerSecond: 160_000,
    });
    const pedacos = [];
    gravador.ondataavailable = (e) => e.data && e.data.size && pedacos.push(e.data);
    let erroGravacao = null;
    gravador.onerror = (e) => (erroGravacao = e.error || new Error("Falha na gravação."));
    const parou = new Promise((ok) => (gravador.onstop = ok));

    const primeiro = preparados[0];
    desenharQuadro(
      ctx,
      primeiro.el,
      primeiro.el.videoWidth || primeiro.el.naturalWidth,
      primeiro.el.videoHeight || primeiro.el.naturalHeight,
      primeiro.item.texto,
      opcoes
    );

    gravador.start(1000);
    if (musica) {
      musica.currentTime = 0;
      musica.play().catch(() => {});
    }

    let anterior = 0;
    try {
      for (const p of preparados) {
        if (sinal.cancelado || erroGravacao) break;
        const fazer = p.item.tipo === "video" ? tocarVideo : mostrarImagem;
        await fazer(p, ctx, opcoes, sinal, (t) => aoProgredir && aoProgredir((anterior + t) / total));
        anterior += p.dur;
      }
    } finally {
      if (gravador.state !== "inactive") gravador.stop();
      await parou;
      if (musica) musica.pause();
      preparados.forEach((p) => p.item.tipo === "video" && p.el.pause());
      streamVideo.getTracks().forEach((t) => t.stop());
      audio.close();
    }

    if (erroGravacao) throw erroGravacao;
    if (sinal.cancelado) return null;
    const tipo = formato.split(";")[0];
    return { blob: new Blob(pedacos, { type: tipo }), extensao: tipo === "video/mp4" ? "mp4" : "webm" };
  }

  return { W, H, desenharQuadro, renderizar, escolherFormato };
})();
