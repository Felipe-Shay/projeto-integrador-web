(() => {
  const colors = {
    navy: '#102849', blue: '#1769e0', cyan: '#11a9c7', mint: '#27b68b',
    gold: '#edb948', coral: '#f56c61', ink: '#14233a', muted: '#5d6c82',
    line: '#dce4ef', pale: '#eef5ff', white: '#ffffff', dark: '#071a31'
  };
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const roundedRect = (ctx, x, y, width, height, radius, fill, stroke = null) => {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
  };
  const text = (ctx, value, x, y, size = 18, color = colors.ink, weight = 650, align = 'left') => {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px Inter, Segoe UI, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x, y);
  };
  const lines = (ctx, values, x, y, size = 16, color = colors.muted, gap = 23, weight = 550, align = 'left') => {
    values.forEach((value, index) => text(ctx, value, x, y + index * gap, size, color, weight, align));
  };
  const arrow = (ctx, x1, y1, x2, y2, color = colors.blue, dashed = false, width = 4) => {
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
    ctx.setLineDash(dashed ? [10, 8] : []);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.setLineDash([]); ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 13 * Math.cos(angle - Math.PI / 6), y2 - 13 * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - 13 * Math.cos(angle + Math.PI / 6), y2 - 13 * Math.sin(angle + Math.PI / 6));
    ctx.closePath(); ctx.fill(); ctx.restore();
  };
  const node = (ctx, x, y, width, height, title, subtitle, fill = colors.white, accent = colors.blue) => {
    ctx.save(); ctx.shadowColor = 'rgba(27,58,94,.12)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 7;
    roundedRect(ctx, x, y, width, height, 16, fill, colors.line); ctx.restore();
    roundedRect(ctx, x, y, 8, height, 8, accent);
    text(ctx, title, x + 24, y + 30, 19, colors.navy, 800);
    if (Array.isArray(subtitle)) lines(ctx, subtitle, x + 24, y + 57, 14, colors.muted, 20, 550);
    else text(ctx, subtitle, x + 24, y + 62, 14, colors.muted, 550);
  };
  const pill = (ctx, label, x, y, fill = colors.pale, color = colors.blue) => {
    ctx.font = `800 14px Inter, Segoe UI, sans-serif`;
    const width = ctx.measureText(label).width + 28;
    roundedRect(ctx, x, y, width, 32, 16, fill);
    text(ctx, label, x + width / 2, y + 17, 14, color, 800, 'center');
    return width;
  };
  const clear = (ctx, canvas, fill = '#f7fbff') => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = fill; ctx.fillRect(0, 0, canvas.width, canvas.height);
  };
  const setActive = (buttons, active) => buttons.forEach(button => button.classList.toggle('active', button === active));

  $$('[data-reveal]').forEach(button => {
    button.addEventListener('click', () => {
      const target = document.getElementById(button.dataset.reveal);
      target?.classList.toggle('is-visible');
      button.textContent = target?.classList.contains('is-visible') ? 'Ocultar raciocínio' : 'Ver raciocínio';
    });
  });

  function initRealtime() {
    const canvas = $('#realtimeCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const buttons = $$('[data-realtime-mode]');
    const caption = $('#realtimeCaption');
    let mode = 'polling'; let tick = 0; let raf;
    const draw = () => {
      clear(ctx, canvas);
      text(ctx, 'CLIENTE', 175, 58, 14, colors.blue, 850, 'center');
      text(ctx, 'SERVIDOR', 925, 58, 14, colors.blue, 850, 'center');
      node(ctx, 65, 90, 220, 155, 'Navegador', ['interface', 'JavaScript'], '#fff', colors.blue);
      node(ctx, 815, 90, 220, 155, 'Aplicação', ['eventos', 'dados novos'], '#fff', colors.mint);
      if (mode === 'polling') {
        text(ctx, 'POLLING HTTP', 550, 78, 17, colors.coral, 850, 'center');
        for (let row = 0; row < 4; row += 1) {
          const y = 125 + row * 105;
          arrow(ctx, 290, y, 805, y, colors.blue, false, 3);
          arrow(ctx, 805, y + 35, 290, y + 35, row === 2 ? colors.mint : '#95a9bf', false, 3);
          pill(ctx, `GET /eventos?desde=${row}`, 390, y - 18, '#eaf3ff', colors.blue);
          pill(ctx, row === 2 ? '200 · há novidade' : '200 · sem novidade', 430, y + 19, row === 2 ? '#e2f8f1' : '#eef2f7', row === 2 ? colors.mint : colors.muted);
        }
        lines(ctx, ['Cada consulta abre uma troca HTTP.', 'Sem novidade, ainda houve requisição e resposta.'], 550, 570, 16, colors.muted, 24, 650, 'center');
      } else {
        text(ctx, 'WEBSOCKET', 550, 78, 17, colors.mint, 850, 'center');
        arrow(ctx, 290, 130, 805, 130, colors.blue, false, 3);
        arrow(ctx, 805, 170, 290, 170, colors.mint, false, 3);
        pill(ctx, 'handshake HTTP', 450, 113, '#eaf3ff', colors.blue);
        pill(ctx, '101 Switching Protocols', 425, 153, '#e2f8f1', colors.mint);
        roundedRect(ctx, 310, 245, 480, 250, 20, '#e8f8fb', '#9bdce8');
        text(ctx, 'CANAL BIDIRECIONAL ABERTO', 550, 276, 16, '#167c91', 850, 'center');
        ctx.strokeStyle = '#62c7d9'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(345, 370); ctx.lineTo(755, 370); ctx.stroke();
        const progress = (tick % 220) / 220;
        const direction = Math.floor(tick / 220) % 2;
        const px = direction ? 755 - progress * 410 : 345 + progress * 410;
        ctx.fillStyle = direction ? colors.gold : colors.blue; ctx.beginPath(); ctx.arc(px, 370, 14, 0, Math.PI * 2); ctx.fill();
        pill(ctx, 'texto', 354, 410, '#fff', colors.blue); pill(ctx, 'binário', 465, 410, '#fff', colors.blue);
        pill(ctx, 'ping / pong', 583, 410, '#fff', colors.blue);
        lines(ctx, ['Depois do handshake, qualquer lado pode enviar frames', 'sem esperar uma nova requisição HTTP da outra ponta.'], 550, 545, 16, colors.muted, 24, 650, 'center');
      }
      tick += 2; raf = requestAnimationFrame(draw);
    };
    buttons.forEach(button => button.addEventListener('click', () => {
      mode = button.dataset.realtimeMode; setActive(buttons, button);
      caption.innerHTML = mode === 'polling'
        ? '<strong>Polling:</strong> o cliente pergunta repetidamente se existe novidade. É simples e útil em atualizações pouco frequentes, mas cria trocas mesmo quando nada mudou.'
        : '<strong>WebSocket:</strong> após o handshake, permanece um canal bidirecional. O protocolo entrega frames; o formato, a autenticação, a confirmação e a reconexão pertencem à aplicação.';
    }));
    draw(); window.addEventListener('pagehide', () => cancelAnimationFrame(raf));
  }

  function initMqtt() {
    const canvas = $('#mqttCanvas'); if (!canvas) return;
    const ctx = canvas.getContext('2d'); const buttons = $$('[data-mqtt-stage]');
    const caption = $('#mqttCaption'); const playButton = $('#playMqttFlow'); const resetButton = $('#resetMqttFlow');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let stage = 0; let raf; let playTimer = null;
    const stages = [
      {
        title: 'SUBSCRIBE · consumidores registram seus filtros',
        caption: '<strong>1 · SUBSCRIBE:</strong> cada consumidor envia seu filtro ao broker. O broker guarda essas assinaturas; o sensor não participa dessa etapa e não recebe a lista de consumidores.'
      },
      {
        title: 'PUBLISH · o sensor envia tópico + payload',
        caption: '<strong>2 · PUBLISH:</strong> o sensor envia uma única mensagem ao broker: tópico <code>casa/sala/temperatura</code>, payload <code>24,1 °C</code> e QoS 1. Ele não endereça o Painel nem a Automação.'
      },
      {
        title: 'MATCH · o broker compara tópico e filtros',
        caption: '<strong>3 · MATCH:</strong> <code>casa/+/temperatura</code> e <code>casa/#</code> combinam com a publicação. <code>casa/+/umidade</code> não combina, portanto o Alerta de umidade não recebe nada.'
      },
      {
        title: 'FAN-OUT · uma entrada gera duas entregas',
        caption: '<strong>4 · FAN-OUT:</strong> o broker cria uma entrega independente para o Painel e outra para a Automação. Não é um broadcast indiscriminado: apenas assinaturas compatíveis e autorizadas recebem a mensagem.'
      },
      {
        title: 'QoS 1 · confirmações independentes por enlace',
        caption: '<strong>5 · CONFIRMAÇÃO:</strong> o broker confirma ao publisher que recebeu o PUBLISH, e cada subscriber confirma sua própria entrega. O ACK do sensor não significa que todos os consumidores processaram o evento.'
      }
    ];
    const subscriptions = [
      { name: 'Painel Web', filter: 'casa/+/temperatura', y: 75, match: true },
      { name: 'Automação', filter: 'casa/#', y: 245, match: true },
      { name: 'Alerta de umidade', filter: 'casa/+/umidade', y: 415, match: false }
    ];
    const drawSignal = (x1, y1, x2, y2, progress, color) => {
      const x = x1 + (x2 - x1) * progress; const y = y1 + (y2 - y1) * progress;
      ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 14;
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    };
    const drawCross = (x, y) => {
      ctx.save(); ctx.strokeStyle = colors.coral; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 10, y - 10); ctx.lineTo(x + 10, y + 10); ctx.moveTo(x + 10, y - 10); ctx.lineTo(x - 10, y + 10); ctx.stroke(); ctx.restore();
    };
    const drawRegistry = () => {
      roundedRect(ctx, 355, 490, 390, 225, 18, '#fff', stage === 2 ? colors.blue : colors.line);
      text(ctx, 'TABELA DE ASSINATURAS DO BROKER', 550, 520, 14, colors.blue, 850, 'center');
      subscriptions.forEach((subscription, index) => {
        const rowY = 545 + index * 51; const evaluated = stage >= 2;
        roundedRect(ctx, 375, rowY, 350, 41, 10, evaluated ? (subscription.match ? '#e8f8f2' : '#fff1ef') : '#f5f8fc');
        text(ctx, subscription.name, 390, rowY + 13, 13, colors.navy, 800);
        text(ctx, subscription.filter, 390, rowY + 29, 12, colors.muted, 650);
        text(ctx, evaluated ? (subscription.match ? 'COMBINA' : 'NÃO COMBINA') : 'REGISTRADO', 708, rowY + 21, 11, evaluated ? (subscription.match ? '#16886f' : '#c84f45') : '#607892', 850, 'right');
      });
    };
    const draw = (time = 0) => {
      clear(ctx, canvas);
      const progress = reducedMotion ? .62 : (time % 1500) / 1500;
      pill(ctx, `ETAPA ${stage + 1} DE 5`, 35, 24, '#e7f0ff', colors.blue);
      text(ctx, stages[stage].title, 550, 43, 18, colors.navy, 850, 'center');
      text(ctx, 'PUBLISHER', 152, 96, 13, colors.coral, 850, 'center');
      text(ctx, 'BROKER', 550, 96, 13, colors.blue, 850, 'center');
      text(ctx, 'SUBSCRIBERS', 950, 43, 13, colors.mint, 850, 'center');

      node(ctx, 35, 250, 235, 145, 'Sensor da sala', ['conhece o broker', 'publica em um tópico', 'não lista destinos'], '#fff', colors.coral);
      node(ctx, 410, 230, 280, 185, 'Broker MQTT', ['recebe conexões', 'mantém assinaturas', 'faz matching e fan-out'], '#eef5ff', colors.blue);
      subscriptions.forEach(subscription => node(ctx, 835, subscription.y, 230, 110, subscription.name, [`assina: ${subscription.filter}`], '#fff', subscription.match && stage >= 2 ? colors.mint : '#91a3b8'));

      if (stage === 0) {
        subscriptions.forEach((subscription, index) => {
          const startY = subscription.y + 55; const endY = 275 + index * 48;
          arrow(ctx, 825, startY, 700, endY, colors.cyan, true, 3);
          drawSignal(825, startY, 700, endY, (progress + index * .24) % 1, colors.cyan);
        });
        pill(ctx, 'SUBSCRIBE + filtro', 715, 202, '#e7f8fb', '#167c91');
      }

      if (stage >= 1 && stage <= 3) {
        arrow(ctx, 280, 322, 400, 322, colors.coral, false, 5);
        pill(ctx, 'PUBLISH', 292, 273, '#fff0ee', colors.coral);
        if (stage === 1) drawSignal(280, 322, 400, 322, progress, colors.coral);
        roundedRect(ctx, 65, 420, 295, 60, 12, '#fff8f6', '#f4b2ac');
        text(ctx, 'casa/sala/temperatura', 82, 440, 14, colors.coral, 850);
        text(ctx, 'payload: 24,1 °C · QoS 1', 82, 462, 13, colors.muted, 650);
      }

      if (stage === 2) {
        pill(ctx, 'comparar nível por nível', 448, 435, '#e7f0ff', colors.blue);
      }

      if (stage === 3) {
        subscriptions.forEach((subscription, index) => {
          const startY = 275 + index * 48; const endY = subscription.y + 55;
          if (subscription.match) {
            arrow(ctx, 700, startY, 825, endY, colors.mint, false, 5);
            drawSignal(700, startY, 825, endY, (progress + index * .18) % 1, colors.mint);
          } else {
            ctx.save(); ctx.strokeStyle = '#b6c1d0'; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
            ctx.beginPath(); ctx.moveTo(700, startY); ctx.lineTo(790, endY); ctx.stroke(); ctx.restore();
            drawCross(805, endY);
          }
        });
        pill(ctx, '2 entregas', 700, 202, '#e8f8f2', '#16886f');
      }

      if (stage === 4) {
        arrow(ctx, 400, 305, 280, 305, colors.gold, true, 4);
        drawSignal(400, 305, 280, 305, progress, colors.gold);
        pill(ctx, 'PUBACK', 292, 337, '#fff8e7', '#9a690d');
        subscriptions.filter(subscription => subscription.match).forEach((subscription, index) => {
          const startY = subscription.y + 55; const endY = 285 + index * 70;
          arrow(ctx, 825, startY, 700, endY, colors.gold, true, 4);
          drawSignal(825, startY, 700, endY, (progress + index * .22) % 1, colors.gold);
        });
        pill(ctx, 'ACK por conexão', 706, 202, '#fff8e7', '#9a690d');
        roundedRect(ctx, 35, 430, 285, 70, 12, '#fff8e7', '#e9c86f');
        lines(ctx, ['Broker confirma o recebimento.', 'Não confirma o processamento final.'], 52, 450, 13, colors.muted, 22, 650);
      }

      drawRegistry();
      if (!reducedMotion) raf = requestAnimationFrame(draw);
    };
    const syncStage = nextStage => {
      stage = Math.max(0, Math.min(stages.length - 1, nextStage));
      buttons.forEach(button => {
        const active = Number(button.dataset.mqttStage) === stage;
        button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active));
      });
      caption.innerHTML = stages[stage].caption;
      if (reducedMotion) draw();
    };
    const stopPlayback = () => {
      if (playTimer) window.clearInterval(playTimer); playTimer = null;
      if (playButton) playButton.innerHTML = '<i class="fa-solid fa-play"></i> Reproduzir fluxo';
    };
    buttons.forEach(button => button.addEventListener('click', () => { stopPlayback(); syncStage(Number(button.dataset.mqttStage)); }));
    playButton?.addEventListener('click', () => {
      if (playTimer) { stopPlayback(); return; }
      if (stage === stages.length - 1) syncStage(0);
      playButton.innerHTML = '<i class="fa-solid fa-pause"></i> Pausar';
      playTimer = window.setInterval(() => {
        if (stage >= stages.length - 1) { stopPlayback(); return; }
        syncStage(stage + 1);
      }, 2300);
    });
    resetButton?.addEventListener('click', () => { stopPlayback(); syncStage(0); });
    syncStage(0); draw();
    window.addEventListener('pagehide', () => { cancelAnimationFrame(raf); stopPlayback(); });
  }

  function initClientServer() {
    const canvas = $('#clientServerCanvas'); if (!canvas) return;
    const ctx = canvas.getContext('2d'); const buttons = $$('[data-client-view]'); const caption = $('#clientServerCaption');
    let view = 'basic';
    const draw = () => {
      clear(ctx, canvas);
      if (view === 'basic') {
        node(ctx, 80, 190, 260, 170, 'Cliente', ['inicia a requisição', 'exibe a interface', 'recebe a resposta'], '#fff', colors.blue);
        node(ctx, 760, 190, 260, 170, 'Servidor', ['escuta pedidos', 'aplica regras', 'produz a resposta'], '#fff', colors.mint);
        arrow(ctx, 350, 235, 750, 235, colors.blue); pill(ctx, 'GET /produtos', 466, 208);
        arrow(ctx, 750, 315, 350, 315, colors.mint); pill(ctx, '200 + JSON', 485, 298, '#e2f8f1', colors.mint);
        text(ctx, 'papéis lógicos', 550, 115, 17, colors.navy, 850, 'center');
        lines(ctx, ['Cliente e servidor podem estar no mesmo computador', 'ou separados por milhares de quilômetros.'], 550, 455, 17, colors.muted, 26, 650, 'center');
      } else if (view === 'many') {
        [75, 255, 435].forEach((y, index) => node(ctx, 35, y, 205, 100, `Cliente ${index + 1}`, ['requisição independente'], '#fff', colors.blue));
        node(ctx, 455, 210, 250, 170, 'Servidor Web', ['concorrência', 'validação', 'respostas isoladas'], '#eef8ff', colors.mint);
        [125, 305, 485].forEach((y, index) => { arrow(ctx, 245, y, 445, 255 + index * 45, [colors.blue, colors.cyan, colors.gold][index]); });
        node(ctx, 855, 240, 210, 110, 'Banco de dados', ['estado compartilhado'], '#fff', colors.gold); arrow(ctx, 715, 295, 845, 295, colors.gold);
        lines(ctx, ['Muitos clientes compartilham capacidade.', 'Cada requisição ainda precisa ser autenticada e validada.'], 550, 565, 16, colors.muted, 24, 650, 'center');
      } else {
        node(ctx, 35, 240, 200, 110, 'Navegador', ['cliente'], '#fff', colors.blue);
        node(ctx, 315, 220, 220, 150, 'Proxy / CDN', ['TLS', 'cache', 'balanceamento'], '#eef8ff', colors.cyan);
        node(ctx, 650, 80, 210, 105, 'Réplica A', ['mesma aplicação'], '#fff', colors.mint);
        node(ctx, 650, 250, 210, 105, 'Réplica B', ['mesma aplicação'], '#fff', colors.mint);
        node(ctx, 650, 420, 210, 105, 'Réplica C', ['mesma aplicação'], '#fff', colors.mint);
        node(ctx, 915, 240, 165, 125, 'Dados', ['banco', 'cache'], '#fff', colors.gold);
        arrow(ctx, 245, 295, 305, 295, colors.blue);
        [132, 302, 472].forEach(y => arrow(ctx, 545, 290, 640, y, colors.cyan));
        [132, 302, 472].forEach(y => arrow(ctx, 870, y, 905, 295, colors.gold));
        text(ctx, 'Um “servidor” visível pode esconder vários componentes.', 550, 575, 17, colors.muted, 700, 'center');
      }
    };
    const copies = {
      basic: '<strong>Modelo básico:</strong> cliente inicia a troca e servidor responde. Os nomes descrevem responsabilidades, não o tamanho ou o endereço da máquina.',
      many: '<strong>Muitos clientes:</strong> o servidor trata concorrência e protege o estado compartilhado. Uma entrada vinda do cliente nunca deve ser considerada confiável apenas por ter sido validada na tela.',
      proxy: '<strong>Infraestrutura real:</strong> DNS pode levar a uma CDN ou proxy, que termina TLS, usa cache e distribui requisições entre réplicas da aplicação.'
    };
    buttons.forEach(button => button.addEventListener('click', () => { view = button.dataset.clientView; setActive(buttons, button); caption.innerHTML = copies[view]; draw(); })); draw();
  }

  function initHttpMessage() {
    const canvas = $('#httpMessageCanvas'); if (!canvas) return;
    const ctx = canvas.getContext('2d'); const buttons = $$('[data-message-part]'); const caption = $('#httpMessageCaption'); let part = 'start';
    const parts = {
      start: ['Linha inicial', 'O pedido identifica método e alvo; a resposta informa versão e status.', 70, colors.cyan],
      headers: ['Campos (headers)', 'Pares nome: valor descrevem representação, preferências, cache, autenticação e contexto.', 155, colors.blue],
      blank: ['Linha vazia', 'No HTTP/1.1 textual, separa a seção de campos do conteúdo da mensagem.', 365, colors.gold],
      body: ['Conteúdo (body)', 'É opcional. Pode carregar JSON, HTML, imagem, formulário ou outros bytes.', 425, colors.mint]
    };
    const drawCard = (x, title, response = false) => {
      roundedRect(ctx, x, 70, 455, 500, 16, colors.dark);
      text(ctx, title, x + 24, 102, 16, '#fff', 850);
      const request = [
        ['POST /pedidos HTTP/1.1', 'start'], ['Host: api.exemplo.com', 'headers'], ['Content-Type: application/json', 'headers'],
        ['Accept: application/json', 'headers'], ['Authorization: Bearer •••', 'headers'], ['', 'blank'], ['{"produto":42,"qtd":2}', 'body']
      ];
      const reply = [
        ['HTTP/1.1 201 Created', 'start'], ['Content-Type: application/json', 'headers'], ['Location: /pedidos/981', 'headers'],
        ['Cache-Control: no-store', 'headers'], ['Content-Length: 25', 'headers'], ['', 'blank'], ['{"id":981,"status":"novo"}', 'body']
      ];
      (response ? reply : request).forEach(([value, kind], index) => {
        const y = 150 + index * 52;
        if (kind === part) roundedRect(ctx, x + 18, y - 21, 419, 42, 7, kind === 'start' ? '#164a70' : kind === 'headers' ? '#16375c' : kind === 'blank' ? '#4a3b1c' : '#12483f');
        text(ctx, value || '⟵ linha vazia', x + 32, y, 16, kind === 'start' ? '#8edff0' : kind === 'headers' ? '#c4d6ea' : kind === 'blank' ? '#f3cf76' : '#79dfc7', kind === part ? 800 : 600);
      });
    };
    const draw = () => {
      clear(ctx, canvas); drawCard(45, 'REQUISIÇÃO · cliente → servidor'); drawCard(600, 'RESPOSTA · servidor → cliente', true);
      const [title, description, y, accent] = parts[part];
      roundedRect(ctx, 245, 590, 610, 70, 14, '#fff', colors.line); roundedRect(ctx, 245, 590, 7, 70, 7, accent);
      text(ctx, title, 270, 612, 16, colors.navy, 850); text(ctx, description, 270, 642, 13, colors.muted, 550);
    };
    buttons.forEach(button => button.addEventListener('click', () => { part = button.dataset.messagePart; setActive(buttons, button); caption.innerHTML = `<strong>${parts[part][0]}:</strong> ${parts[part][1]}`; draw(); })); draw();
  }

  function initSemantics() {
    const canvas = $('#httpSemanticsCanvas'); if (!canvas) return;
    const ctx = canvas.getContext('2d'); const buttons = $$('[data-http-scenario]'); const caption = $('#httpSemanticsCaption'); let scenario = 'read';
    const scenarios = {
      read: { method: 'GET', path: '/produtos/42', status: '200 OK', body: '{ id: 42, nome: "Livro" }', safe: 'sim', idem: 'sim', note: 'Obtém uma representação sem pedir alteração do recurso.' },
      create: { method: 'POST', path: '/pedidos', status: '201 Created', body: 'Location: /pedidos/981', safe: 'não', idem: 'não', note: 'Submete dados para o recurso processar; repetir pode criar outro pedido.' },
      replace: { method: 'PUT', path: '/perfil/7', status: '204 No Content', body: 'representação substituída', safe: 'não', idem: 'sim', note: 'Repedir o mesmo PUT deve produzir o mesmo efeito pretendido.' },
      missing: { method: 'GET', path: '/produtos/999', status: '404 Not Found', body: 'problema: recurso não encontrado', safe: 'sim', idem: 'sim', note: 'A requisição pode estar correta; o recurso identificado não existe.' }
    };
    const draw = () => {
      const s = scenarios[scenario]; clear(ctx, canvas);
      node(ctx, 55, 180, 240, 180, 'Cliente', ['intenção expressa', 'por método + alvo'], '#fff', colors.blue);
      node(ctx, 805, 180, 240, 180, 'Servidor', ['interpreta semântica', 'aplica regra', 'escolhe status'], '#fff', colors.mint);
      arrow(ctx, 305, 220, 795, 220, colors.blue); pill(ctx, `${s.method} ${s.path}`, 430, 194, '#eaf3ff', colors.blue);
      arrow(ctx, 795, 315, 305, 315, scenario === 'missing' ? colors.coral : colors.mint);
      pill(ctx, s.status, 468, 298, scenario === 'missing' ? '#fff0ee' : '#e2f8f1', scenario === 'missing' ? colors.coral : colors.mint);
      roundedRect(ctx, 330, 405, 440, 135, 16, '#fff', colors.line);
      text(ctx, 'PROPRIEDADES DO MÉTODO', 550, 433, 14, colors.navy, 850, 'center');
      pill(ctx, `seguro: ${s.safe}`, 388, 462, s.safe === 'sim' ? '#e2f8f1' : '#fff0ee', s.safe === 'sim' ? colors.mint : colors.coral);
      pill(ctx, `idempotente: ${s.idem}`, 540, 462, s.idem === 'sim' ? '#e2f8f1' : '#fff7e4', s.idem === 'sim' ? colors.mint : '#a66e08');
      text(ctx, s.body, 550, 520, 14, colors.muted, 650, 'center');
    };
    buttons.forEach(button => button.addEventListener('click', () => { scenario = button.dataset.httpScenario; setActive(buttons, button); caption.innerHTML = `<strong>${scenarios[scenario].method}:</strong> ${scenarios[scenario].note}`; draw(); })); draw();
  }

  function initSession() {
    const canvas = $('#sessionCanvas'); if (!canvas) return;
    const ctx = canvas.getContext('2d'); const next = $('#nextSessionStep'); const reset = $('#resetSessionStep'); const caption = $('#sessionCaption'); let step = 0;
    const descriptions = [
      '<strong>Antes do login:</strong> o navegador ainda não possui um identificador de sessão aplicável ao site.',
      '<strong>Login:</strong> o cliente envia credenciais por HTTPS. O servidor valida e cria um estado de sessão.',
      '<strong>Set-Cookie:</strong> a resposta entrega um identificador opaco com atributos que limitam transporte, acesso e contexto.',
      '<strong>Próxima requisição:</strong> o navegador anexa automaticamente o cookie aplicável; o servidor usa o identificador para localizar a sessão.',
      '<strong>Logout ou expiração:</strong> a sessão é invalidada no servidor e o cookie pode ser removido no navegador.'
    ];
    const draw = () => {
      clear(ctx, canvas);
      node(ctx, 50, 180, 240, 190, 'Navegador', ['cookie jar', step >= 2 && step < 4 ? 'sid=a8f2…' : step >= 4 ? 'sid removido' : 'sem sid'], '#fff', colors.blue);
      node(ctx, 430, 180, 240, 190, 'Aplicação', ['autenticação', 'autorização', 'regras'], '#eef8ff', colors.mint);
      node(ctx, 810, 180, 240, 190, 'Store de sessão', [step >= 1 && step < 4 ? 'a8f2… → usuário 27' : 'nenhuma sessão ativa', 'expiração controlada'], '#fff', colors.gold);
      if (step === 0) { text(ctx, '1. Estado inicial', 550, 95, 24, colors.navy, 850, 'center'); }
      if (step === 1) { arrow(ctx, 300, 235, 420, 235, colors.blue); pill(ctx, 'POST /login', 302, 198); arrow(ctx, 680, 275, 800, 275, colors.gold); pill(ctx, 'criar a8f2…', 686, 238, '#fff7e4', '#a66e08'); }
      if (step === 2) { arrow(ctx, 420, 235, 300, 235, colors.mint); pill(ctx, 'Set-Cookie: sid=a8f2…', 296, 198, '#e2f8f1', colors.mint); }
      if (step === 3) { arrow(ctx, 300, 235, 420, 235, colors.blue); pill(ctx, 'Cookie: sid=a8f2…', 308, 198); arrow(ctx, 680, 275, 800, 275, colors.gold); pill(ctx, 'buscar sessão', 690, 238, '#fff7e4', '#a66e08'); }
      if (step === 4) { arrow(ctx, 300, 235, 420, 235, colors.coral); pill(ctx, 'POST /logout', 310, 198, '#fff0ee', colors.coral); arrow(ctx, 680, 275, 800, 275, colors.coral); pill(ctx, 'invalidar a8f2…', 675, 238, '#fff0ee', colors.coral); }
      text(ctx, `${step + 1} / 5`, 550, 490, 15, colors.blue, 850, 'center');
      for (let i = 0; i < 5; i += 1) { ctx.fillStyle = i <= step ? colors.blue : '#cbd8e7'; ctx.beginPath(); ctx.arc(490 + i * 30, 535, 8, 0, Math.PI * 2); ctx.fill(); }
    };
    next?.addEventListener('click', () => { step = Math.min(4, step + 1); caption.innerHTML = descriptions[step]; draw(); });
    reset?.addEventListener('click', () => { step = 0; caption.innerHTML = descriptions[0]; draw(); }); draw();
  }

  function initDnsHosting() {
    const canvas = $('#dnsHostingCanvas'); if (!canvas) return;
    const ctx = canvas.getContext('2d'); const next = $('#nextDnsStep'); const reset = $('#resetDnsStep'); const caption = $('#dnsHostingCaption'); let step = 0;
    const captions = [
      '<strong>Nome:</strong> a pessoa informa uma URL; o navegador precisa transformar o hostname em endereço utilizável.',
      '<strong>Resolvedor recursivo:</strong> verifica o cache. Se a resposta válida já existe, a hierarquia pública pode nem ser consultada.',
      '<strong>Hierarquia:</strong> root indica o TLD; o TLD indica os servidores autoritativos; o autoritativo responde pelos registros da zona.',
      '<strong>Resultado:</strong> A/AAAA pode apontar para CDN, proxy ou origem. CNAME cria um alias que exige resolução adicional.',
      '<strong>Hospedagem:</strong> o endereço alcançado aceita a conexão e encaminha a requisição até a aplicação ou conteúdo correto.'
    ];
    const stages = [
      [55, 235, 190, 120, 'Navegador', ['www.exemplo.com'], colors.blue],
      [285, 235, 190, 120, 'Resolvedor', ['cache recursivo'], colors.cyan],
      [515, 70, 190, 100, 'Root (.)', ['onde está .com?'], colors.gold],
      [515, 245, 190, 100, 'TLD .com', ['onde está exemplo?'], colors.gold],
      [515, 420, 190, 100, 'Autoritativo', ['A / AAAA / CNAME'], colors.gold],
      [825, 235, 220, 120, 'CDN / origem', ['IP alcançável', 'site hospedado'], colors.mint]
    ];
    const draw = () => {
      clear(ctx, canvas);
      stages.forEach((s, index) => node(ctx, s[0], s[1], s[2], s[3], s[4], s[5], index <= step || (step >= 2 && index <= 4) ? '#fff' : '#f1f4f8', index <= step || (step >= 2 && index <= 4) ? s[6] : '#aebac8'));
      if (step >= 1) arrow(ctx, 245, 295, 275, 295, colors.cyan);
      if (step >= 2) { arrow(ctx, 475, 270, 505, 125, colors.gold); arrow(ctx, 610, 180, 610, 235, colors.gold); arrow(ctx, 610, 355, 610, 410, colors.gold); arrow(ctx, 505, 470, 475, 325, colors.cyan); }
      if (step >= 3) { pill(ctx, '203.0.113.20 · TTL 300', 270, 390, '#e2f8f1', colors.mint); arrow(ctx, 475, 295, 815, 295, colors.mint); }
      if (step >= 4) { pill(ctx, 'HTTPS + Host: www.exemplo.com', 595, 195, '#eaf3ff', colors.blue); }
      text(ctx, 'DNS responde “onde”; hospedagem responde “o quê”.', 550, 585, 18, colors.navy, 800, 'center');
    };
    next?.addEventListener('click', () => { step = Math.min(4, step + 1); caption.innerHTML = captions[step]; draw(); });
    reset?.addEventListener('click', () => { step = 0; caption.innerHTML = captions[0]; draw(); }); draw();
  }

  function initTls() {
    const canvas = $('#tlsTrustCanvas'); if (!canvas) return;
    const ctx = canvas.getContext('2d'); const buttons = $$('[data-tls-stage]'); const caption = $('#tlsTrustCaption'); let stage = 0;
    const captions = [
      '<strong>ClientHello:</strong> cliente propõe parâmetros criptográficos e normalmente informa SNI e ALPN para selecionar site e protocolo.',
      '<strong>Identidade:</strong> servidor apresenta certificado e provas. O cliente verifica nome, validade, cadeia de confiança e outras regras.',
      '<strong>Chaves:</strong> as partes derivam segredos compartilhados sem enviar a chave de sessão pronta pela rede.',
      '<strong>HTTP protegido:</strong> requests e responses passam autenticados e cifrados pelo canal; IPs e outros metadados de rede ainda podem ser observáveis.'
    ];
    const draw = () => {
      clear(ctx, canvas, colors.dark);
      node(ctx, 55, 210, 240, 170, 'Cliente', ['navegador', 'raízes confiáveis'], '#fff', colors.blue);
      node(ctx, 805, 210, 240, 170, 'Servidor HTTPS', ['certificado', 'chave privada'], '#fff', colors.mint);
      if (stage >= 0) { arrow(ctx, 305, 230, 795, 230, '#6fcde0'); pill(ctx, 'ClientHello · SNI · ALPN', 405, 194, '#123354', '#8edff0'); }
      if (stage >= 1) { arrow(ctx, 795, 295, 305, 295, '#79dfc7'); pill(ctx, 'ServerHello · certificado · prova', 390, 278, '#123e3a', '#79dfc7'); }
      if (stage >= 2) { roundedRect(ctx, 365, 360, 370, 100, 16, '#0f3852', '#397493'); text(ctx, 'SEGREDOS DERIVADOS', 550, 390, 15, '#8edff0', 850, 'center'); lines(ctx, ['chaves de tráfego cliente → servidor', 'chaves de tráfego servidor → cliente'], 550, 420, 14, '#d2e6f3', 22, 600, 'center'); }
      if (stage >= 3) { arrow(ctx, 305, 510, 795, 510, colors.gold); arrow(ctx, 795, 552, 305, 552, colors.gold); pill(ctx, 'HTTP cifrado e autenticado', 438, 490, '#4a3b1c', '#f3cf76'); }
      text(ctx, 'TLS protege o canal; a aplicação ainda precisa ser segura.', 550, 625, 17, '#c7dbea', 750, 'center');
    };
    buttons.forEach(button => button.addEventListener('click', () => { stage = Number(button.dataset.tlsStage); setActive(buttons, button); caption.innerHTML = captions[stage]; draw(); })); draw();
  }

  initRealtime(); initMqtt(); initClientServer(); initHttpMessage(); initSemantics();
  initSession(); initDnsHosting(); initTls();
})();
