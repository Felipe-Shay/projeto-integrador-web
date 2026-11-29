(() => {
  const palette = {
    navy: '#102849', blue: '#1769e0', cyan: '#11a9c7', mint: '#27b68b',
    gold: '#edb948', coral: '#f56c61', purple: '#8259c8', muted: '#607086',
    line: '#d5e2f1', paper: '#f7fbff', white: '#ffffff', dark: '#071a31'
  };
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  function contextFor(canvas) {
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const baseWidth = Number(canvas.dataset.baseWidth || canvas.getAttribute('width'));
    const baseHeight = Number(canvas.dataset.baseHeight || canvas.getAttribute('height'));
    canvas.dataset.baseWidth = baseWidth; canvas.dataset.baseHeight = baseHeight;
    const renderWidth = Math.max(1, Math.round(rect.width * ratio));
    const renderHeight = Math.max(1, Math.round(renderWidth * baseHeight / baseWidth));
    if (canvas.width !== renderWidth || canvas.height !== renderHeight) {
      canvas.width = renderWidth; canvas.height = renderHeight;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(renderWidth / baseWidth, 0, 0, renderHeight / baseHeight, 0, 0);
    return { ctx, width: baseWidth, height: baseHeight };
  }

  function rounded(ctx, x, y, width, height, radius, fill, stroke = null, lineWidth = 2) {
    ctx.beginPath(); ctx.roundRect(x, y, width, height, radius);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
  }

  function text(ctx, value, x, y, size = 15, color = palette.navy, weight = 700, align = 'left') {
    ctx.fillStyle = color; ctx.font = `${weight} ${size}px Inter, Segoe UI, sans-serif`;
    ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(value, x, y);
  }

  function arrow(ctx, x1, y1, x2, y2, color = palette.blue, dashed = false, width = 3) {
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
    ctx.setLineDash(dashed ? [8, 7] : []); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const angle = Math.atan2(y2 - y1, x2 - x1); ctx.setLineDash([]); ctx.beginPath();
    ctx.moveTo(x2, y2); ctx.lineTo(x2 - 11 * Math.cos(angle - Math.PI / 6), y2 - 11 * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - 11 * Math.cos(angle + Math.PI / 6), y2 - 11 * Math.sin(angle + Math.PI / 6)); ctx.closePath(); ctx.fill(); ctx.restore();
  }

  function signal(ctx, x1, y1, x2, y2, progress, color) {
    const x = x1 + (x2 - x1) * progress; const y = y1 + (y2 - y1) * progress;
    ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 13; ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }

  function pill(ctx, label, x, y, fill = '#e8f1ff', color = palette.blue) {
    ctx.font = `800 12px Inter, Segoe UI, sans-serif`;
    const width = ctx.measureText(label).width + 24;
    rounded(ctx, x, y, width, 29, 15, fill);
    text(ctx, label, x + width / 2, y + 15, 12, color, 800, 'center');
    return width;
  }

  function clear(ctx, width, height) {
    ctx.clearRect(0, 0, width, height); ctx.fillStyle = palette.paper; ctx.fillRect(0, 0, width, height);
  }

  const domCanvas = $('#domTreeCanvas');
  let domStep = 0; let domTimer = null;
  const domCaptions = [
    '<strong>Documento e raiz:</strong> o parser cria o <code>Document</code>, registra o <code>doctype</code> e insere o elemento <code>html</code>. O atributo <code>lang</code> pertence ao elemento; ele não se torna um filho separado.',
    '<strong>Metadados:</strong> <code>head</code>, <code>meta</code> e <code>title</code> viram elementos. “Biblioteca” é um nó Text filho de <code>title</code>.',
    '<strong>Conteúdo:</strong> ao entrar em <code>body</code>, o parser insere <code>main</code> e o mantém na pilha de elementos abertos para receber os próximos filhos.',
    '<strong>Título visível:</strong> <code>h1</code> é um Element; “Livros” é seu nó Text. A tag final encerra o elemento na pilha, mas não cria outro nó.',
    '<strong>Conteúdo misto:</strong> <code>p</code> contém texto antes e depois de <code>strong</code>. Por isso um único parágrafo pode ter vários nós Text intercalados com elementos.',
    '<strong>Atributo e evento futuro:</strong> <code>button</code> recebe o atributo <code>id="abrir"</code>. O id permite localizar o objeto depois, mas não cria automaticamente um comportamento de clique.',
    '<strong>Fim do arquivo:</strong> o token EOF encerra o parsing. A árvore final pode continuar mudando por scripts, ações do usuário, componentes ou respostas de APIs.'
  ];
  const domTokens = [
    'DOCTYPE · StartTag html', 'StartTag head · meta · title', 'StartTag body · main',
    'StartTag h1 · Character', 'StartTag p · strong · Character', 'StartTag button · atributo id', 'EndTag · EOF'
  ];
  const codeLines = [
    { value: '<!doctype html>', stage: 0 },
    { value: '<html lang="pt-BR">', stage: 0 },
    { value: '  <head>', stage: 1 },
    { value: '    <meta charset="UTF-8">', stage: 1 },
    { value: '    <title>Biblioteca</title>', stage: 1 },
    { value: '  </head>', stage: 1 },
    { value: '  <body>', stage: 2 },
    { value: '    <main>', stage: 2 },
    { value: '      <h1>Livros</h1>', stage: 3 },
    { value: '      <p>Escolha um <strong>título</strong>.</p>', stage: 4 },
    { value: '      <button id="abrir">Abrir catálogo</button>', stage: 5 },
    { value: '    </main>', stage: 6 },
    { value: '  </body>', stage: 6 },
    { value: '</html>', stage: 6 }
  ];
  const treeNodes = [
    { id: 'document', label: '#document', x: 850, y: 150, w: 140, stage: 0, type: 'document' },
    { id: 'doctype', label: '<!doctype html>', x: 585, y: 230, w: 150, stage: 0, type: 'doctype', parent: 'document' },
    { id: 'html', label: 'html · lang=pt-BR', x: 900, y: 230, w: 165, stage: 0, type: 'element', parent: 'document' },
    { id: 'head', label: 'head', x: 715, y: 315, w: 105, stage: 1, type: 'element', parent: 'html' },
    { id: 'body', label: 'body', x: 1015, y: 315, w: 105, stage: 2, type: 'element', parent: 'html' },
    { id: 'meta', label: 'meta · charset', x: 610, y: 400, w: 145, stage: 1, type: 'element', parent: 'head' },
    { id: 'title', label: 'title', x: 790, y: 400, w: 105, stage: 1, type: 'element', parent: 'head' },
    { id: 'titleText', label: '#text “Biblioteca”', x: 730, y: 485, w: 150, stage: 1, type: 'text', parent: 'title' },
    { id: 'main', label: 'main', x: 1015, y: 400, w: 105, stage: 2, type: 'element', parent: 'body' },
    { id: 'h1', label: 'h1', x: 850, y: 485, w: 80, stage: 3, type: 'element', parent: 'main' },
    { id: 'p', label: 'p', x: 990, y: 485, w: 70, stage: 4, type: 'element', parent: 'main' },
    { id: 'button', label: 'button · #abrir', x: 1120, y: 485, w: 140, stage: 5, type: 'element', parent: 'main' },
    { id: 'h1Text', label: '#text “Livros”', x: 840, y: 575, w: 120, stage: 3, type: 'text', parent: 'h1' },
    { id: 'pText', label: '#text “Escolha um ”', x: 970, y: 575, w: 135, stage: 4, type: 'text', parent: 'p' },
    { id: 'strong', label: 'strong', x: 995, y: 650, w: 90, stage: 4, type: 'element', parent: 'p' },
    { id: 'dot', label: '#text “.”', x: 1085, y: 575, w: 70, stage: 4, type: 'text', parent: 'p' },
    { id: 'buttonText', label: '#text “Abrir catálogo”', x: 1120, y: 650, w: 150, stage: 5, type: 'text', parent: 'button' },
    { id: 'strongText', label: '#text “título”', x: 995, y: 735, w: 120, stage: 4, type: 'text', parent: 'strong' }
  ];

  function treeNodeStyle(type, active, complete) {
    const map = {
      document: { fill: '#e8f1ff', stroke: palette.blue, color: palette.blue },
      doctype: { fill: '#f1ecfb', stroke: palette.purple, color: palette.purple },
      element: { fill: '#e8f8f2', stroke: palette.mint, color: '#16886f' },
      text: { fill: '#fff7e4', stroke: palette.gold, color: '#8f650f' }
    };
    const style = map[type];
    if (!active && !complete) return { fill: '#f5f7fa', stroke: '#ccd6e2', color: '#8a98aa' };
    return style;
  }

  function drawDomTree() {
    if (!domCanvas) return;
    const { ctx, width, height } = contextFor(domCanvas); clear(ctx, width, height);
    text(ctx, 'HTML RECEBIDO', 42, 43, 13, palette.cyan, 850);
    text(ctx, 'PARSER HTML → ÁRVORE DOM', 825, 43, 16, palette.navy, 850, 'center');
    rounded(ctx, 28, 72, 420, 708, 17, palette.dark, '#294665');
    text(ctx, 'resposta.html', 52, 102, 14, '#d9e8f7', 800);
    pill(ctx, `LINHAS DA ETAPA ${domStep + 1}`, 277, 87, '#173755', '#9be6f3');
    codeLines.forEach((line, index) => {
      const y = 142 + index * 33; const isCurrent = line.stage === domStep; const isFuture = line.stage > domStep;
      if (isCurrent) rounded(ctx, 45, y - 15, 385, 27, 6, 'rgba(17,169,199,.22)', '#2f91a6', 1);
      text(ctx, String(index + 1).padStart(2, '0'), 57, y, 11, isCurrent ? '#7fe4f4' : '#71879f', 700);
      text(ctx, line.value, 86, y, 12.5, isFuture ? '#657990' : (isCurrent ? '#fff' : '#b8cde1'), isCurrent ? 750 : 600);
    });
    rounded(ctx, 48, 635, 380, 120, 12, '#102c49', '#31506e');
    text(ctx, 'PILHA DE ELEMENTOS ABERTOS', 68, 660, 12, '#7fe4f4', 850);
    const stack = [
      ['html'], ['html', 'head'], ['html', 'body', 'main'], ['html', 'body', 'main', 'h1'],
      ['html', 'body', 'main', 'p', 'strong'], ['html', 'body', 'main', 'button'], []
    ][domStep];
    text(ctx, stack.length ? stack.join('  ›  ') : 'vazia · parsing concluído', 68, 700, 14, stack.length ? '#dceaf7' : '#73dfc2', 750);
    text(ctx, stack.length ? 'O último item é o nó atual.' : 'O Document permanece; apenas a pilha foi encerrada.', 68, 729, 12, '#91a9c0', 600);

    rounded(ctx, 485, 72, 155, 50, 12, '#e8f8fb', '#9bdce8'); text(ctx, 'TOKENIZER', 562, 97, 13, '#167c91', 850, 'center');
    arrow(ctx, 648, 97, 683, 97, palette.cyan, false, 3);
    rounded(ctx, 692, 72, 235, 50, 12, '#fff', '#c8d7e8'); text(ctx, domTokens[domStep], 810, 97, 12, palette.navy, 800, 'center');
    arrow(ctx, 935, 97, 970, 97, palette.blue, false, 3);
    rounded(ctx, 980, 72, 180, 50, 12, '#eaf2ff', '#a9c6ed'); text(ctx, 'TREE BUILDER', 1070, 97, 13, palette.blue, 850, 'center');

    const visibleNodes = treeNodes.filter(node => node.stage <= domStep);
    visibleNodes.forEach(node => {
      if (!node.parent) return;
      const parent = treeNodes.find(candidate => candidate.id === node.parent);
      if (!parent || parent.stage > domStep) return;
      const active = node.stage === domStep;
      ctx.save(); ctx.strokeStyle = active ? palette.blue : '#b8c8da'; ctx.lineWidth = active ? 3 : 2;
      ctx.beginPath(); ctx.moveTo(parent.x, parent.y + 22); ctx.lineTo(parent.x, parent.y + 46); ctx.lineTo(node.x, node.y - 24); ctx.lineTo(node.x, node.y - 20); ctx.stroke(); ctx.restore();
    });
    visibleNodes.forEach(node => {
      const active = node.stage === domStep; const style = treeNodeStyle(node.type, active, node.stage < domStep || domStep === 6);
      ctx.save(); if (active) { ctx.shadowColor = style.stroke; ctx.shadowBlur = 13; }
      rounded(ctx, node.x - node.w / 2, node.y - 20, node.w, 42, 11, style.fill, style.stroke, active ? 3 : 2); ctx.restore();
      text(ctx, node.label, node.x, node.y + 1, node.type === 'text' ? 11 : 12, style.color, active ? 850 : 750, 'center');
    });
    if (domStep === 6) pill(ctx, 'DOM PRONTO PARA CONTINUAR MUDANDO', 760, 775, '#e8f8f2', '#16886f');
  }

  function stopDomPlayback() {
    if (domTimer) window.clearInterval(domTimer); domTimer = null;
    const play = $('#playDomBuild'); if (play) play.innerHTML = '<i class="fa-solid fa-play"></i> Construir automaticamente';
  }

  function setDomStep(nextStep) {
    domStep = Math.max(0, Math.min(domCaptions.length - 1, nextStep));
    const caption = $('#domTreeCaption'); const counter = $('#domStepCounter');
    if (caption) caption.innerHTML = domCaptions[domStep];
    if (counter) counter.textContent = `Etapa ${domStep + 1} de ${domCaptions.length}`;
    drawDomTree();
  }

  $('#nextDomStep')?.addEventListener('click', () => { stopDomPlayback(); setDomStep(domStep === domCaptions.length - 1 ? 0 : domStep + 1); });
  $('#resetDomBuild')?.addEventListener('click', () => { stopDomPlayback(); setDomStep(0); });
  $('#playDomBuild')?.addEventListener('click', () => {
    if (domTimer) { stopDomPlayback(); return; }
    if (domStep === domCaptions.length - 1) setDomStep(0);
    $('#playDomBuild').innerHTML = '<i class="fa-solid fa-pause"></i> Pausar construção';
    domTimer = window.setInterval(() => {
      if (domStep >= domCaptions.length - 1) { stopDomPlayback(); return; }
      setDomStep(domStep + 1);
    }, 1850);
  });

  const resourceCanvas = $('#resourceDiscoveryCanvas');
  const resourceButtons = $$('[data-resource-stage]');
  const resourceCaption = $('#resourceDiscoveryCaption');
  let resourceStage = 0; let resourceRaf;
  const resourceCaptions = [
    '<strong>Descoberta:</strong> o parser encontra CSS, script e imagem no HTML. Depois, o CSS pode revelar uma fonte e o JavaScript pode iniciar uma chamada de API.',
    '<strong>Resolução:</strong> cada texto de URL é combinado com a URL base. O resultado é uma URL absoluta; esquema, host e porta determinam a origem.',
    '<strong>Origens:</strong> recursos são associados à origem correspondente. Isso não cria pastas físicas: cria contextos lógicos para segurança, credenciais, cache e conexões.',
    '<strong>Agendamento:</strong> o navegador considera prioridade, cache e conexões reutilizáveis. Em HTTP/2 e HTTP/3, vários fluxos podem compartilhar uma conexão sem precisar terminar na ordem do HTML.',
    '<strong>Consumo:</strong> cada resposta segue para quem a solicitou: CSS alimenta estilos, JavaScript pode executar, imagens são decodificadas e dados de API ficam disponíveis ao programa.'
  ];

  function stageTone(index) {
    if (index === resourceStage) return { fill: '#eaf3ff', stroke: palette.blue, text: palette.blue };
    if (index < resourceStage) return { fill: '#e9f8f3', stroke: palette.mint, text: '#16886f' };
    return { fill: '#ffffff', stroke: '#cbd8e7', text: '#607086' };
  }

  function resourceStep(ctx, x, index, label) {
    const tone = stageTone(index);
    if (index > 0) {
      ctx.save(); ctx.strokeStyle = index <= resourceStage ? palette.mint : '#d2dce8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - 150, 51); ctx.lineTo(x - 34, 51); ctx.stroke(); ctx.restore();
    }
    ctx.save(); if (index === resourceStage) { ctx.shadowColor = 'rgba(23,105,224,.28)'; ctx.shadowBlur = 13; }
    ctx.fillStyle = tone.stroke; ctx.beginPath(); ctx.arc(x, 51, 22, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    text(ctx, String(index + 1), x, 52, 13, '#fff', 850, 'center');
    text(ctx, label, x, 82, 11, tone.text, 800, 'center');
  }

  function resourceNode(ctx, x, y, w, h, title, subtitle, index, icon) {
    const tone = stageTone(index);
    ctx.save(); if (index === resourceStage) { ctx.shadowColor = 'rgba(23,105,224,.2)'; ctx.shadowBlur = 14; }
    rounded(ctx, x, y, w, h, 13, tone.fill, tone.stroke, index === resourceStage ? 3 : 2); ctx.restore();
    rounded(ctx, x + 15, y + 16, 36, 36, 10, tone.stroke);
    text(ctx, icon, x + 33, y + 35, 14, '#fff', 850, 'center');
    text(ctx, title, x + 64, y + 28, 14, palette.navy, 850);
    text(ctx, subtitle, x + 64, y + 51, 11.5, palette.muted, 650);
  }

  function drawOrigin(ctx, x, y, title, subtitle, resources, color, active) {
    ctx.save(); if (active) { ctx.shadowColor = `${color}44`; ctx.shadowBlur = 15; }
    rounded(ctx, x, y, 390, 154, 15, active ? '#fff' : '#f9fbfd', active ? color : '#cad7e5', active ? 3 : 2); ctx.restore();
    rounded(ctx, x, y, 8, 154, 7, color);
    text(ctx, title, x + 24, y + 27, 14, palette.navy, 850);
    text(ctx, subtitle, x + 24, y + 50, 11, palette.muted, 650);
    let cursor = x + 24;
    resources.forEach((resource, index) => {
      const width = pill(ctx, resource, cursor, y + 73 + (index > 1 ? 36 : 0), '#edf4fb', '#315b82');
      cursor += width + 8;
      if (index === 1) cursor = x + 24;
    });
    if (resourceStage >= 3) {
      text(ctx, title.includes('app.') ? '1 conexão · streams CSS + JS' : (title.includes('cdn.') ? '1 conexão · streams imagem + fonte' : 'requisição de dados'), x + 24, y + 137, 10.5, color, 800);
    }
  }

  function drawResourceDiscovery(time = 0) {
    if (!resourceCanvas) return;
    const { ctx, width, height } = contextFor(resourceCanvas); clear(ctx, width, height);
    const progress = reducedMotion ? .68 : (time % 2300) / 2300;
    [['DESCOBRIR', 0], ['RESOLVER URL', 1], ['ORIGENS', 2], ['AGENDAR', 3], ['CONSUMIR', 4]].forEach(([label, index], itemIndex) => resourceStep(ctx, 120 + itemIndex * 240, index, label));

    rounded(ctx, 25, 112, 320, 525, 16, '#fff', '#cad9e8');
    text(ctx, 'QUEM DESCOBRIU?', 48, 140, 13, palette.cyan, 850);
    resourceNode(ctx, 48, 165, 274, 78, 'Parser HTML', '<link>  <script>  <img>', 0, 'H');
    resourceNode(ctx, 48, 258, 274, 78, 'Scanner antecipado', 'antecipa recursos visíveis', 0, 'S');
    resourceNode(ctx, 48, 351, 274, 78, 'Parser CSS', 'url()  @font-face  @import', 0, 'C');
    resourceNode(ctx, 48, 444, 274, 78, 'JavaScript', 'fetch()  import()  DOM', 0, 'J');
    rounded(ctx, 48, 548, 274, 65, 11, '#102849');
    text(ctx, 'initiator', 68, 568, 11, '#7fe4f4', 850);
    text(ctx, 'explica quem iniciou cada busca', 68, 592, 11.5, '#dceaf7', 650);

    rounded(ctx, 390, 112, 330, 525, 16, '#fff', '#cad9e8');
    text(ctx, 'URL + FETCH', 413, 140, 13, palette.blue, 850);
    resourceNode(ctx, 413, 165, 284, 100, 'Resolver endereço', '/assets/app.css  +  base', 1, '1');
    text(ctx, '→ https://app.exemplo.com/assets/app.css', 433, 244, 10.5, resourceStage === 1 ? palette.blue : palette.muted, 750);
    resourceNode(ctx, 413, 286, 284, 112, 'Montar Request', 'destination · mode · credentials', 2, '2');
    text(ctx, 'initiator · referrer · priority', 433, 375, 10.5, palette.muted, 650);
    resourceNode(ctx, 413, 419, 284, 85, 'Cache + políticas', 'cache, CORS, CSP e integridade', 3, '3');
    resourceNode(ctx, 413, 525, 284, 88, 'Scheduler', 'prioridade + conexão disponível', 3, '4');

    drawOrigin(ctx, 770, 112, 'https://app.exemplo.com', 'mesma origem do documento', ['app.css', 'app.js'], palette.blue, resourceStage >= 2);
    drawOrigin(ctx, 770, 282, 'https://cdn.exemplo.com', 'outra origem · conteúdo estático', ['capa.webp', 'interface.woff2'], palette.cyan, resourceStage >= 2);
    drawOrigin(ctx, 770, 452, 'https://api.exemplo.net', 'outra origem · fetch() + CORS', ['GET /livros'], palette.purple, resourceStage >= 2);

    if (resourceStage === 0) {
      [[322, 204, 390, 204], [322, 297, 390, 224], [322, 390, 390, 244], [322, 483, 390, 264]].forEach((segment, index) => {
        arrow(ctx, ...segment, index % 2 ? palette.cyan : palette.blue, false, 2.5);
        signal(ctx, ...segment, (progress + index * .17) % 1, index % 2 ? palette.cyan : palette.blue);
      });
    }
    if (resourceStage === 1) {
      arrow(ctx, 555, 266, 555, 282, palette.blue, false, 3);
      signal(ctx, 555, 166, 555, 265, progress, palette.blue);
    }
    if (resourceStage >= 2) {
      const color = resourceStage === 2 ? palette.blue : palette.mint;
      [[697, 342, 770, 189], [697, 342, 770, 359], [697, 342, 770, 529]].forEach((segment, index) => {
        arrow(ctx, ...segment, color, resourceStage < 2, 2.5);
        if (resourceStage === 2) signal(ctx, ...segment, (progress + index * .22) % 1, [palette.blue, palette.cyan, palette.purple][index]);
      });
    }

    rounded(ctx, 25, 660, 1145, 72, 13, resourceStage === 4 ? '#eaf8f3' : '#f3f7fb', resourceStage === 4 ? palette.mint : '#cad8e6', resourceStage === 4 ? 3 : 2);
    text(ctx, 'DESTINOS DA RESPOSTA', 48, 681, 11.5, resourceStage === 4 ? '#16886f' : palette.muted, 850);
    const consumers = [['CSS → estilos', 270], ['JS → execução', 510], ['imagem/fonte → decode', 760], ['JSON → aplicação', 1025]];
    consumers.forEach(([label, x], index) => {
      rounded(ctx, x - 92, 694, 184, 25, 12, resourceStage === 4 ? '#fff' : '#e8eef5');
      text(ctx, label, x, 707, 10.5, resourceStage === 4 ? palette.navy : '#718297', 800, 'center');
      if (resourceStage === 4) signal(ctx, x - 70, 707, x + 70, 707, (progress + index * .18) % 1, [palette.blue, palette.mint, palette.cyan, palette.purple][index]);
    });
    if (!reducedMotion) resourceRaf = requestAnimationFrame(drawResourceDiscovery);
  }

  function setResourceStage(nextStage) {
    resourceStage = Math.max(0, Math.min(resourceCaptions.length - 1, nextStage));
    resourceButtons.forEach(button => {
      const active = Number(button.dataset.resourceStage) === resourceStage;
      button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active));
    });
    if (resourceCaption) resourceCaption.innerHTML = resourceCaptions[resourceStage];
    if (reducedMotion) drawResourceDiscovery();
  }
  resourceButtons.forEach(button => button.addEventListener('click', () => setResourceStage(Number(button.dataset.resourceStage))));

  const cacheCanvas = $('#browserCacheCanvas');
  const cacheButtons = $$('[data-cache-scenario]');
  const cacheCaption = $('#browserCacheCaption');
  let cacheScenario = 'fresh'; let cacheRaf;
  const cacheCaptions = {
    fresh: '<strong>Cache fresco:</strong> a resposta ainda está dentro do período permitido por <code>Cache-Control</code>. O corpo armazenado pode ser entregue sem consultar o servidor de origem.',
    stale: '<strong>Revalidação:</strong> a entrada está velha, mas possui <code>ETag</code>. O navegador envia <code>If-None-Match</code>; com <code>304 Not Modified</code>, reaproveita o corpo armazenado. Um <code>200</code> traria um corpo novo.',
    miss: '<strong>Cache vazio:</strong> sem resposta compatível, a requisição segue à rede. Uma resposta <code>200</code> reutilizável pode ser armazenada para buscas futuras.',
    serviceworker: '<strong>Service Worker:</strong> o evento <code>fetch</code> permite que a aplicação consulte Cache Storage ou a rede. Cache API e cache HTTP são mecanismos separados, embora possam atuar na mesma navegação.'
  };

  function cacheNode(ctx, x, y, w, h, title, lines, color, active, icon) {
    ctx.save(); if (active) { ctx.shadowColor = `${color}44`; ctx.shadowBlur = 17; }
    rounded(ctx, x, y, w, h, 16, active ? '#fff' : '#f7f9fc', active ? color : '#cbd7e4', active ? 3 : 2); ctx.restore();
    rounded(ctx, x + 18, y + 18, 42, 42, 12, active ? color : '#a8b7c7');
    text(ctx, icon, x + 39, y + 40, 14, '#fff', 850, 'center');
    text(ctx, title, x + 74, y + 31, 14, palette.navy, 850);
    lines.forEach((line, index) => text(ctx, line, x + 22, y + 83 + index * 22, 11.5, palette.muted, index === 0 ? 750 : 650));
  }

  function flowSignal(ctx, segments, progress, color) {
    const scaled = Math.min(.999, progress) * segments.length;
    const index = Math.floor(scaled); const local = scaled - index;
    signal(ctx, ...segments[index], local, color);
  }

  function drawBrowserCache(time = 0) {
    if (!cacheCanvas) return;
    const { ctx, width, height } = contextFor(cacheCanvas); clear(ctx, width, height);
    const progress = reducedMotion ? .62 : (time % 3100) / 3100;
    const swActive = cacheScenario === 'serviceworker';
    const httpActive = !swActive;
    const networkActive = cacheScenario === 'stale' || cacheScenario === 'miss';

    text(ctx, 'UMA REQUISIÇÃO, QUATRO CAMINHOS POSSÍVEIS', 600, 42, 14, palette.blue, 850, 'center');
    pill(ctx, cacheScenario === 'fresh' ? 'HIT FRESCO · SEM REDE' : cacheScenario === 'stale' ? 'STALE · REVALIDAÇÃO' : cacheScenario === 'miss' ? 'MISS · NOVO 200' : 'FETCH EVENT · CACHE API', 485, 68, swActive ? '#eee9fb' : '#e8f1ff', swActive ? palette.purple : palette.blue);

    cacheNode(ctx, 30, 270, 185, 145, 'Request', ['GET /app.a91.js', 'destination: script'], palette.blue, true, '1');
    cacheNode(ctx, 275, 92, 225, 145, 'Service Worker', ['intercepta fetch', 'decide a estratégia'], palette.purple, swActive, 'SW');
    cacheNode(ctx, 275, 315, 225, 172, 'Cache HTTP', [cacheScenario === 'fresh' ? 'entrada fresca ✓' : cacheScenario === 'stale' ? 'entrada expirada' : cacheScenario === 'miss' ? 'nenhuma entrada' : 'mecanismo separado', 'Cache-Control · ETag', 'Vary · partição'], palette.mint, httpActive, 'H');
    cacheNode(ctx, 560, 92, 225, 145, 'Cache API', ['CacheStorage', 'controlado pelo app'], palette.purple, swActive, 'API');
    cacheNode(ctx, 700, 315, 225, 172, 'Rede / origem', [cacheScenario === 'stale' ? 'If-None-Match' : cacheScenario === 'miss' ? 'GET completo' : swActive ? 'fallback opcional' : 'não consultada', cacheScenario === 'stale' ? '304 Not Modified' : cacheScenario === 'miss' ? '200 + corpo novo' : 'servidor ou CDN', 'TLS + HTTP'], palette.coral, networkActive, 'N');
    cacheNode(ctx, 995, 270, 175, 145, 'Consumidor', ['script, CSS,', 'imagem ou fetch()'], palette.cyan, true, '✓');

    const requestToHttp = [215, 342, 275, 390];
    const httpToConsumer = [500, 390, 995, 342];
    const httpToNetwork = [500, 365, 700, 365];
    const networkToHttp = [700, 450, 500, 450];
    const networkToConsumer = [925, 390, 995, 365];
    const requestToSw = [215, 300, 275, 190];
    const swToApi = [500, 165, 560, 165];
    const apiToConsumer = [785, 165, 995, 300];
    const swToHttp = [388, 237, 388, 315];

    if (cacheScenario === 'fresh') {
      arrow(ctx, ...requestToHttp, palette.blue, false, 3); arrow(ctx, ...httpToConsumer, palette.mint, false, 3);
      pill(ctx, 'corpo armazenado', 655, 344, '#e8f8f2', '#16886f');
      flowSignal(ctx, [requestToHttp, httpToConsumer], progress, palette.mint);
    }
    if (cacheScenario === 'stale') {
      arrow(ctx, ...requestToHttp, palette.blue, false, 3); arrow(ctx, ...httpToNetwork, palette.gold, false, 3);
      arrow(ctx, ...networkToHttp, palette.coral, false, 3); arrow(ctx, ...httpToConsumer, palette.mint, false, 3);
      text(ctx, 'If-None-Match: "a91"', 600, 348, 10.5, '#8a650e', 800, 'center');
      text(ctx, '304 · sem corpo', 600, 468, 10.5, '#b74339', 800, 'center');
      flowSignal(ctx, [requestToHttp, httpToNetwork, networkToHttp, httpToConsumer], progress, palette.gold);
    }
    if (cacheScenario === 'miss') {
      arrow(ctx, ...requestToHttp, palette.blue, false, 3); arrow(ctx, ...httpToNetwork, palette.coral, false, 3);
      arrow(ctx, ...networkToHttp, palette.mint, false, 3); arrow(ctx, ...networkToConsumer, palette.cyan, false, 3);
      text(ctx, 'MISS → buscar', 600, 348, 10.5, '#b74339', 800, 'center');
      text(ctx, '200 · guardar se permitido', 600, 468, 10.5, '#16886f', 800, 'center');
      flowSignal(ctx, [requestToHttp, httpToNetwork, networkToHttp, networkToConsumer], progress, palette.coral);
    }
    if (swActive) {
      arrow(ctx, ...requestToSw, palette.purple, false, 3); arrow(ctx, ...swToApi, palette.purple, false, 3);
      arrow(ctx, ...apiToConsumer, palette.cyan, false, 3); arrow(ctx, ...swToHttp, '#a8b7c7', true, 2);
      arrow(ctx, ...httpToNetwork, '#a8b7c7', true, 2);
      text(ctx, 'cache.match(request)', 530, 146, 10.5, palette.purple, 800, 'center');
      text(ctx, 'fetch(request) → pipeline HTTP', 555, 290, 10.5, palette.muted, 750, 'center');
      flowSignal(ctx, [requestToSw, swToApi, apiToConsumer], progress, palette.purple);
    }

    rounded(ctx, 30, 540, 1140, 118, 15, '#102849');
    text(ctx, 'LEITURA CORRETA', 55, 565, 12, '#7fe4f4', 850);
    if (cacheScenario === 'fresh') {
      text(ctx, '0 bytes do corpo atravessam a rede neste atendimento.', 55, 593, 15, '#fff', 800);
      text(ctx, 'A resposta compatível e fresca já está no navegador.', 55, 622, 12.5, '#b9cde3', 650);
    } else if (cacheScenario === 'stale') {
      text(ctx, 'Existe uma ida e volta à rede, mas o 304 normalmente não carrega outro corpo.', 55, 593, 15, '#fff', 800);
      text(ctx, 'O corpo antigo é reutilizado após a origem confirmar que a representação não mudou.', 55, 622, 12.5, '#b9cde3', 650);
    } else if (cacheScenario === 'miss') {
      text(ctx, 'A origem ou a CDN devolve 200 com o conteúdo; a resposta pode alimentar o cache.', 55, 593, 15, '#fff', 800);
      text(ctx, 'A possibilidade de armazenar depende da resposta, do pedido e das regras HTTP.', 55, 622, 12.5, '#b9cde3', 650);
    } else {
      text(ctx, 'O código da aplicação escolhe a estratégia do Cache API.', 55, 593, 15, '#fff', 800);
      text(ctx, 'Isso não elimina o cache HTTP: são camadas diferentes que podem coexistir.', 55, 622, 12.5, '#b9cde3', 650);
    }
    if (!reducedMotion) cacheRaf = requestAnimationFrame(drawBrowserCache);
  }

  function setCacheScenario(nextScenario) {
    if (!(nextScenario in cacheCaptions)) return;
    cacheScenario = nextScenario;
    cacheButtons.forEach(button => {
      const active = button.dataset.cacheScenario === cacheScenario;
      button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active));
    });
    if (cacheCaption) cacheCaption.innerHTML = cacheCaptions[cacheScenario];
    if (reducedMotion) drawBrowserCache();
  }
  cacheButtons.forEach(button => button.addEventListener('click', () => setCacheScenario(button.dataset.cacheScenario)));

  const pipelineCanvas = $('#renderPipelineCanvas');
  const pipelineButtons = $$('[data-render-stage]');
  const pipelineCaption = $('#renderPipelineCaption');
  let pipelineStage = 0; let pipelineRaf;
  const pipelineCaptions = [
    '<strong>DOM:</strong> registra elementos, textos e relações. Ele diz que existe um botão dentro de <code>main</code>, mas ainda não determina seus pixels finais.',
    '<strong>CSSOM e cálculo de estilo:</strong> regras são analisadas, combinadas pela cascata e transformadas em valores computados aplicáveis aos elementos.',
    '<strong>Estrutura estilizada:</strong> o motor decide quais caixas e fragmentos visuais serão produzidos. Um nó com <code>display: none</code> permanece no DOM, mas não gera caixa.',
    '<strong>Layout:</strong> algoritmos de fluxo, flexbox, grid e posicionamento calculam tamanhos e coordenadas usando viewport, conteúdo, fontes e restrições.',
    '<strong>Paint e raster:</strong> o motor cria instruções de desenho para fundos, bordas, texto e imagens; depois essas instruções são rasterizadas em pixels ou tiles.',
    '<strong>Composição:</strong> superfícies rasterizadas são posicionadas e combinadas no quadro final. Algumas animações podem atualizar essa fase sem repetir layout e paint.'
  ];

  function pipelineBox(ctx, x, y, w, h, title, lines, index, icon) {
    const active = index === pipelineStage; const complete = index < pipelineStage;
    const accent = active ? palette.blue : (complete ? palette.mint : '#aab9ca');
    ctx.save(); if (active) { ctx.shadowColor = 'rgba(23,105,224,.28)'; ctx.shadowBlur = 18; }
    rounded(ctx, x, y, w, h, 16, active ? '#eaf3ff' : '#fff', accent, active ? 3 : 2); ctx.restore();
    rounded(ctx, x, y, 8, h, 7, accent);
    ctx.save(); ctx.fillStyle = active ? palette.blue : (complete ? palette.mint : '#e7edf4'); ctx.beginPath(); ctx.arc(x + 34, y + 34, 18, 0, Math.PI * 2); ctx.fill();
    text(ctx, icon, x + 34, y + 35, 14, active || complete ? '#fff' : '#74879b', 850, 'center'); ctx.restore();
    text(ctx, title, x + 62, y + 31, 16, palette.navy, 850);
    lines.forEach((line, lineIndex) => text(ctx, line, x + 24, y + 72 + lineIndex * 23, 12.5, palette.muted, 650));
  }

  function drawPipeline(time = 0) {
    if (!pipelineCanvas) return;
    const { ctx, width, height } = contextFor(pipelineCanvas); clear(ctx, width, height);
    const progress = reducedMotion ? .65 : (time % 1450) / 1450;
    text(ctx, 'ESTRUTURAS DE ENTRADA', 135, 46, 13, palette.cyan, 850, 'center');
    text(ctx, 'FASES VISUAIS DO MOTOR', 740, 46, 13, palette.blue, 850, 'center');
    pipelineBox(ctx, 30, 90, 220, 150, 'DOM', ['elementos + textos', 'relações entre nós'], 0, '1');
    pipelineBox(ctx, 30, 320, 220, 150, 'CSSOM', ['regras + declarações', 'cascata + herança'], 1, '2');
    pipelineBox(ctx, 315, 205, 225, 175, 'Estrutura estilizada', ['estilos computados', 'caixas e fragmentos', 'conteúdo visual'], 2, '3');
    pipelineBox(ctx, 595, 205, 155, 175, 'Layout', ['tamanhos', 'posições', 'quebras'], 3, '4');
    pipelineBox(ctx, 785, 205, 135, 175, 'Paint', ['ordem', 'desenho', 'raster'], 4, '5');
    pipelineBox(ctx, 965, 205, 130, 175, 'Compor', ['tiles', 'camadas', 'quadro'], 5, '6');
    arrow(ctx, 260, 165, 305, 255, pipelineStage >= 2 ? palette.mint : '#bdc9d6', pipelineStage < 2, 3);
    arrow(ctx, 260, 395, 305, 330, pipelineStage >= 2 ? palette.mint : '#bdc9d6', pipelineStage < 2, 3);
    arrow(ctx, 550, 292, 585, 292, pipelineStage >= 3 ? palette.mint : '#bdc9d6', pipelineStage < 3, 3);
    arrow(ctx, 750, 292, 775, 292, pipelineStage >= 4 ? palette.mint : '#bdc9d6', pipelineStage < 4, 3);
    arrow(ctx, 930, 292, 955, 292, pipelineStage >= 5 ? palette.mint : '#bdc9d6', pipelineStage < 5, 3);
    if (pipelineStage === 2) { signal(ctx, 260, 165, 305, 255, progress, palette.blue); signal(ctx, 260, 395, 305, 330, (progress + .35) % 1, palette.cyan); }
    if (pipelineStage === 3) signal(ctx, 550, 292, 585, 292, progress, palette.blue);
    if (pipelineStage === 4) signal(ctx, 750, 292, 775, 292, progress, palette.blue);
    if (pipelineStage === 5) signal(ctx, 930, 292, 955, 292, progress, palette.blue);

    rounded(ctx, 315, 485, 780, 125, 16, '#fff', '#d3dfed');
    text(ctx, 'O QUE CHEGA À TELA', 345, 515, 13, palette.blue, 850);
    rounded(ctx, 345, 540, 720, 45, 9, '#102849');
    rounded(ctx, 365, 551, 150, 23, 6, '#27b68b'); text(ctx, 'Biblioteca', 440, 563, 12, '#fff', 850, 'center');
    rounded(ctx, 535, 551, 340, 23, 6, '#e8f1ff'); text(ctx, 'Escolha um título', 705, 563, 11, palette.navy, 750, 'center');
    rounded(ctx, 895, 551, 145, 23, 6, '#1769e0'); text(ctx, 'Abrir catálogo', 968, 563, 11, '#fff', 800, 'center');
    text(ctx, pipelineStage < 3 ? 'A geometria final ainda não foi calculada.' : 'A prévia resume o resultado; motores reais mantêm estruturas mais detalhadas.', 705, 630, 12.5, palette.muted, 650, 'center');
    if (!reducedMotion) pipelineRaf = requestAnimationFrame(drawPipeline);
  }

  function setPipelineStage(nextStage) {
    pipelineStage = Math.max(0, Math.min(pipelineCaptions.length - 1, nextStage));
    pipelineButtons.forEach(button => {
      const active = Number(button.dataset.renderStage) === pipelineStage;
      button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active));
    });
    if (pipelineCaption) pipelineCaption.innerHTML = pipelineCaptions[pipelineStage];
    if (reducedMotion) drawPipeline();
  }
  pipelineButtons.forEach(button => button.addEventListener('click', () => setPipelineStage(Number(button.dataset.renderStage))));

  const bookList = $('#domBookList'); const snapshot = $('#domSnapshot'); const mutationLog = $('#domMutationLog');
  let nextBook = 3; let observer;
  const initialBooks = ['Redes para a Web', 'HTML sem mistério'];
  function createBook(title) {
    const item = document.createElement('li'); item.dataset.bookId = String(nextBook++); item.textContent = title; return item;
  }
  function updateSnapshot() {
    if (!bookList || !snapshot) return;
    const formatted = bookList.outerHTML.replace(/><li/g, '>\n  <li').replace(/<\/li><\/ul>/, '</li>\n</ul>');
    snapshot.textContent = formatted;
  }
  function setMutationLog(title, detail) {
    if (!mutationLog) return;
    const strong = mutationLog.querySelector('strong'); const span = mutationLog.querySelector('span');
    if (strong) strong.textContent = title; if (span) span.textContent = detail;
  }
  function observeList() {
    if (!bookList || typeof MutationObserver === 'undefined') return;
    observer = new MutationObserver(records => {
      const record = records[records.length - 1]; updateSnapshot();
      if (record.type === 'attributes') setMutationLog('Atributo alterado.', `O atributo ${record.attributeName} mudou em <${record.target.localName}>.`);
      else if (record.addedNodes.length) setMutationLog('Nó adicionado.', `${record.addedNodes.length} filho foi inserido em <${record.target.localName}>.`);
      else if (record.removedNodes.length) setMutationLog('Nó removido.', `${record.removedNodes.length} filho foi removido de <${record.target.localName}>.`);
    });
    observer.observe(bookList, { childList: true, subtree: true, attributes: true });
  }
  function resetBooks() {
    if (!bookList) return;
    observer?.disconnect(); nextBook = 1; bookList.replaceChildren(...initialBooks.map(createBook));
    updateSnapshot(); setMutationLog('Árvore restaurada.', 'A lista voltou aos dois elementos iniciais.'); observeList();
  }
  $$('[data-dom-action]').forEach(button => button.addEventListener('click', () => {
    if (!bookList) return;
    const action = button.dataset.domAction;
    if (action === 'add') bookList.append(createBook(`Novo livro ${nextBook - 2}`));
    if (action === 'toggle') {
      const first = bookList.firstElementChild;
      if (first) first.classList.toggle('is-featured'); else setMutationLog('Nenhum elemento encontrado.', 'Adicione um livro antes de tentar destacá-lo.');
    }
    if (action === 'remove') {
      if (bookList.lastElementChild) bookList.lastElementChild.remove(); else setMutationLog('Lista vazia.', 'Não existe um último filho para remover.');
    }
    if (action === 'reset') resetBooks();
  }));

  if (domCanvas) drawDomTree();
  if (resourceCanvas) { setResourceStage(0); drawResourceDiscovery(); }
  if (cacheCanvas) { setCacheScenario('fresh'); drawBrowserCache(); }
  if (pipelineCanvas) { setPipelineStage(0); drawPipeline(); }
  if (bookList) resetBooks();
  let resizeFrame;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame); resizeFrame = requestAnimationFrame(() => { drawDomTree(); if (reducedMotion) { drawResourceDiscovery(); drawBrowserCache(); drawPipeline(); } });
  });
  window.addEventListener('pagehide', () => { stopDomPlayback(); cancelAnimationFrame(resourceRaf); cancelAnimationFrame(cacheRaf); cancelAnimationFrame(pipelineRaf); observer?.disconnect(); });
})();
