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

  function wrappedText(ctx, value, x, y, maxWidth, lineHeight, color = palette.muted, size = 12, weight = 600, align = 'left') {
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
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 12 * Math.cos(angle - Math.PI / 6), y2 - 12 * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - 12 * Math.cos(angle + Math.PI / 6), y2 - 12 * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function statusPill(ctx, label, x, y, color) {
    const width = Math.max(160, ctx.measureText(label).width + 34);
    ctx.fillStyle = `${color}18`;
    ctx.strokeStyle = `${color}70`;
    ctx.lineWidth = 1;
    rounded(ctx, x - width / 2, y - 17, width, 34, 17);
    ctx.fill();
    ctx.stroke();
    text(ctx, label, x, y + 5, color, 10, 'center', 850);
  }

  function drawDevice(ctx, centerX, y, title, subtitle, color, type = 'client') {
    const x = centerX - 92;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    rounded(ctx, x, y, 184, 82, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = `${color}18`;
    rounded(ctx, x + 14, y + 14, 52, 52, 11);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    if (type === 'server') {
      rounded(ctx, x + 27, y + 24, 26, 8, 2); ctx.stroke();
      rounded(ctx, x + 27, y + 40, 26, 8, 2); ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x + 48, y + 28, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 48, y + 44, 1.8, 0, Math.PI * 2); ctx.fill();
    } else {
      rounded(ctx, x + 24, y + 22, 31, 24, 3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 20, y + 53); ctx.lineTo(x + 59, y + 53); ctx.stroke();
    }
    text(ctx, title, x + 78, y + 34, color, 12, 'left', 850);
    text(ctx, subtitle, x + 78, y + 54, palette.muted, 9, 'left', 650);
  }

  function handshakeMessage(ctx, y, fromLeft, label, explanation, color, active = true) {
    const startX = fromLeft ? 275 : 775;
    const endX = fromLeft ? 775 : 275;
    arrow(ctx, startX, y, endX, y, active ? color : '#cbd7e4', false, active ? 3 : 2);
    const labelX = 525;
    ctx.fillStyle = active ? color : '#9baaba';
    rounded(ctx, labelX - 74, y - 18, 148, 30, 15);
    ctx.fill();
    text(ctx, label, labelX, y + 3, '#fff', 11, 'center', 850);
    text(ctx, explanation, labelX, y + 30, active ? palette.muted : '#a2adba', 10, 'center', 650);
  }

  const handshakeCanvas = document.getElementById('transportHandshakeCanvas');
  const handshakeCaption = document.getElementById('handshakeCaption');
  const transportButtons = [...document.querySelectorAll('[data-transport]')];
  const handshakeCaptions = {
    tcp: [
      '<strong>TCP preparado:</strong> ainda não há conexão. O cliente iniciará o acordo antes de enviar os dados da aplicação.',
      '<strong>SYN:</strong> o cliente pede a abertura da conexão e apresenta informações iniciais para coordenar o fluxo.',
      '<strong>SYN + ACK:</strong> o servidor confirma o pedido e informa que também está pronto para estabelecer a conexão.',
      '<strong>ACK:</strong> o cliente confirma a resposta. Os dois lados agora mantêm o estado da mesma conexão TCP.',
      '<strong>Dados:</strong> com o acordo concluído, a aplicação pode enviar seu conteúdo pelo fluxo confiável e ordenado do TCP.'
    ],
    udp: [
      '<strong>UDP preparado:</strong> não existe uma conexão do protocolo esperando para ser estabelecida.',
      '<strong>Envio direto:</strong> o primeiro datagrama já pode conter os dados da aplicação. Não houve SYN, SYN+ACK ou ACK.',
      '<strong>Resposta opcional:</strong> o servidor pode enviar outro datagrama, mas o UDP não relaciona as mensagens como uma conexão confiável.'
    ]
  };
  let transportMode = 'tcp';
  let handshakeStep = 0;
  let handshakeTimer = null;

  function maxHandshakeStep() {
    return transportMode === 'tcp' ? 4 : 2;
  }

  function updateHandshakeCaption() {
    handshakeCaption.innerHTML = handshakeCaptions[transportMode][handshakeStep];
  }

  function drawHandshake() {
    const { ctx, width, height } = contextFor(handshakeCanvas);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = palette.paper;
    ctx.fillRect(0, 0, width, height);

    const modeColor = transportMode === 'tcp' ? palette.blue : palette.cyan;
    text(ctx, transportMode === 'tcp' ? 'TCP · PRIMEIRO O ACORDO' : 'UDP · PRIMEIRO JÁ PODE SER DADO', 48, 40, palette.navy, 14, 'left', 850);
    text(ctx, `ETAPA ${handshakeStep} DE ${maxHandshakeStep()}`, 1002, 40, modeColor, 10, 'right', 850);
    drawDevice(ctx, 180, 65, 'CLIENTE', 'aplicação de origem', palette.blue, 'client');
    drawDevice(ctx, 870, 65, 'SERVIDOR', 'aplicação de destino', palette.purple, 'server');

    ctx.strokeStyle = '#cdd9e7';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.moveTo(180, 147); ctx.lineTo(180, 567); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(870, 147); ctx.lineTo(870, 567); ctx.stroke();
    ctx.setLineDash([]);

    if (transportMode === 'tcp') {
      if (handshakeStep === 0) statusPill(ctx, 'SEM CONEXÃO', 525, 170, palette.muted);
      if (handshakeStep >= 1) handshakeMessage(ctx, 220, true, 'SYN', '“Quero iniciar uma conexão.”', palette.blue);
      if (handshakeStep >= 2) handshakeMessage(ctx, 315, false, 'SYN + ACK', '“Recebi e também estou pronto.”', palette.purple);
      if (handshakeStep >= 3) handshakeMessage(ctx, 410, true, 'ACK', '“Confirmado: podemos conversar.”', palette.mint);
      if (handshakeStep >= 3) statusPill(ctx, 'CONEXÃO ESTABELECIDA', 525, 465, palette.mint);
      if (handshakeStep >= 4) {
        handshakeMessage(ctx, 520, true, 'DADOS', 'Agora começa o conteúdo da aplicação.', palette.gold);
      } else if (handshakeStep < 3) {
        ctx.fillStyle = '#eef3f9';
        rounded(ctx, 364, 500, 322, 50, 12); ctx.fill();
        text(ctx, 'Os dados aguardam o acordo.', 525, 531, palette.muted, 11, 'center', 750);
      }
    } else {
      statusPill(ctx, 'SEM HANDSHAKE DO UDP', 525, 180, palette.cyan);
      if (handshakeStep >= 1) handshakeMessage(ctx, 300, true, 'DATAGRAMA', 'A primeira mensagem já leva dados.', palette.cyan);
      if (handshakeStep >= 2) handshakeMessage(ctx, 430, false, 'DATAGRAMA', 'Uma resposta pode ser enviada, sem conexão.', palette.purple);
      if (handshakeStep === 0) {
        ctx.fillStyle = '#e7f8fb';
        rounded(ctx, 355, 270, 340, 88, 13); ctx.fill();
        text(ctx, 'Nada precisa ser combinado pelo UDP.', 525, 305, palette.cyan, 12, 'center', 850);
        text(ctx, 'A aplicação já pode enviar um datagrama.', 525, 330, palette.muted, 10, 'center', 650);
      }
    }

    const footer = transportMode === 'tcp'
      ? 'TCP: estado compartilhado + confirmação + entrega ordenada.'
      : 'UDP: mensagens independentes, sem promessa de entrega ou ordem.';
    text(ctx, footer, 525, 598, modeColor, 10, 'center', 750);
  }

  function stopHandshakePlayback() {
    if (handshakeTimer) window.clearInterval(handshakeTimer);
    handshakeTimer = null;
  }

  function selectTransport(mode) {
    stopHandshakePlayback();
    transportMode = mode;
    handshakeStep = 0;
    transportButtons.forEach(button => button.classList.toggle('active', button.dataset.transport === mode));
    updateHandshakeCaption();
    drawHandshake();
  }

  function nextHandshake() {
    handshakeStep = handshakeStep >= maxHandshakeStep() ? 0 : handshakeStep + 1;
    updateHandshakeCaption();
    drawHandshake();
  }

  transportButtons.forEach(button => button.addEventListener('click', () => selectTransport(button.dataset.transport)));
  document.getElementById('nextHandshakeStep').addEventListener('click', () => {
    stopHandshakePlayback();
    nextHandshake();
  });
  document.getElementById('resetHandshake').addEventListener('click', () => {
    stopHandshakePlayback();
    handshakeStep = 0;
    updateHandshakeCaption();
    drawHandshake();
  });
  document.getElementById('playHandshake').addEventListener('click', () => {
    stopHandshakePlayback();
    if (reducedMotion) {
      handshakeStep = maxHandshakeStep();
      updateHandshakeCaption();
      drawHandshake();
      return;
    }
    handshakeStep = 0;
    updateHandshakeCaption();
    drawHandshake();
    handshakeTimer = window.setInterval(() => {
      if (handshakeStep >= maxHandshakeStep()) {
        stopHandshakePlayback();
        return;
      }
      handshakeStep += 1;
      updateHandshakeCaption();
      drawHandshake();
    }, 850);
  });

  const multicastCanvas = document.getElementById('multicastCanvas');
  const multicastCaption = document.getElementById('multicastCaption');
  const distributionButtons = [...document.querySelectorAll('[data-distribution]')];
  const distributionCaptions = {
    unicast: '<strong>Unicast:</strong> a origem mantém três comunicações independentes e envia três cópias do mesmo conteúdo.',
    multicast: '<strong>Multicast:</strong> a origem envia ao endereço do grupo. A rede replica o datagrama nos pontos de divisão e alcança somente os membros.'
  };
  let distributionMode = 'unicast';
  let distributionProgress = 0.08;
  let distributionFrame = null;
  let distributionStart = 0;

  function drawRouter(ctx, x, y, title, subtitle) {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#91a7bd';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 38, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = palette.blue;
    ctx.lineWidth = 2;
    arrow(ctx, x - 18, y, x + 18, y, palette.blue, false, 2);
    arrow(ctx, x, y + 18, x, y - 18, palette.blue, false, 2);
    text(ctx, title, x, y + 62, palette.navy, 10, 'center', 850);
    text(ctx, subtitle, x, y + 78, palette.muted, 9, 'center', 650);
  }

  function drawAudience(ctx, x, y, label, member, color) {
    ctx.fillStyle = member ? '#fff' : '#edf1f5';
    ctx.strokeStyle = member ? color : '#b8c4d0';
    ctx.lineWidth = member ? 2 : 1.5;
    rounded(ctx, x - 66, y - 34, 132, 68, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = member ? `${color}1b` : '#dfe5eb';
    ctx.beginPath(); ctx.arc(x - 38, y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = member ? color : '#92a0ae';
    ctx.beginPath(); ctx.arc(x - 38, y - 4, 5, 0, Math.PI * 2); ctx.fill();
    rounded(ctx, x - 46, y + 3, 16, 8, 4); ctx.fill();
    text(ctx, label, x - 12, y - 2, member ? palette.navy : '#8290a0', 10, 'left', 850);
    text(ctx, member ? 'membro do grupo' : 'fora do grupo', x - 12, y + 15, member ? color : '#8290a0', 8.5, 'left', 650);
  }

  function drawSource(ctx) {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = palette.coral;
    ctx.lineWidth = 2.5;
    rounded(ctx, 55, 264, 175, 102, 15); ctx.fill(); ctx.stroke();
    ctx.fillStyle = `${palette.coral}18`;
    rounded(ctx, 72, 282, 54, 54, 11); ctx.fill();
    ctx.strokeStyle = palette.coral;
    ctx.lineWidth = 2.5;
    rounded(ctx, 84, 294, 30, 22, 3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(80, 323); ctx.lineTo(118, 323); ctx.stroke();
    text(ctx, 'AULA AO VIVO', 137, 304, palette.coral, 11, 'center', 850);
    text(ctx, 'servidor de origem', 137, 326, palette.muted, 9, 'center', 650);
    text(ctx, distributionMode === 'unicast' ? '3 envios' : '1 envio ao grupo', 142, 350, palette.navy, 9, 'center', 800);
  }

  function drawPath(ctx, points, color, width = 3, dashed = false) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.setLineDash(dashed ? [7, 7] : []);
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    points.slice(1).forEach(point => ctx.lineTo(point.x, point.y));
    ctx.stroke();
    ctx.restore();
  }

  function pointOnPath(points, progress) {
    const lengths = [];
    let total = 0;
    for (let index = 1; index < points.length; index += 1) {
      const length = Math.hypot(points[index].x - points[index - 1].x, points[index].y - points[index - 1].y);
      lengths.push(length);
      total += length;
    }
    let distance = Math.max(0, Math.min(1, progress)) * total;
    for (let index = 0; index < lengths.length; index += 1) {
      if (distance <= lengths[index]) {
        const local = lengths[index] === 0 ? 0 : distance / lengths[index];
        return {
          x: points[index].x + (points[index + 1].x - points[index].x) * local,
          y: points[index].y + (points[index + 1].y - points[index].y) * local
        };
      }
      distance -= lengths[index];
    }
    return points[points.length - 1];
  }

  function drawPacket(ctx, position, color, label) {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = color;
    rounded(ctx, position.x - 24, position.y - 14, 48, 28, 7); ctx.fill();
    ctx.shadowBlur = 0;
    text(ctx, label, position.x, position.y + 4, '#fff', 9, 'center', 850);
    ctx.restore();
  }

  function drawMulticast() {
    const { ctx, width, height } = contextFor(multicastCanvas);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = palette.paper;
    ctx.fillRect(0, 0, width, height);
    const isMulticast = distributionMode === 'multicast';
    const modeColor = isMulticast ? palette.cyan : palette.purple;
    text(ctx, isMulticast ? 'MULTICAST · UMA CÓPIA PARA O GRUPO' : 'UNICAST · UMA CÓPIA PARA CADA RECEPTOR', 48, 40, palette.navy, 14, 'left', 850);
    statusPill(ctx, isMulticast ? 'GRUPO 239.1.1.10' : '3 DESTINOS INDIVIDUAIS', 865, 34, modeColor);

    drawSource(ctx);
    drawRouter(ctx, 425, 315, 'ROTEADOR A', 'núcleo da rede');
    drawRouter(ctx, 670, 315, 'ROTEADOR B', 'ponto de divisão');
    const recipients = [
      { x: 930, y: 145, label: 'SALA A', color: palette.blue },
      { x: 930, y: 315, label: 'SALA B', color: palette.mint },
      { x: 930, y: 485, label: 'SALA C', color: palette.gold }
    ];
    recipients.forEach(receiver => drawAudience(ctx, receiver.x, receiver.y, receiver.label, true, receiver.color));
    drawAudience(ctx, 670, 565, 'SALA D', false, palette.muted);

    const start = { x: 230, y: 315 };
    const core = { x: 425, y: 315 };
    const branch = { x: 670, y: 315 };
    const paths = recipients.map(receiver => [start, core, branch, { x: 820, y: receiver.y }, { x: 864, y: receiver.y }]);

    if (!isMulticast) {
      const colors = [palette.blue, palette.mint, palette.gold];
      paths.forEach((path, index) => {
        const shifted = path.map((point, pointIndex) => pointIndex < 3 ? { x: point.x, y: point.y + (index - 1) * 12 } : point);
        drawPath(ctx, shifted, `${colors[index]}9f`, 3);
        drawPacket(ctx, pointOnPath(shifted, distributionProgress), colors[index], String(index + 1));
      });
      text(ctx, 'A origem precisa produzir 3 cópias', 330, 392, palette.purple, 10, 'center', 800);
    } else {
      const trunk = [start, core, branch];
      drawPath(ctx, trunk, palette.cyan, 5);
      paths.forEach((path, index) => drawPath(ctx, path.slice(2), recipients[index].color, 3));
      if (distributionProgress <= 0.56) {
        drawPacket(ctx, pointOnPath(trunk, distributionProgress / 0.56), palette.cyan, 'G');
      } else {
        const branchProgress = (distributionProgress - 0.56) / 0.44;
        paths.forEach((path, index) => drawPacket(ctx, pointOnPath(path.slice(2), branchProgress), recipients[index].color, 'G'));
      }
      text(ctx, '1 datagrama até o ponto de divisão', 430, 392, palette.cyan, 10, 'center', 800);
      text(ctx, 'A rede replica', 670, 248, palette.cyan, 9, 'center', 850);
      ctx.strokeStyle = '#b8c5d2';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.moveTo(670, 523); ctx.lineTo(670, 505); ctx.stroke();
      ctx.setLineDash([]);
      text(ctx, 'não entrou no grupo', 670, 624, palette.muted, 9, 'center', 700);
    }

    text(ctx, isMulticast ? '1 envio na origem · 3 receptores membros' : '3 envios na origem · 3 comunicações independentes', 525, 625, modeColor, 10, 'center', 800);
  }

  function stopDistributionAnimation() {
    if (distributionFrame) cancelAnimationFrame(distributionFrame);
    distributionFrame = null;
  }

  function selectDistribution(mode) {
    stopDistributionAnimation();
    distributionMode = mode;
    distributionProgress = 0.08;
    distributionButtons.forEach(button => button.classList.toggle('active', button.dataset.distribution === mode));
    multicastCaption.innerHTML = distributionCaptions[mode];
    drawMulticast();
  }

  function animateDistribution(now) {
    distributionProgress = Math.min(1, (now - distributionStart) / 1900);
    drawMulticast();
    if (distributionProgress < 1) distributionFrame = requestAnimationFrame(animateDistribution);
    else distributionFrame = null;
  }

  distributionButtons.forEach(button => button.addEventListener('click', () => selectDistribution(button.dataset.distribution)));
  document.getElementById('playDistribution').addEventListener('click', () => {
    stopDistributionAnimation();
    if (reducedMotion) {
      distributionProgress = 1;
      drawMulticast();
      return;
    }
    distributionProgress = 0;
    distributionStart = performance.now();
    distributionFrame = requestAnimationFrame(animateDistribution);
  });

  document.getElementById('revealUdpAnswer').addEventListener('click', event => {
    const answer = document.getElementById('udpAnswer');
    const visible = answer.classList.toggle('is-visible');
    event.currentTarget.textContent = visible ? 'Ocultar raciocínio' : 'Ver raciocínio';
  });

  function drawAll() {
    drawHandshake();
    drawMulticast();
  }

  window.addEventListener('resize', drawAll);
  updateHandshakeCaption();
  drawAll();
})();
