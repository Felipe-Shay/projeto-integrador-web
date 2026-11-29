(() => {
  const palette = {
    navy: '#102849', blue: '#1769e0', cyan: '#11a9c7', purple: '#8b5fd3', coral: '#f56c61',
    muted: '#607086', line: '#d5e2f1', paper: '#f8fbff', gold: '#edb948', mint: '#2fbf9f', dark: '#071a31'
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

  function wrappedText(ctx, value, x, y, maxWidth, lineHeight, color = palette.muted, size = 13, weight = 600) {
    const words = value.split(' ');
    let line = '';
    let currentY = y;
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'left';
    words.forEach(word => {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, currentY);
        line = word;
        currentY += lineHeight;
      } else line = test;
    });
    if (line) ctx.fillText(line, x, currentY);
    return currentY;
  }

  function arrow(ctx, x1, y1, x2, y2, color, dashed = false, width = 3) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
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

  function drawHttpNode(ctx, x, y, width, height, title, subtitle, color, active, type) {
    ctx.fillStyle = active ? '#fff' : '#eef3f9';
    ctx.strokeStyle = active ? color : palette.line;
    ctx.lineWidth = active ? 3 : 1;
    rounded(ctx, x, y, width, height, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = active ? `${color}1f` : '#e3eaf3';
    rounded(ctx, x + 18, y + 18, 48, 48, 12); ctx.fill();
    ctx.strokeStyle = active ? color : '#91a1b5'; ctx.lineWidth = 3;
    if (type === 'browser') {
      rounded(ctx, x + 27, y + 28, 30, 23, 3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 29, y + 35); ctx.lineTo(x + 55, y + 35); ctx.stroke();
    } else if (type === 'proxy') {
      ctx.beginPath(); ctx.arc(x + 42, y + 42, 15, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 27, y + 42); ctx.lineTo(x + 57, y + 42); ctx.moveTo(x + 42, y + 27); ctx.lineTo(x + 42, y + 57); ctx.stroke();
    } else {
      [0, 1, 2].forEach(index => { rounded(ctx, x + 27, y + 28 + index * 9, 30, 7, 2); ctx.stroke(); });
    }
    text(ctx, title, x + 82, y + 39, active ? color : palette.navy, 15, 'left', 850);
    text(ctx, subtitle, x + 82, y + 62, palette.muted, 11, 'left', 600);
    text(ctx, active ? 'ATIVO NESTA ETAPA' : 'AGUARDANDO', x + width / 2, y + height - 17, active ? color : '#9aa8b8', 9, 'center', 800);
  }

  const httpFlowCanvas = document.getElementById('httpFlowCanvas');
  const httpFlowCaption = document.getElementById('httpFlowCaption');
  const httpFlowDescriptions = [
    '<strong>Início:</strong> o usuário informa uma URL. Antes da mensagem HTTP, o navegador ainda precisa localizar o endereço do servidor e estabelecer uma comunicação adequada à versão negociada.',
    '<strong>Requisição criada:</strong> o navegador combina método, alvo, headers e, quando necessário, um corpo. O fragmento da URL permanece somente no cliente.',
    '<strong>Intermediário:</strong> uma CDN ou proxy pode responder usando cache, aplicar políticas ou encaminhar a requisição para o servidor de origem.',
    '<strong>Processamento:</strong> o servidor interpreta a intenção, executa a lógica necessária e escolhe uma representação para a resposta.',
    '<strong>Resposta iniciada:</strong> status, headers e corpo retornam pelo caminho. O intermediário pode armazenar uma resposta quando as regras de cache permitem.',
    '<strong>Resposta recebida:</strong> o navegador interpreta status e headers antes de consumir o corpo; uma resposta sem corpo também pode ser válida.',
    '<strong>Novas dependências:</strong> o HTML referencia outros recursos. CSS, JavaScript, imagens e fontes geram novas trocas HTTP, muitas delas concorrentes.'
  ];
  let httpFlowStep = 0;
  let httpFlowTimer = null;

  function drawMessagePanel(ctx, step) {
    const panels = [
      { title: 'URL INFORMADA', color: palette.blue, lines: ['https://loja.exemplo.com/produtos/42?moeda=BRL#detalhes', 'esquema · host · caminho · query · fragmento'] },
      { title: 'REQUISIÇÃO', color: palette.cyan, lines: ['GET /produtos/42?moeda=BRL', 'Host: loja.exemplo.com  ·  Accept: text/html'] },
      { title: 'DECISÃO DO INTERMEDIÁRIO', color: palette.purple, lines: ['Cache disponível e válido?', 'não → encaminhar para a origem'] },
      { title: 'APLICAÇÃO NO SERVIDOR', color: palette.gold, lines: ['rota → autenticação → regra de negócio → dados', 'produzir HTML com o produto solicitado'] },
      { title: 'RESPOSTA', color: palette.coral, lines: ['HTTP 200  ·  Content-Type: text/html', 'Cache-Control: max-age=60  ·  corpo HTML'] },
      { title: 'CONSUMO DA RESPOSTA', color: palette.mint, lines: ['status e headers orientam o navegador', 'o corpo é entregue ao parser apropriado'] },
      { title: 'GRAFO DE RECURSOS', color: palette.blue, lines: ['HTML → CSS + JavaScript + imagens + fontes', 'cada dependência pode iniciar outra requisição'] }
    ];
    const panel = panels[step];
    ctx.fillStyle = '#fff'; ctx.strokeStyle = panel.color; ctx.lineWidth = 2;
    rounded(ctx, 65, 354, 920, 190, 16); ctx.fill(); ctx.stroke();
    text(ctx, panel.title, 96, 390, panel.color, 12, 'left', 850);
    text(ctx, panel.lines[0], 96, 428, palette.navy, 16, 'left', 800);
    text(ctx, panel.lines[1], 96, 457, palette.muted, 12, 'left', 650);

    if (step === 6) {
      const resources = [
        { label: 'HTML', color: palette.blue }, { label: 'CSS', color: palette.cyan },
        { label: 'JS', color: palette.gold }, { label: 'IMG', color: palette.purple }, { label: 'FONT', color: palette.coral }
      ];
      resources.forEach((resource, index) => {
        const x = 96 + index * 150;
        ctx.fillStyle = `${resource.color}18`; ctx.strokeStyle = resource.color; ctx.lineWidth = 1;
        rounded(ctx, x, 485, 125, 34, 8); ctx.fill(); ctx.stroke();
        text(ctx, resource.label, x + 62.5, 507, resource.color, 11, 'center', 850);
      });
    } else {
      ctx.fillStyle = `${panel.color}16`; rounded(ctx, 96, 482, 520, 36, 8); ctx.fill();
      text(ctx, step < 3 ? 'CLIENTE EXPRESSA UMA INTENÇÃO' : step < 5 ? 'SERVIDOR PRODUZ UM RESULTADO' : 'CLIENTE INTERPRETA O RESULTADO', 356, 505, panel.color, 11, 'center', 850);
    }
  }

  function drawHttpFlow() {
    const { ctx, width, height } = contextFor(httpFlowCanvas);
    ctx.clearRect(0, 0, width, height); ctx.fillStyle = palette.paper; ctx.fillRect(0, 0, width, height);
    text(ctx, 'UMA TROCA HTTP ATRAVÉS DA INFRAESTRUTURA', 55, 43, palette.navy, 14, 'left', 850);
    text(ctx, `ETAPA ${httpFlowStep} DE 6`, 995, 43, palette.muted, 11, 'right', 750);

    drawHttpNode(ctx, 55, 92, 250, 132, 'Navegador', 'cliente / user agent', palette.blue, httpFlowStep === 0 || httpFlowStep === 1 || httpFlowStep >= 5, 'browser');
    drawHttpNode(ctx, 400, 92, 250, 132, 'Proxy ou CDN', 'intermediário opcional', palette.purple, httpFlowStep === 2 || httpFlowStep === 4, 'proxy');
    drawHttpNode(ctx, 745, 92, 250, 132, 'Servidor de origem', 'Web server + aplicação', palette.coral, httpFlowStep === 3 || httpFlowStep === 4, 'server');

    const requestOneActive = httpFlowStep === 1;
    const requestTwoActive = httpFlowStep === 2;
    const responseOneActive = httpFlowStep === 4;
    const responseTwoActive = httpFlowStep === 5;
    arrow(ctx, 305, 127, 400, 127, requestOneActive ? palette.cyan : palette.line, false, requestOneActive ? 4 : 2);
    arrow(ctx, 650, 127, 745, 127, requestTwoActive ? palette.cyan : palette.line, false, requestTwoActive ? 4 : 2);
    arrow(ctx, 745, 194, 650, 194, responseOneActive ? palette.mint : palette.line, false, responseOneActive ? 4 : 2);
    arrow(ctx, 400, 194, 305, 194, responseTwoActive ? palette.mint : palette.line, false, responseTwoActive ? 4 : 2);
    text(ctx, 'REQUISIÇÃO', 525, 119, requestOneActive || requestTwoActive ? palette.cyan : '#94a4b8', 10, 'center', 850);
    text(ctx, 'RESPOSTA', 525, 216, responseOneActive || responseTwoActive ? palette.mint : '#94a4b8', 10, 'center', 850);

    ctx.fillStyle = '#edf3fa'; rounded(ctx, 145, 267, 760, 45, 22); ctx.fill();
    const phases = ['URL', 'REQ.', 'PROXY', 'SERVIDOR', 'RESP.', 'CLIENTE', 'RECURSOS'];
    phases.forEach((phase, index) => {
      const x = 178 + index * 112;
      ctx.fillStyle = index <= httpFlowStep ? (index === httpFlowStep ? palette.blue : '#8eb8ef') : '#cbd7e5';
      ctx.beginPath(); ctx.arc(x, 289, index === httpFlowStep ? 9 : 6, 0, Math.PI * 2); ctx.fill();
      text(ctx, phase, x, 335, index === httpFlowStep ? palette.blue : palette.muted, 9, 'center', index === httpFlowStep ? 850 : 650);
    });
    drawMessagePanel(ctx, httpFlowStep);
    text(ctx, 'DNS e os detalhes do transporte foram condensados para destacar o papel do HTTP.', 525, 583, palette.muted, 10, 'center', 600);
  }

  function setHttpFlowStep(step) {
    httpFlowStep = Math.max(0, Math.min(6, step));
    httpFlowCaption.innerHTML = httpFlowDescriptions[httpFlowStep];
    drawHttpFlow();
  }

  document.getElementById('nextHttpStep').addEventListener('click', () => setHttpFlowStep(httpFlowStep === 6 ? 0 : httpFlowStep + 1));
  document.getElementById('resetHttpFlow').addEventListener('click', () => { clearInterval(httpFlowTimer); setHttpFlowStep(0); });
  document.getElementById('playHttpFlow').addEventListener('click', () => {
    clearInterval(httpFlowTimer); setHttpFlowStep(0);
    if (reducedMotion) { setHttpFlowStep(6); return; }
    httpFlowTimer = setInterval(() => {
      if (httpFlowStep >= 6) { clearInterval(httpFlowTimer); return; }
      setHttpFlowStep(httpFlowStep + 1);
    }, 850);
  });

  const tlsCanvas = document.getElementById('tlsCanvas');
  const tlsCaption = document.getElementById('tlsCaption');
  const tlsModeButtons = [...document.querySelectorAll('[data-tls-mode]')];
  const tlsDescriptions = [
    '<strong>HTTPS · preparação:</strong> antes de enviar a requisição, cliente e servidor precisam negociar parâmetros, autenticar o servidor e estabelecer chaves de sessão.',
    '<strong>ClientHello:</strong> o cliente anuncia capacidades e envia material para acordo de chaves. A mensagem ainda não é a requisição HTTP.',
    '<strong>Servidor autenticado:</strong> o servidor escolhe parâmetros, envia sua contribuição para as chaves e apresenta a cadeia de certificados.',
    '<strong>Validação e chaves:</strong> o cliente verifica nome, validade, assinaturas e confiança. Os dois lados derivam chaves; a chave de sessão não é simplesmente enviada pela rede.',
    '<strong>HTTP protegido:</strong> métodos, headers, corpos e status viajam como dados de aplicação criptografados e autenticados.'
  ];
  let tlsMode = 'https';
  let tlsStep = 0;
  let tlsTimer = null;

  function tlsParticipant(ctx, x, title, subtitle, color, type) {
    ctx.fillStyle = 'rgba(12, 39, 70, .92)'; ctx.strokeStyle = color; ctx.lineWidth = 2;
    rounded(ctx, x - 80, 37, 160, 82, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = `${color}2a`; ctx.beginPath(); ctx.arc(x, 68, 18, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    if (type === 'client') { rounded(ctx, x - 11, 59, 22, 16, 2); ctx.stroke(); }
    else if (type === 'observer') { ctx.beginPath(); ctx.arc(x, 67, 8, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(x, 67, 15, Math.PI, 0); ctx.stroke(); }
    else { rounded(ctx, x - 11, 57, 22, 7, 2); ctx.stroke(); rounded(ctx, x - 11, 70, 22, 7, 2); ctx.stroke(); }
    text(ctx, title, x, 96, '#f1f7ff', 12, 'center', 850);
    text(ctx, subtitle, x, 112, '#8ea9c5', 9, 'center', 650);
    ctx.strokeStyle = 'rgba(146, 177, 207, .34)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.moveTo(x, 119); ctx.lineTo(x, 594); ctx.stroke(); ctx.setLineDash([]);
  }

  function tlsMessage(ctx, fromX, toX, y, title, subtitle, color, active, encrypted = false) {
    const shownColor = active ? color : 'rgba(133, 162, 191, .25)';
    arrow(ctx, fromX, y, toX, y, shownColor, !active, active ? 3 : 1.5);
    const centerX = (fromX + toX) / 2;
    ctx.fillStyle = active ? 'rgba(7, 26, 49, .96)' : 'rgba(14, 38, 65, .72)';
    ctx.strokeStyle = shownColor; ctx.lineWidth = 1;
    rounded(ctx, centerX - 120, y - 31, 240, 48, 10); ctx.fill(); ctx.stroke();
    text(ctx, encrypted ? `▣  ${title}` : title, centerX, y - 10, active ? color : '#71869d', 11, 'center', 850);
    text(ctx, subtitle, centerX, y + 7, active ? '#adc1d5' : '#61758c', 9, 'center', 600);
  }

  function drawTls() {
    const { ctx, width, height } = contextFor(tlsCanvas);
    ctx.clearRect(0, 0, width, height);
    const background = ctx.createLinearGradient(0, 0, width, height); background.addColorStop(0, '#06162c'); background.addColorStop(1, '#102f50');
    ctx.fillStyle = background; ctx.fillRect(0, 0, width, height);
    for (let index = 0; index < 50; index += 1) {
      ctx.fillStyle = `rgba(205, 230, 249, ${index % 7 === 0 ? .18 : .08})`;
      ctx.beginPath(); ctx.arc((index * 97 + 30) % width, (index * 61 + 23) % height, index % 7 === 0 ? 1.5 : .7, 0, Math.PI * 2); ctx.fill();
    }
    tlsParticipant(ctx, 145, 'Cliente', 'navegador', palette.cyan, 'client');
    tlsParticipant(ctx, 525, 'Observador no caminho', 'rede / intermediário', tlsMode === 'http' ? palette.coral : palette.gold, 'observer');
    tlsParticipant(ctx, 905, 'Servidor', 'loja.exemplo.com', palette.mint, 'server');

    if (tlsMode === 'http') {
      tlsMessage(ctx, 145, 905, 230, 'GET /conta HTTP/1.1', 'Cookie: sessao=abc123', palette.coral, true, false);
      tlsMessage(ctx, 905, 145, 405, 'HTTP/1.1 200 OK', '{"saldo": 1250.00}', palette.coral, true, false);
      ctx.fillStyle = 'rgba(245, 108, 97, .14)'; ctx.strokeStyle = palette.coral; ctx.lineWidth = 2;
      rounded(ctx, 338, 492, 374, 80, 14); ctx.fill(); ctx.stroke();
      text(ctx, 'CONTEÚDO LEGÍVEL E SEM INTEGRIDADE HTTP', 525, 522, '#ff9188', 12, 'center', 850);
      text(ctx, 'O protocolo simples não detecta leitura ou alteração no caminho.', 525, 548, '#c5d3e2', 10, 'center', 650);
      text(ctx, 'HTTP ABERTO', 525, 625, palette.coral, 11, 'center', 850);
      return;
    }

    tlsMessage(ctx, 145, 905, 174, 'ClientHello', 'versões · algoritmos · key share', palette.cyan, tlsStep >= 1, false);
    tlsMessage(ctx, 905, 145, 272, 'ServerHello + Certificate', 'parâmetros · key share · identidade', palette.mint, tlsStep >= 2, false);

    const validationActive = tlsStep >= 3;
    ctx.fillStyle = validationActive ? 'rgba(47, 191, 159, .13)' : 'rgba(105, 135, 166, .08)';
    ctx.strokeStyle = validationActive ? palette.mint : 'rgba(126, 155, 184, .24)'; ctx.lineWidth = 1.5;
    rounded(ctx, 52, 333, 250, 82, 12); ctx.fill(); ctx.stroke();
    text(ctx, 'VALIDAR CERTIFICADO', 177, 360, validationActive ? palette.mint : '#70869c', 11, 'center', 850);
    text(ctx, 'nome · datas · assinatura · confiança', 177, 383, validationActive ? '#b6d8d0' : '#64798e', 9, 'center', 650);
    text(ctx, 'derivar chaves de sessão', 177, 400, validationActive ? '#b6d8d0' : '#64798e', 9, 'center', 650);
    ctx.fillStyle = validationActive ? 'rgba(47, 191, 159, .13)' : 'rgba(105, 135, 166, .08)';
    rounded(ctx, 748, 333, 250, 82, 12); ctx.fill(); ctx.stroke();
    text(ctx, 'COMPROVAR POSSE DA CHAVE', 873, 360, validationActive ? palette.mint : '#70869c', 11, 'center', 850);
    text(ctx, 'autenticar o transcript do handshake', 873, 383, validationActive ? '#b6d8d0' : '#64798e', 9, 'center', 650);
    text(ctx, 'derivar as mesmas chaves', 873, 400, validationActive ? '#b6d8d0' : '#64798e', 9, 'center', 650);
    if (validationActive) {
      text(ctx, 'A chave de sessão não cruza a rede pronta.', 525, 376, '#f1d37f', 10, 'center', 800);
      text(ctx, 'Os dois endpoints chegam ao segredo por derivação.', 525, 396, '#aebfd1', 9, 'center', 650);
    }

    tlsMessage(ctx, 145, 905, 472, 'Application Data', 'requisição HTTP protegida', palette.cyan, tlsStep >= 4, true);
    tlsMessage(ctx, 905, 145, 548, 'Application Data', 'resposta HTTP protegida', palette.mint, tlsStep >= 4, true);

    ctx.fillStyle = tlsStep >= 4 ? 'rgba(237,185,72,.14)' : 'rgba(100,130,160,.08)'; ctx.strokeStyle = tlsStep >= 4 ? palette.gold : 'rgba(120,151,181,.2)';
    rounded(ctx, 410, 440, 230, 125, 14); ctx.fill(); ctx.stroke();
    text(ctx, tlsStep >= 4 ? '▣' : '○', 525, 482, tlsStep >= 4 ? palette.gold : '#71879c', 30, 'center', 850);
    text(ctx, tlsStep >= 4 ? 'vê metadados da conexão' : 'aguarda o handshake', 525, 517, tlsStep >= 4 ? '#d5e2ed' : '#71879c', 10, 'center', 700);
    text(ctx, tlsStep >= 4 ? 'não lê o conteúdo HTTP' : 'sem dados HTTP ainda', 525, 537, tlsStep >= 4 ? '#8fa9bf' : '#64798e', 9, 'center', 650);
    text(ctx, `HTTPS · TLS 1.3 · ETAPA ${tlsStep} DE 4`, 525, 625, tlsStep >= 4 ? palette.mint : palette.cyan, 11, 'center', 850);
  }

  function setTlsStep(step) {
    tlsStep = Math.max(0, Math.min(4, step));
    if (tlsMode === 'http') {
      tlsCaption.innerHTML = '<strong>HTTP aberto:</strong> método, caminho, headers e corpo podem ficar legíveis e ser modificados por quem controla o caminho. O HTTP simples não fornece confidencialidade, integridade ou autenticação criptográfica do servidor.';
    } else tlsCaption.innerHTML = tlsDescriptions[tlsStep];
    drawTls();
  }

  function setTlsMode(mode) {
    clearInterval(tlsTimer);
    tlsMode = mode;
    tlsModeButtons.forEach(button => button.classList.toggle('active', button.dataset.tlsMode === mode));
    setTlsStep(mode === 'http' ? 4 : 0);
  }

  tlsModeButtons.forEach(button => button.addEventListener('click', () => setTlsMode(button.dataset.tlsMode)));
  document.getElementById('nextTlsStep').addEventListener('click', () => {
    if (tlsMode === 'http') setTlsMode('https');
    else setTlsStep(tlsStep === 4 ? 0 : tlsStep + 1);
  });
  document.getElementById('resetTls').addEventListener('click', () => { clearInterval(tlsTimer); setTlsMode('https'); });
  document.getElementById('playTls').addEventListener('click', () => {
    clearInterval(tlsTimer); tlsMode = 'https'; tlsModeButtons.forEach(button => button.classList.toggle('active', button.dataset.tlsMode === 'https')); setTlsStep(0);
    if (reducedMotion) { setTlsStep(4); return; }
    tlsTimer = setInterval(() => {
      if (tlsStep >= 4) { clearInterval(tlsTimer); return; }
      setTlsStep(tlsStep + 1);
    }, 950);
  });

  const versionCanvas = document.getElementById('versionCanvas');
  const versionCaption = document.getElementById('versionCaption');
  const versionButtons = [...document.querySelectorAll('[data-http-version]')];
  const versionDescriptions = {
    h1: '<strong>HTTP/1.1:</strong> em uma única conexão, as respostas ocupam a sequência de bytes. Navegadores costumam abrir múltiplas conexões para obter paralelismo, pagando o custo e a disputa entre elas.',
    h2: '<strong>HTTP/2:</strong> frames de vários streams são intercalados na mesma conexão TCP. Isso reduz a necessidade de conexões paralelas, mas uma perda no TCP pode atrasar temporariamente todos os streams.',
    h3: '<strong>HTTP/3:</strong> o QUIC oferece streams independentes. A perda de dados de um stream bloqueia aquele fluxo, mas não exige segurar dados já disponíveis dos demais streams.'
  };
  let selectedVersion = 'h1';
  let packetLoss = false;
  let versionProgress = 1;
  let versionFrame = null;
  let versionAnimationStart = 0;

  function resourceLabel(ctx, y, label, color) {
    ctx.fillStyle = `${color}16`; ctx.strokeStyle = color; ctx.lineWidth = 1;
    rounded(ctx, 55, y - 18, 112, 36, 8); ctx.fill(); ctx.stroke();
    text(ctx, label, 111, y + 5, color, 11, 'center', 850);
  }

  function dataBlock(ctx, x, y, width, color, label, alpha = 1) {
    ctx.globalAlpha = alpha; ctx.fillStyle = color;
    rounded(ctx, x, y - 12, width, 24, 6); ctx.fill();
    text(ctx, label, x + width / 2, y + 4, '#fff', 9, 'center', 850);
    ctx.globalAlpha = 1;
  }

  function drawPacketLoss(ctx, x, y, affectedHeight, caption) {
    ctx.fillStyle = 'rgba(245,108,97,.14)'; ctx.strokeStyle = palette.coral; ctx.lineWidth = 2;
    rounded(ctx, x - 20, y - 25, 40, affectedHeight, 8); ctx.fill(); ctx.stroke();
    text(ctx, '×', x, y + 3, palette.coral, 23, 'center', 900);
    text(ctx, caption, x, y + affectedHeight + 2, palette.coral, 9, 'center', 850);
  }

  function drawVersionFlows(ctx) {
    const lanes = [
      { y: 226, label: 'HTML', color: palette.blue },
      { y: 326, label: 'CSS', color: palette.cyan },
      { y: 426, label: 'JavaScript', color: palette.gold }
    ];
    lanes.forEach(lane => {
      resourceLabel(ctx, lane.y, lane.label, lane.color);
      ctx.strokeStyle = '#dbe4ef'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(185, lane.y); ctx.lineTo(970, lane.y); ctx.stroke();
    });

    ctx.save();
    ctx.beginPath(); ctx.rect(185, 185, Math.max(0, 785 * versionProgress), 285); ctx.clip();
    if (selectedVersion === 'h1') {
      dataBlock(ctx, 215, lanes[0].y, 205, lanes[0].color, 'resposta HTML');
      dataBlock(ctx, 448, lanes[1].y, 205, lanes[1].color, 'resposta CSS');
      dataBlock(ctx, 681, lanes[2].y, 205, lanes[2].color, 'resposta JS');
      arrow(ctx, 205, 197, 900, 197, '#8ca3bc', false, 2);
      text(ctx, 'uma sequência por conexão', 552, 187, palette.muted, 10, 'center', 750);
    } else {
      const starts = [220, 390, 560, 730];
      lanes.forEach((lane, laneIndex) => starts.forEach((start, blockIndex) => {
        const shifted = start + laneIndex * 27;
        dataBlock(ctx, shifted, lane.y, 80, lane.color, `S${laneIndex * 2 + 1}.${blockIndex + 1}`);
      }));
      ctx.fillStyle = selectedVersion === 'h2' ? 'rgba(139,95,211,.09)' : 'rgba(47,191,159,.09)';
      ctx.strokeStyle = selectedVersion === 'h2' ? palette.purple : palette.mint; ctx.lineWidth = 1.5;
      rounded(ctx, 195, 176, 735, 292, 12); ctx.stroke();
    }
    ctx.restore();

    if (packetLoss) {
      if (selectedVersion === 'h1') {
        drawPacketLoss(ctx, 545, lanes[1].y, 42, 'retransmissão segura a fila');
        ctx.fillStyle = 'rgba(245,108,97,.12)'; rounded(ctx, 555, 300, 375, 152, 10); ctx.fill();
      } else if (selectedVersion === 'h2') {
        drawPacketLoss(ctx, 555, 206, 246, 'TCP aguarda o byte perdido');
        ctx.fillStyle = 'rgba(245,108,97,.10)'; rounded(ctx, 575, 194, 355, 274, 10); ctx.fill();
      } else {
        drawPacketLoss(ctx, 555, lanes[1].y, 42, 'somente o stream CSS espera');
        ctx.fillStyle = 'rgba(245,108,97,.10)'; rounded(ctx, 575, 300, 355, 52, 10); ctx.fill();
      }
    }
  }

  function drawVersion() {
    const { ctx, width, height } = contextFor(versionCanvas);
    ctx.clearRect(0, 0, width, height); ctx.fillStyle = palette.paper; ctx.fillRect(0, 0, width, height);
    const config = {
      h1: { title: 'HTTP/1.1 · mensagens em conexões TCP', color: palette.blue, transport: 'TCP · texto', badge: 'SEM MULTIPLEXAÇÃO NATIVA' },
      h2: { title: 'HTTP/2 · streams sobre uma conexão TCP', color: palette.purple, transport: 'TCP + TLS · frames', badge: 'MULTIPLEXAÇÃO' },
      h3: { title: 'HTTP/3 · streams independentes no QUIC', color: palette.mint, transport: 'QUIC/UDP + TLS · frames', badge: 'MULTIPLEXAÇÃO SEM HOL ENTRE STREAMS' }
    }[selectedVersion];
    text(ctx, config.title, 55, 45, config.color, 17, 'left', 850);
    text(ctx, config.transport, 995, 45, palette.muted, 11, 'right', 750);

    ctx.fillStyle = '#fff'; ctx.strokeStyle = palette.line; ctx.lineWidth = 1;
    rounded(ctx, 55, 76, 940, 72, 14); ctx.fill(); ctx.stroke();
    text(ctx, 'CLIENTE', 92, 105, palette.navy, 11, 'left', 850);
    text(ctx, 'solicita HTML, CSS e JavaScript', 92, 127, palette.muted, 10, 'left', 650);
    text(ctx, 'SERVIDOR', 958, 105, palette.navy, 11, 'right', 850);
    text(ctx, 'envia três representações', 958, 127, palette.muted, 10, 'right', 650);
    arrow(ctx, 330, 112, 720, 112, config.color, false, 3);
    text(ctx, packetLoss ? 'CENÁRIO COM PERDA DE PACOTE' : 'CENÁRIO SEM PERDA', 525, 102, packetLoss ? palette.coral : config.color, 10, 'center', 850);
    text(ctx, config.badge, 525, 129, palette.muted, 9, 'center', 750);

    drawVersionFlows(ctx);
    ctx.fillStyle = `${config.color}13`; ctx.strokeStyle = `${config.color}66`; ctx.lineWidth = 1;
    rounded(ctx, 55, 510, 940, 91, 14); ctx.fill(); ctx.stroke();
    const summary = selectedVersion === 'h1'
      ? 'O navegador costuma compensar a ausência de multiplexação abrindo várias conexões. O diagrama isola uma conexão para tornar a fila visível.'
      : selectedVersion === 'h2'
        ? 'Os streams HTTP são independentes na camada de aplicação, mas compartilham a sequência confiável de uma única conexão TCP.'
        : 'O QUIC controla confiabilidade por stream. Uma perda ainda exige retransmissão, mas não bloqueia a entrega dos outros streams.';
    text(ctx, packetLoss ? 'O QUE A PERDA BLOQUEIA?' : 'MODELO MENTAL', 82, 540, config.color, 10, 'left', 850);
    wrappedText(ctx, summary, 82, 566, 865, 17, palette.muted, 11, 650);
    text(ctx, 'Diagrama conceitual: prioridades, congestionamento, retransmissões e múltiplas conexões foram simplificados.', 525, 632, palette.muted, 9, 'center', 600);
  }

  function selectVersion(version) {
    selectedVersion = version;
    versionProgress = 1;
    versionButtons.forEach(button => button.classList.toggle('active', button.dataset.httpVersion === version));
    versionCaption.innerHTML = versionDescriptions[version];
    drawVersion();
  }

  function versionAnimation(now) {
    const elapsed = now - versionAnimationStart;
    versionProgress = Math.min(1, elapsed / 1800);
    drawVersion();
    if (versionProgress < 1) versionFrame = requestAnimationFrame(versionAnimation);
    else versionFrame = null;
  }

  versionButtons.forEach(button => button.addEventListener('click', () => selectVersion(button.dataset.httpVersion)));
  document.getElementById('togglePacketLoss').addEventListener('click', event => {
    packetLoss = !packetLoss;
    event.currentTarget.classList.toggle('active', packetLoss);
    event.currentTarget.innerHTML = packetLoss ? '<i class="fa-solid fa-burst" aria-hidden="true"></i> Remover perda' : '<i class="fa-solid fa-burst" aria-hidden="true"></i> Simular perda';
    drawVersion();
  });
  document.getElementById('playVersion').addEventListener('click', () => {
    if (versionFrame) cancelAnimationFrame(versionFrame);
    if (reducedMotion) { versionProgress = 1; drawVersion(); return; }
    versionProgress = 0; versionAnimationStart = performance.now(); versionFrame = requestAnimationFrame(versionAnimation);
  });

  document.getElementById('revealHttpAnswer').addEventListener('click', event => {
    const answer = document.getElementById('httpAnswer');
    const visible = answer.classList.toggle('is-visible');
    event.currentTarget.textContent = visible ? 'Ocultar raciocínio' : 'Ver raciocínio';
  });

  function drawAll() { drawHttpFlow(); drawTls(); drawVersion(); }
  window.addEventListener('resize', drawAll);
  setHttpFlowStep(0);
  setTlsStep(0);
  selectVersion('h1');
})();
