(() => {
  const palette = {
    navy: '#102849', dark: '#071a31', blue: '#1769e0', cyan: '#11a9c7', purple: '#8b5fd3',
    coral: '#f56c61', mint: '#2fbf9f', gold: '#edb948', muted: '#607086', line: '#d5e2f1', paper: '#f8fbff'
  };
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function contextFor(canvas) {
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const baseWidth = Number(canvas.dataset.baseWidth || canvas.getAttribute('width'));
    const baseHeight = Number(canvas.dataset.baseHeight || canvas.getAttribute('height'));
    canvas.dataset.baseWidth = baseWidth;
    canvas.dataset.baseHeight = baseHeight;
    const renderWidth = Math.max(1, Math.round(rect.width * ratio));
    const renderHeight = Math.max(1, Math.round(renderWidth * baseHeight / baseWidth));
    if (canvas.width !== renderWidth || canvas.height !== renderHeight) {
      canvas.width = renderWidth;
      canvas.height = renderHeight;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(renderWidth / baseWidth, 0, 0, renderHeight / baseHeight, 0, 0);
    return { ctx, width: baseWidth, height: baseHeight };
  }

  function rounded(ctx, x, y, width, height, radius = 10) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
  }

  function text(ctx, value, x, y, color = palette.navy, size = 16, align = 'left', weight = 700) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px Inter, system-ui, sans-serif`;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  }

  function wrappedText(ctx, value, x, y, maxWidth, lineHeight, color = palette.muted, size = 11, weight = 600, align = 'left') {
    const words = value.split(' ');
    let line = '';
    let currentY = y;
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px Inter, system-ui, sans-serif`;
    ctx.textAlign = align;
    words.forEach(word => {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && line) {
        ctx.fillText(line, x, currentY);
        line = word;
        currentY += lineHeight;
      } else line = candidate;
    });
    if (line) ctx.fillText(line, x, currentY);
    return currentY;
  }

  function arrow(ctx, x1, y1, x2, y2, color, dashed = false, width = 3) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dashed ? [7, 6] : []);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 11 * Math.cos(angle - Math.PI / 6), y2 - 11 * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - 11 * Math.cos(angle + Math.PI / 6), y2 - 11 * Math.sin(angle + Math.PI / 6));
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function pill(ctx, label, x, y, color, filled = false) {
    ctx.font = '800 10px Inter, system-ui, sans-serif';
    const width = Math.max(74, ctx.measureText(label).width + 28);
    ctx.fillStyle = filled ? color : `${color}18`;
    ctx.strokeStyle = `${color}80`;
    ctx.lineWidth = 1;
    rounded(ctx, x - width / 2, y - 15, width, 30, 15); ctx.fill(); ctx.stroke();
    text(ctx, label, x, y + 4, filled ? '#fff' : color, 9, 'center', 850);
  }

  const pipelineCanvas = document.getElementById('hlsPipelineCanvas');
  const pipelineCaption = document.getElementById('hlsPipelineCaption');
  const pipelineStages = [
    {
      title: 'CAPTURA', subtitle: 'câmera + áudio', artifact: 'sinal original', color: palette.coral,
      caption: '<strong>Captura:</strong> câmeras, microfones ou uma aplicação produzem o sinal original. Ele ainda não está pronto para distribuição HLS.'
    },
    {
      title: 'ENCODER', subtitle: 'comprime e cria versões', artifact: '1080p · 720p · 360p', color: palette.purple,
      caption: '<strong>Codificação:</strong> o encoder comprime áudio e vídeo e cria rendições com diferentes resoluções e bitrates para a adaptação de qualidade.'
    },
    {
      title: 'EMPACOTADOR', subtitle: 'segmenta e descreve', artifact: '.m3u8 + .m4s', color: palette.gold,
      caption: '<strong>Empacotamento:</strong> a linha do tempo é dividida em segmentos. Playlists M3U8 passam a apontar para as versões e para os trechos de mídia.'
    },
    {
      title: 'ORIGEM', subtitle: 'publica os recursos', artifact: 'URLs via HTTPS', color: palette.blue,
      caption: '<strong>Servidor de origem:</strong> playlists e segmentos ficam disponíveis como recursos HTTP. A origem é a fonte autoritativa para a CDN.'
    },
    {
      title: 'CDN', subtitle: 'copia e aproxima', artifact: 'cache na borda', color: palette.cyan,
      caption: '<strong>CDN:</strong> pontos de presença buscam recursos na origem e reutilizam segmentos em cache para espectadores próximos.'
    },
    {
      title: 'PLAYER', subtitle: 'escolhe e reproduz', artifact: 'buffer → tela', color: palette.mint,
      caption: '<strong>Player:</strong> consulta a playlist, estima a rede, escolhe uma versão, baixa segmentos, mantém um buffer e decodifica a mídia.'
    }
  ];
  let pipelineStage = 0;
  let pipelineTimer = null;

  function drawPipelineIcon(ctx, type, x, y, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.5;
    if (type === 0) {
      rounded(ctx, x - 22, y - 14, 34, 28, 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 12, y - 9); ctx.lineTo(x + 27, y - 17); ctx.lineTo(x + 27, y + 17); ctx.lineTo(x + 12, y + 9); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.arc(x - 7, y, 5, 0, Math.PI * 2); ctx.fill();
    } else if (type === 1) {
      [-15, 0, 15].forEach((offset, index) => {
        ctx.beginPath(); ctx.moveTo(x - 24, y + offset); ctx.lineTo(x + 24, y + offset); ctx.stroke();
        ctx.beginPath(); ctx.arc(x + [-8, 12, -2][index], y + offset, 5, 0, Math.PI * 2); ctx.fill();
      });
    } else if (type === 2) {
      [-22, -6, 10].forEach((offset, index) => {
        ctx.fillStyle = `${color}${['ff', 'b0', '75'][index]}`;
        rounded(ctx, x + offset, y - 18, 13, 36, 3); ctx.fill();
      });
      text(ctx, 'm3u8', x, y + 35, color, 8, 'center', 850);
    } else if (type === 3) {
      [-17, 0, 17].forEach(offset => { rounded(ctx, x - 25, y + offset - 6, 50, 12, 3); ctx.stroke(); });
      [-17, 0, 17].forEach(offset => { ctx.beginPath(); ctx.arc(x + 17, y + offset, 2, 0, Math.PI * 2); ctx.fill(); });
    } else if (type === 4) {
      ctx.beginPath();
      ctx.arc(x - 14, y + 4, 16, Math.PI * .75, Math.PI * 1.8);
      ctx.arc(x + 4, y - 9, 20, Math.PI, Math.PI * 1.9);
      ctx.arc(x + 22, y + 5, 14, Math.PI * 1.15, Math.PI * .3);
      ctx.lineTo(x - 22, y + 18); ctx.closePath(); ctx.stroke();
    } else {
      rounded(ctx, x - 29, y - 21, 58, 38, 5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 12, y + 25); ctx.lineTo(x + 12, y + 25); ctx.moveTo(x, y + 17); ctx.lineTo(x, y + 25); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 7, y - 11); ctx.lineTo(x + 10, y); ctx.lineTo(x - 7, y + 11); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawPipelineNode(ctx, stage, index, x, y) {
    const reached = index <= pipelineStage;
    const active = index === pipelineStage;
    ctx.save();
    if (active) { ctx.shadowColor = `${stage.color}55`; ctx.shadowBlur = 22; }
    ctx.fillStyle = reached ? '#fff' : '#edf2f7';
    ctx.strokeStyle = reached ? stage.color : '#becbd9';
    ctx.lineWidth = active ? 3 : 1.5;
    rounded(ctx, x, y, 142, 178, 15); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = reached ? `${stage.color}18` : '#e1e8ef';
    rounded(ctx, x + 40, y + 20, 62, 62, 14); ctx.fill();
    drawPipelineIcon(ctx, index, x + 71, y + 51, reached ? stage.color : '#91a0b0');
    text(ctx, stage.title, x + 71, y + 108, reached ? stage.color : '#8290a0', 10, 'center', 850);
    wrappedText(ctx, stage.subtitle, x + 71, y + 129, 112, 14, palette.muted, 9, 650, 'center');
    pill(ctx, stage.artifact, x + 71, y + 158, reached ? stage.color : '#8794a3', active);
  }

  function drawPipeline() {
    const { ctx, width, height } = contextFor(pipelineCanvas);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = palette.paper; ctx.fillRect(0, 0, width, height);
    text(ctx, 'UMA LIVE, MUITOS RECURSOS HTTP', 48, 42, palette.navy, 14, 'left', 850);
    text(ctx, `ETAPA ${pipelineStage + 1} DE ${pipelineStages.length}`, 1002, 42, pipelineStages[pipelineStage].color, 10, 'right', 850);

    const startX = 48;
    const gap = 29;
    const nodeY = 116;
    pipelineStages.forEach((stage, index) => {
      const x = startX + index * (142 + gap);
      if (index < pipelineStages.length - 1) {
        const reached = index < pipelineStage;
        arrow(ctx, x + 146, nodeY + 89, x + 166, nodeY + 89, reached ? pipelineStages[index + 1].color : '#c7d3df', !reached, reached ? 3 : 2);
      }
      drawPipelineNode(ctx, stage, index, x, nodeY);
    });

    ctx.fillStyle = '#fff'; ctx.strokeStyle = palette.line; ctx.lineWidth = 1;
    rounded(ctx, 48, 340, 954, 208, 15); ctx.fill(); ctx.stroke();
    text(ctx, 'O QUE VIAJA EM CADA TRECHO', 76, 374, palette.navy, 10, 'left', 850);
    const artifacts = [
      { label: 'SINAL', detail: 'quadros + áudio', color: palette.coral },
      { label: 'RENDITIONS', detail: '3 bitrates', color: palette.purple },
      { label: 'PLAYLIST', detail: 'master.m3u8', color: palette.gold },
      { label: 'SEGMENTOS', detail: '241.m4s · 242.m4s', color: palette.blue },
      { label: 'RESPOSTAS HTTP', detail: 'CDN → player', color: palette.cyan },
      { label: 'BUFFER', detail: 'decodifica e toca', color: palette.mint }
    ];
    artifacts.forEach((artifact, index) => {
      const x = 76 + index * 154;
      const reached = index <= pipelineStage;
      ctx.fillStyle = reached ? `${artifact.color}18` : '#f0f3f7';
      ctx.strokeStyle = reached ? `${artifact.color}99` : '#d1dae4';
      rounded(ctx, x, 404, 132, 94, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = reached ? artifact.color : '#a1adba';
      rounded(ctx, x + 14, 421, 104, 27, 7); ctx.fill();
      text(ctx, artifact.label, x + 66, 439, '#fff', 8, 'center', 850);
      wrappedText(ctx, artifact.detail, x + 66, 470, 104, 14, reached ? palette.navy : '#8d99a6', 8.5, 700, 'center');
      if (index < artifacts.length - 1) arrow(ctx, x + 135, 451, x + 151, 451, index < pipelineStage ? artifact.color : '#d0d9e2', false, 1.5);
    });
    text(ctx, 'O espectador não recebe o sinal bruto: recebe arquivos descritos pelas playlists.', 525, 584, palette.muted, 10, 'center', 700);
    pill(ctx, pipelineStage === 5 ? 'PRONTO PARA REPRODUZIR' : 'FLUXO EM CONSTRUÇÃO', 525, 617, pipelineStages[pipelineStage].color, pipelineStage === 5);
  }

  function stopPipeline() {
    if (pipelineTimer) window.clearInterval(pipelineTimer);
    pipelineTimer = null;
  }

  function updatePipelineCaption() {
    pipelineCaption.innerHTML = pipelineStages[pipelineStage].caption;
  }

  function nextPipelineStage() {
    pipelineStage = pipelineStage >= pipelineStages.length - 1 ? 0 : pipelineStage + 1;
    updatePipelineCaption();
    drawPipeline();
  }

  document.getElementById('nextHlsStage').addEventListener('click', () => {
    stopPipeline();
    nextPipelineStage();
  });
  document.getElementById('resetHlsPipeline').addEventListener('click', () => {
    stopPipeline(); pipelineStage = 0; updatePipelineCaption(); drawPipeline();
  });
  document.getElementById('playHlsPipeline').addEventListener('click', () => {
    stopPipeline();
    if (reducedMotion) {
      pipelineStage = pipelineStages.length - 1; updatePipelineCaption(); drawPipeline(); return;
    }
    pipelineStage = 0; updatePipelineCaption(); drawPipeline();
    pipelineTimer = window.setInterval(() => {
      if (pipelineStage >= pipelineStages.length - 1) { stopPipeline(); return; }
      pipelineStage += 1; updatePipelineCaption(); drawPipeline();
    }, 850);
  });

  const abrCanvas = document.getElementById('hlsAbrCanvas');
  const abrCaption = document.getElementById('hlsAbrCaption');
  const networkButtons = [...document.querySelectorAll('[data-hls-network]')];
  const networks = {
    slow: { label: 'REDE LIMITADA', throughput: 1.2, quality: '360p', bitrate: .8, color: palette.coral, buffer: 12 },
    medium: { label: 'REDE MÉDIA', throughput: 3.5, quality: '720p', bitrate: 2.8, color: palette.blue, buffer: 18 },
    fast: { label: 'REDE RÁPIDA', throughput: 8, quality: '1080p', bitrate: 5.8, color: palette.mint, buffer: 24 }
  };
  const qualities = [
    { name: '360p', resolution: '640 × 360', bitrate: .8, color: palette.coral },
    { name: '720p', resolution: '1280 × 720', bitrate: 2.8, color: palette.blue },
    { name: '1080p', resolution: '1920 × 1080', bitrate: 5.8, color: palette.mint }
  ];
  const abrCaptions = {
    slow: '<strong>Rede limitada:</strong> o player seleciona 360p. A prioridade é baixar cada segmento antes de o buffer esvaziar.',
    medium: '<strong>Rede média:</strong> o player escolhe 720p, preserva uma margem de segurança e permanece alguns segmentos atrás da borda ao vivo.',
    fast: '<strong>Rede rápida:</strong> há margem para 1080p. O player ainda observa estabilidade e buffer antes de sustentar a qualidade mais alta.'
  };
  let networkMode = 'medium';
  let sequenceStart = 241;
  let segmentHistory = ['720p', '720p', '720p', '720p', '720p', '720p'];
  let fetchProgress = 1;
  let fetchFrame = null;
  let fetchStart = 0;

  function qualityForName(name) {
    return qualities.find(quality => quality.name === name) || qualities[0];
  }

  function drawQualityRow(ctx, quality, y, selected, available) {
    ctx.fillStyle = selected ? `${quality.color}18` : '#fff';
    ctx.strokeStyle = selected ? quality.color : palette.line;
    ctx.lineWidth = selected ? 2.5 : 1;
    rounded(ctx, 55, y, 585, 74, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = quality.color;
    rounded(ctx, 72, y + 17, 78, 40, 8); ctx.fill();
    text(ctx, quality.name, 111, y + 42, '#fff', 13, 'center', 850);
    text(ctx, quality.resolution, 172, y + 28, palette.navy, 10, 'left', 800);
    text(ctx, `${quality.bitrate.toFixed(1).replace('.', ',')} Mb/s`, 172, y + 49, palette.muted, 9, 'left', 650);
    const meterX = 288;
    const meterWidth = 240;
    ctx.fillStyle = '#e5ebf2'; rounded(ctx, meterX, y + 27, meterWidth, 18, 9); ctx.fill();
    ctx.fillStyle = available ? quality.color : '#c5ced8';
    rounded(ctx, meterX, y + 27, Math.min(meterWidth, quality.bitrate / 8 * meterWidth), 18, 9); ctx.fill();
    ctx.strokeStyle = palette.navy; ctx.lineWidth = 2;
    const capacityX = meterX + Math.min(1, networks[networkMode].throughput / 8) * meterWidth;
    ctx.beginPath(); ctx.moveTo(capacityX, y + 20); ctx.lineTo(capacityX, y + 52); ctx.stroke();
    text(ctx, available ? 'cabe na rede' : 'acima da margem', 615, y + 42, available ? quality.color : '#8995a3', 8.5, 'right', 800);
  }

  function drawPlayerPanel(ctx, network) {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = network.color; ctx.lineWidth = 2.5;
    rounded(ctx, 695, 84, 310, 276, 16); ctx.fill(); ctx.stroke();
    text(ctx, 'PLAYER HLS', 720, 113, network.color, 10, 'left', 850);
    pill(ctx, network.quality, 948, 107, network.color, true);
    ctx.fillStyle = palette.dark; rounded(ctx, 720, 135, 260, 140, 10); ctx.fill();
    ctx.fillStyle = '#163c62'; rounded(ctx, 735, 151, 230, 108, 7); ctx.fill();
    ctx.fillStyle = '#7ed7e8';
    ctx.beginPath(); ctx.arc(780, 185, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a789c';
    ctx.beginPath(); ctx.moveTo(735, 246); ctx.lineTo(810, 190); ctx.lineTo(857, 227); ctx.lineTo(900, 183); ctx.lineTo(965, 246); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.globalAlpha = .9;
    ctx.beginPath(); ctx.moveTo(838, 184); ctx.lineTo(873, 205); ctx.lineTo(838, 226); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    text(ctx, `vazão estimada: ${network.throughput.toFixed(1).replace('.', ',')} Mb/s`, 720, 304, palette.muted, 9, 'left', 700);
    text(ctx, `versão escolhida: ${network.quality} · ${network.bitrate.toFixed(1).replace('.', ',')} Mb/s`, 720, 326, network.color, 9, 'left', 850);
    const safety = Math.max(0, network.throughput - network.bitrate);
    text(ctx, `margem estimada: ${safety.toFixed(1).replace('.', ',')} Mb/s`, 720, 347, palette.muted, 9, 'left', 700);
  }

  function drawLiveWindow(ctx, network) {
    text(ctx, 'JANELA DA PLAYLIST AO VIVO', 55, 409, palette.navy, 11, 'left', 850);
    text(ctx, 'segmentos antigos saem ←', 55, 432, palette.muted, 9, 'left', 650);
    text(ctx, 'novos segmentos entram →', 995, 432, palette.muted, 9, 'right', 650);
    const startX = 55;
    const gap = 10;
    const segmentWidth = 145;
    segmentHistory.forEach((qualityName, index) => {
      const quality = qualityForName(qualityName);
      const x = startX + index * (segmentWidth + gap);
      const isLiveEdge = index === segmentHistory.length - 1;
      ctx.fillStyle = isLiveEdge ? `${quality.color}22` : '#fff';
      ctx.strokeStyle = isLiveEdge ? quality.color : palette.line;
      ctx.lineWidth = isLiveEdge ? 2.5 : 1;
      rounded(ctx, x, 454, segmentWidth, 82, 11); ctx.fill(); ctx.stroke();
      text(ctx, `#${sequenceStart + index}`, x + 15, 480, palette.navy, 10, 'left', 850);
      pill(ctx, qualityName, x + segmentWidth - 37, 476, quality.color, false);
      ctx.fillStyle = `${quality.color}22`; rounded(ctx, x + 15, 500, segmentWidth - 30, 18, 6); ctx.fill();
      ctx.fillStyle = quality.color; rounded(ctx, x + 15, 500, (segmentWidth - 30) * .84, 18, 6); ctx.fill();
      text(ctx, '6 s de mídia', x + segmentWidth / 2, 530, palette.muted, 8, 'center', 650);
    });
    const playheadIndex = 3;
    const playheadX = startX + playheadIndex * (segmentWidth + gap) + segmentWidth / 2;
    ctx.fillStyle = palette.navy;
    ctx.beginPath(); ctx.moveTo(playheadX - 8, 546); ctx.lineTo(playheadX + 8, 546); ctx.lineTo(playheadX, 557); ctx.closePath(); ctx.fill();
    text(ctx, 'REPRODUZINDO', playheadX, 575, palette.navy, 8, 'center', 850);
    const edgeX = startX + 5 * (segmentWidth + gap) + segmentWidth / 2;
    ctx.strokeStyle = palette.coral; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(edgeX, 445); ctx.lineTo(edgeX, 548); ctx.stroke(); ctx.setLineDash([]);
    text(ctx, 'LIVE EDGE', edgeX, 575, palette.coral, 8, 'center', 850);

    ctx.fillStyle = '#e7edf4'; rounded(ctx, 55, 604, 950, 22, 11); ctx.fill();
    const bufferWidth = Math.min(950, network.buffer / 30 * 950);
    ctx.fillStyle = network.color; rounded(ctx, 55, 604, bufferWidth, 22, 11); ctx.fill();
    text(ctx, `BUFFER APROXIMADO · ${network.buffer} s`, 525, 620, bufferWidth > 530 ? '#fff' : palette.navy, 9, 'center', 850);
  }

  function drawAbr() {
    const { ctx, width, height } = contextFor(abrCanvas);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = palette.paper; ctx.fillRect(0, 0, width, height);
    const network = networks[networkMode];
    text(ctx, 'QUALIDADE ADAPTATIVA', 55, 40, palette.navy, 14, 'left', 850);
    pill(ctx, `${network.label} · ${network.throughput.toFixed(1).replace('.', ',')} Mb/s`, 860, 34, network.color, true);
    text(ctx, 'VERSÕES ANUNCIADAS NA PLAYLIST', 55, 70, palette.muted, 9, 'left', 800);
    qualities.forEach((quality, index) => {
      const selected = quality.name === network.quality;
      const available = quality.bitrate <= network.throughput * .86;
      drawQualityRow(ctx, quality, 86 + index * 88, selected, available);
    });
    drawPlayerPanel(ctx, network);
    drawLiveWindow(ctx, network);

    if (fetchProgress < 1) {
      const x = 650 + (870 - 650) * fetchProgress;
      const y = 389 - Math.sin(fetchProgress * Math.PI) * 34;
      ctx.save(); ctx.shadowColor = network.color; ctx.shadowBlur = 12;
      ctx.fillStyle = network.color; rounded(ctx, x - 25, y - 14, 50, 28, 7); ctx.fill(); ctx.shadowBlur = 0;
      text(ctx, network.quality, x, y + 4, '#fff', 8, 'center', 850); ctx.restore();
    }
  }

  function selectNetwork(mode) {
    networkMode = mode;
    networkButtons.forEach(button => button.classList.toggle('active', button.dataset.hlsNetwork === mode));
    abrCaption.innerHTML = abrCaptions[mode];
    drawAbr();
  }

  function finishFetch() {
    sequenceStart += 1;
    segmentHistory.shift();
    segmentHistory.push(networks[networkMode].quality);
    fetchProgress = 1;
    drawAbr();
  }

  function animateFetch(now) {
    fetchProgress = Math.min(1, (now - fetchStart) / 950);
    drawAbr();
    if (fetchProgress < 1) fetchFrame = requestAnimationFrame(animateFetch);
    else { fetchFrame = null; finishFetch(); }
  }

  networkButtons.forEach(button => button.addEventListener('click', () => selectNetwork(button.dataset.hlsNetwork)));
  document.getElementById('fetchHlsSegment').addEventListener('click', () => {
    if (fetchFrame) cancelAnimationFrame(fetchFrame);
    if (reducedMotion) { finishFetch(); return; }
    fetchProgress = 0;
    fetchStart = performance.now();
    fetchFrame = requestAnimationFrame(animateFetch);
  });

  document.getElementById('revealHlsAnswer').addEventListener('click', event => {
    const answer = document.getElementById('hlsAnswer');
    const visible = answer.classList.toggle('is-visible');
    event.currentTarget.textContent = visible ? 'Ocultar raciocínio' : 'Ver raciocínio';
  });

  function drawAll() {
    drawPipeline();
    drawAbr();
  }

  window.addEventListener('resize', drawAll);
  updatePipelineCaption();
  drawAll();
})();
