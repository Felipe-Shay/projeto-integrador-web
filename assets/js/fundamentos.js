(() => {
  const palette = { navy: '#102849', blue: '#1769e0', cyan: '#11a9c7', purple: '#8b5fd3', coral: '#f56c61', muted: '#607086', line: '#d5e2f1', paper: '#f8fbff', gold: '#edb948', mint: '#2fbf9f' };
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function contextFor(canvas) {
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const baseWidth = Number(canvas.dataset.baseWidth || canvas.getAttribute('width'));
    const baseHeight = Number(canvas.dataset.baseHeight || canvas.getAttribute('height'));
    canvas.dataset.baseWidth = baseWidth;
    canvas.dataset.baseHeight = baseHeight;
    const renderWidth = Math.max(1, Math.round(rect.width * ratio));
    const renderHeight = Math.round(renderWidth * baseHeight / baseWidth);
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

  const layers = [
    { name: 'Aplicação', color: palette.blue, unit: 'Dados / mensagem', examples: 'HTTP · DNS · SMTP · MQTT', description: 'Concentra os serviços consumidos pelos programas. No TCP/IP, reúne grande parte das responsabilidades superiores que o OSI divide em três camadas.' },
    { name: 'Transporte', color: palette.purple, unit: 'Segmento / datagrama', examples: 'TCP · UDP · portas', description: 'Realiza a comunicação entre processos. TCP oferece fluxo confiável e ordenado; UDP envia datagramas sem criar essa garantia.' },
    { name: 'Internet', color: palette.coral, unit: 'Pacote IP', examples: 'IPv4 · IPv6 · ICMP', description: 'Endereça hosts e encaminha pacotes entre redes. Roteadores escolhem o próximo salto examinando o endereço IP.' },
    { name: 'Acesso à rede', color: palette.cyan, unit: 'Quadro / bits', examples: 'Ethernet · Wi‑Fi · fibra', description: 'Entrega dados pelo enlace atual e os representa no meio físico. O quadro pode mudar a cada salto do caminho.' }
  ];
  const osi = ['Aplicação', 'Apresentação', 'Sessão', 'Transporte', 'Rede', 'Enlace', 'Física'];
  let selectedLayer = 0;
  const layersCanvas = document.getElementById('layersCanvas');
  const layerControls = document.getElementById('layerControls');
  const layerCaption = document.getElementById('layerCaption');

  function drawLayers() {
    const { ctx, width, height } = contextFor(layersCanvas);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = palette.paper;
    ctx.fillRect(0, 0, width, height);
    text(ctx, 'MODELO OSI', 215, 45, palette.navy, 17, 'center', 800);
    text(ctx, 'PILHA TCP/IP', 720, 45, palette.navy, 17, 'center', 800);
    text(ctx, '7 camadas de referência', 215, 66, palette.muted, 12, 'center', 600);
    text(ctx, '4 camadas operacionais', 720, 66, palette.muted, 12, 'center', 600);

    osi.forEach((name, index) => {
      const y = 88 + index * 64;
      const related = index < 3 ? 0 : index === 3 ? 1 : index === 4 ? 2 : 3;
      const active = related === selectedLayer;
      ctx.fillStyle = active ? '#fff' : '#edf3fa';
      ctx.strokeStyle = active ? layers[related].color : palette.line;
      ctx.lineWidth = active ? 3 : 1;
      rounded(ctx, 70, y, 290, 46, 9); ctx.fill(); ctx.stroke();
      text(ctx, `${7 - index}`, 94, y + 29, active ? layers[related].color : '#8a98aa', 12, 'center', 800);
      text(ctx, name, 215, y + 29, active ? layers[related].color : palette.muted, 14, 'center', 700);
    });

    const tcp = [
      { name: 'Aplicação', index: 0, rows: 3 },
      { name: 'Transporte', index: 1, rows: 1 },
      { name: 'Internet', index: 2, rows: 1 },
      { name: 'Acesso à rede', index: 3, rows: 2 }
    ];
    let tcpY = 88;
    tcp.forEach(layer => {
      const boxHeight = layer.rows * 64 - 18;
      const active = layer.index === selectedLayer;
      ctx.fillStyle = active ? '#fff' : '#edf3fa';
      ctx.strokeStyle = active ? layers[layer.index].color : palette.line;
      ctx.lineWidth = active ? 3 : 1;
      rounded(ctx, 565, tcpY, 310, boxHeight, 10); ctx.fill(); ctx.stroke();
      text(ctx, layer.name, 720, tcpY + boxHeight / 2 - 3, active ? layers[layer.index].color : palette.muted, 16, 'center', 800);
      text(ctx, layers[layer.index].unit, 720, tcpY + boxHeight / 2 + 20, active ? layers[layer.index].color : '#8492a5', 11, 'center', 600);
      tcpY += layer.rows * 64;
    });

    ctx.strokeStyle = layers[selectedLayer].color;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    const mapY = selectedLayer === 0 ? 166 : selectedLayer === 1 ? 299 : selectedLayer === 2 ? 363 : 441;
    ctx.beginPath(); ctx.moveTo(370, mapY); ctx.lineTo(552, mapY); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = layers[selectedLayer].color;
    rounded(ctx, 70, 555, 805, 42, 11); ctx.fill(); ctx.stroke();
    text(ctx, `${layers[selectedLayer].examples}  ·  ${layers[selectedLayer].unit}`, 472, 582, layers[selectedLayer].color, 13, 'center', 750);
  }

  layers.forEach((layer, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `control-button${index === 0 ? ' active' : ''}`;
    button.textContent = layer.name;
    button.addEventListener('click', () => {
      selectedLayer = index;
      [...layerControls.children].forEach((item, itemIndex) => item.classList.toggle('active', itemIndex === index));
      layerCaption.innerHTML = `<strong>${layer.name} — ${layer.unit}:</strong> ${layer.description}`;
      drawLayers();
    });
    layerControls.appendChild(button);
  });

  const encapsulationCanvas = document.getElementById('encapsulationCanvas');
  const encapsulationCaption = document.getElementById('encapsulationCaption');
  const stageDescriptions = [
    '<strong>Dados da aplicação:</strong> a mensagem original ainda não possui informações de transporte ou endereçamento IP.',
    '<strong>Segmento TCP:</strong> o cabeçalho de transporte acrescenta portas, sequência, confirmações e flags.',
    '<strong>Pacote IP:</strong> o cabeçalho IP acrescenta endereços lógicos e campos usados no encaminhamento.',
    '<strong>Quadro de enlace:</strong> cabeçalho e trailer preparam a transmissão somente pelo enlace atual.',
    '<strong>Bits no meio físico:</strong> o quadro é representado por sinais elétricos, luminosos ou de rádio.'
  ];
  let encapsulationStage = 0;
  let sequenceTimer = null;

  function box(ctx, x, y, width, height, fill, label, labelColor = '#fff') {
    ctx.fillStyle = fill; rounded(ctx, x, y, width, height, 8); ctx.fill();
    text(ctx, label, x + width / 2, y + height / 2 + 5, labelColor, 12, 'center', 800);
  }

  function downArrow(ctx, x, y, color) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 7, y + 20); ctx.lineTo(x, y + 29); ctx.lineTo(x + 7, y + 20); ctx.fill();
  }

  function drawEncapsulation() {
    const { ctx, width, height } = contextFor(encapsulationCanvas);
    ctx.clearRect(0, 0, width, height); ctx.fillStyle = palette.paper; ctx.fillRect(0, 0, width, height);
    const stages = [
      { y: 38, layer: 'APLICAÇÃO', unit: 'Dados', color: palette.blue, parts: [['MENSAGEM DA APLICAÇÃO', 420, palette.blue]] },
      { y: 132, layer: 'TRANSPORTE', unit: 'Segmento', color: palette.purple, parts: [['TCP', 110, palette.purple], ['DADOS', 310, palette.blue]] },
      { y: 226, layer: 'INTERNET', unit: 'Pacote', color: palette.coral, parts: [['IP', 90, palette.coral], ['TCP', 90, palette.purple], ['DADOS', 240, palette.blue]] },
      { y: 320, layer: 'ACESSO À REDE', unit: 'Quadro', color: palette.cyan, parts: [['ETH', 80, palette.cyan], ['IP', 75, palette.coral], ['TCP', 75, palette.purple], ['DADOS', 150, palette.blue], ['FCS', 40, '#52869b']] },
      { y: 414, layer: 'FÍSICA', unit: 'Bits', color: palette.gold, parts: [['01001101  11001010  00110101  10110010', 420, '#253c5f']] }
    ];
    stages.forEach((stage, index) => {
      const visible = index <= encapsulationStage;
      ctx.globalAlpha = visible ? 1 : .18;
      text(ctx, stage.layer, 85, stage.y + 24, visible ? stage.color : palette.muted, 11, 'left', 800);
      text(ctx, stage.unit, 85, stage.y + 44, palette.muted, 11, 'left', 600);
      let x = 315;
      stage.parts.forEach(part => { box(ctx, x, stage.y, part[1], 52, part[2], part[0]); x += part[1]; });
      if (index < stages.length - 1) downArrow(ctx, 525, stage.y + 57, visible && index < encapsulationStage ? stage.color : palette.line);
      ctx.globalAlpha = 1;
    });
    text(ctx, 'Cada linha contém tudo o que veio da camada superior.', 525, 505, palette.muted, 12, 'center', 600);
  }

  function setEncapsulationStage(stage) {
    encapsulationStage = Math.max(0, Math.min(4, stage));
    encapsulationCaption.innerHTML = stageDescriptions[encapsulationStage];
    drawEncapsulation();
  }
  document.getElementById('nextEnvelope').addEventListener('click', () => setEncapsulationStage(encapsulationStage === 4 ? 0 : encapsulationStage + 1));
  document.getElementById('resetEncapsulation').addEventListener('click', () => { clearInterval(sequenceTimer); setEncapsulationStage(0); });
  document.getElementById('playEncapsulation').addEventListener('click', () => {
    clearInterval(sequenceTimer); setEncapsulationStage(0);
    if (reducedMotion) { setEncapsulationStage(4); return; }
    sequenceTimer = setInterval(() => {
      if (encapsulationStage >= 4) { clearInterval(sequenceTimer); return; }
      setEncapsulationStage(encapsulationStage + 1);
    }, 850);
  });

  const dnsRouteCanvas = document.getElementById('dnsRouteCanvas');
  const dnsRouteCaption = document.getElementById('dnsRouteCaption');
  const dnsStages = [
    '<strong>Início:</strong> o navegador conhece o nome <code>www.exemplo.com</code>, mas ainda precisa descobrir qual endereço IP usar.',
    '<strong>1. Pedido ao resolvedor:</strong> o dispositivo pergunta ao resolvedor DNS configurado — normalmente fornecido pela rede ou escolhido pelo usuário.',
    '<strong>2. Servidor raiz:</strong> sem resposta em cache, o resolvedor pergunta onde encontrar informações sobre o domínio de topo <code>.com</code>.',
    '<strong>3. Servidor do TLD:</strong> o resolvedor consulta <code>.com</code> e recebe a indicação do servidor autoritativo de <code>exemplo.com</code>.',
    '<strong>4. Servidor autoritativo:</strong> o resolvedor solicita o registro de <code>www.exemplo.com</code> à fonte responsável pela zona.',
    '<strong>5. Resposta DNS:</strong> o IP <code>203.0.113.20</code> volta ao cliente e pode ser mantido em cache durante o TTL.',
    '<strong>6. Gateway local:</strong> agora com um IP de destino, o cliente envia o pacote ao roteador de sua rede local.',
    '<strong>7. Provedor de acesso:</strong> o pacote entra na rede do ISP, que consulta suas tabelas para escolher o próximo salto.',
    '<strong>8. Trânsito ou ponto de troca:</strong> políticas de roteamento interligam Sistemas Autônomos; o caminho não é escolhido pelo DNS.',
    '<strong>9. Rede de destino:</strong> o prefixo anunciado conduz o pacote ao Sistema Autônomo que hospeda o endereço procurado.',
    '<strong>10. Servidor alcançado:</strong> a rede de destino entrega o pacote ao servidor <code>203.0.113.20</code>. A resposta pode seguir outro caminho.'
  ];
  let dnsRouteStage = 0;
  let dnsRouteTimer = null;

  function networkNode(ctx, x, y, width, height, title, subtitle, color, active) {
    ctx.fillStyle = active ? '#fff' : '#edf3fa';
    ctx.strokeStyle = active ? color : palette.line;
    ctx.lineWidth = active ? 3 : 1;
    rounded(ctx, x, y, width, height, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = active ? color : '#a8b5c5';
    ctx.beginPath(); ctx.arc(x + 22, y + 22, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, title, x + 39, y + 25, active ? color : palette.navy, 12, 'left', 800);
    text(ctx, subtitle, x + width / 2, y + height - 13, palette.muted, 10, 'center', 600);
  }

  function networkConnection(ctx, x1, y1, x2, y2, active, color, dashed = false) {
    ctx.strokeStyle = active ? color : palette.line;
    ctx.fillStyle = active ? color : palette.line;
    ctx.lineWidth = active ? 3 : 1.5;
    ctx.setLineDash(dashed ? [6, 5] : []);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 9 * Math.cos(angle - Math.PI / 6), y2 - 9 * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - 9 * Math.cos(angle + Math.PI / 6), y2 - 9 * Math.sin(angle + Math.PI / 6));
    ctx.closePath(); ctx.fill();
  }

  function drawDnsRoute() {
    const { ctx, width, height } = contextFor(dnsRouteCanvas);
    ctx.clearRect(0, 0, width, height); ctx.fillStyle = palette.paper; ctx.fillRect(0, 0, width, height);
    text(ctx, 'ETAPA 1 · RESOLUÇÃO DE NOME', 55, 36, palette.blue, 13, 'left', 850);
    text(ctx, 'DNS responde “qual é o IP?”', 905, 36, palette.muted, 12, 'right', 650);

    const dnsNodes = [
      { x: 55, y: 86, w: 145, h: 70, title: 'Navegador', sub: 'www.exemplo.com', color: palette.blue, stage: 1 },
      { x: 270, y: 86, w: 150, h: 70, title: 'Resolvedor', sub: 'cache + consultas', color: palette.purple, stage: 1 },
      { x: 490, y: 58, w: 130, h: 62, title: 'Raiz', sub: 'onde está .com?', color: palette.coral, stage: 2 },
      { x: 490, y: 145, w: 130, h: 62, title: 'TLD .com', sub: 'onde está a zona?', color: palette.gold, stage: 3 },
      { x: 710, y: 102, w: 190, h: 70, title: 'Autoritativo', sub: '203.0.113.20 · TTL 300', color: palette.mint, stage: 4 }
    ];
    dnsNodes.forEach(node => networkNode(ctx, node.x, node.y, node.w, node.h, node.title, node.sub, node.color, dnsRouteStage >= node.stage && dnsRouteStage <= 5));
    networkConnection(ctx, 200, 121, 270, 121, dnsRouteStage === 1, palette.blue);
    networkConnection(ctx, 420, 106, 490, 89, dnsRouteStage === 2, palette.coral);
    networkConnection(ctx, 420, 125, 490, 176, dnsRouteStage === 3, palette.gold);
    networkConnection(ctx, 620, 176, 710, 143, dnsRouteStage === 4, palette.mint);
    networkConnection(ctx, 710, 117, 420, 117, dnsRouteStage === 5, palette.mint, true);
    networkConnection(ctx, 270, 143, 200, 143, dnsRouteStage === 5, palette.mint, true);
    if (dnsRouteStage === 5) text(ctx, 'IP 203.0.113.20', 340, 104, palette.mint, 11, 'center', 800);

    ctx.strokeStyle = '#cbd8e8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(55, 252); ctx.lineTo(905, 252); ctx.stroke();
    text(ctx, 'ETAPA 2 · ENCAMINHAMENTO', 55, 286, palette.coral, 13, 'left', 850);
    text(ctx, 'Cada roteador responde “qual é o próximo salto?”', 905, 286, palette.muted, 12, 'right', 650);
    const routeNodes = [
      { x: 45, title: 'Cliente', sub: 'IP de origem', color: palette.blue, stage: 6 },
      { x: 200, title: 'Gateway', sub: 'rede local', color: palette.cyan, stage: 6 },
      { x: 355, title: 'ISP', sub: 'AS de acesso', color: palette.purple, stage: 7 },
      { x: 510, title: 'IXP / trânsito', sub: 'entre ASes', color: palette.gold, stage: 8 },
      { x: 665, title: 'Rede destino', sub: 'prefixo BGP', color: palette.coral, stage: 9 },
      { x: 820, title: 'Servidor', sub: '203.0.113.20', color: palette.mint, stage: 10 }
    ];
    routeNodes.forEach(node => networkNode(ctx, node.x, 350, 115, 78, node.title, node.sub, node.color, dnsRouteStage >= node.stage));
    for (let index = 0; index < routeNodes.length - 1; index++) {
      networkConnection(ctx, routeNodes[index].x + 115, 389, routeNodes[index + 1].x, 389, dnsRouteStage === index + 6, routeNodes[index + 1].color);
    }
    ctx.fillStyle = '#fff'; ctx.strokeStyle = dnsRouteStage <= 5 ? palette.blue : palette.coral; ctx.lineWidth = 2;
    rounded(ctx, 145, 478, 670, 55, 12); ctx.fill(); ctx.stroke();
    const status = dnsRouteStage <= 5 ? 'DNS ENTREGA UM ENDEREÇO IP' : 'ROTEAMENTO ENTREGA O PACOTE AO PRÓXIMO SALTO';
    text(ctx, status, 480, 501, dnsRouteStage <= 5 ? palette.blue : palette.coral, 13, 'center', 850);
    text(ctx, dnsRouteStage <= 5 ? 'Nome → endereço' : 'Endereço → caminho', 480, 520, palette.muted, 11, 'center', 650);
    text(ctx, 'Diagrama conceitual: caches, anycast, NAT, firewalls e caminhos alternativos foram omitidos.', 480, 562, palette.muted, 10, 'center', 600);
  }

  function setDnsRouteStage(stage) {
    dnsRouteStage = Math.max(0, Math.min(10, stage));
    dnsRouteCaption.innerHTML = dnsStages[dnsRouteStage];
    drawDnsRoute();
  }
  function playDnsRoute(start, end) {
    clearInterval(dnsRouteTimer); setDnsRouteStage(start);
    if (reducedMotion) { setDnsRouteStage(end); return; }
    dnsRouteTimer = setInterval(() => {
      if (dnsRouteStage >= end) { clearInterval(dnsRouteTimer); return; }
      setDnsRouteStage(dnsRouteStage + 1);
    }, 900);
  }
  document.getElementById('resolveDns').addEventListener('click', () => playDnsRoute(0, 5));
  document.getElementById('traceRoute').addEventListener('click', () => playDnsRoute(5, 10));
  document.getElementById('playDnsRoute').addEventListener('click', () => playDnsRoute(0, 10));
  document.getElementById('resetDnsRoute').addEventListener('click', () => { clearInterval(dnsRouteTimer); setDnsRouteStage(0); });

  const orbitCanvas = document.getElementById('orbitCanvas');
  const orbitCaption = document.getElementById('orbitCaption');
  const orbitToggle = document.getElementById('toggleOrbitAnimation');
  const orbitButtons = [...document.querySelectorAll('[data-orbit]')];
  const orbitOutputs = {
    altitude: document.getElementById('orbitAltitude'),
    period: document.getElementById('orbitPeriod'),
    angular: document.getElementById('orbitAngular'),
    linear: document.getElementById('orbitLinear'),
    escape: document.getElementById('orbitEscape'),
    coverage: document.getElementById('orbitCoverage'),
    latency: document.getElementById('orbitLatency')
  };
  const earthRadiusKm = 6371;
  const gravitationalParameter = 398600.4418;
  const lightSpeedKmS = 299792.458;
  const siderealDaySeconds = 86164.0905;
  const earthAngularSpeed = Math.PI * 2 / siderealDaySeconds;
  const simulationSpeed = 1200;
  const numberPt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
  const orbitPresets = {
    leo: {
      label: 'LEO · tipo Starlink', shortLabel: 'LEO', altitude: 550, visualRadius: 178, color: palette.cyan,
      caption: '<strong>LEO · órbita terrestre baixa:</strong> o satélite completa a volta muito mais rápido que a rotação da Terra e deixa de enxergar uma região em poucos minutos. A continuidade depende de vários satélites e da troca automática da conexão entre eles.'
    },
    meo: {
      label: 'MEO · navegação', shortLabel: 'MEO', altitude: 20200, visualRadius: 238, color: palette.gold,
      caption: '<strong>MEO · órbita terrestre média:</strong> oferece um compromisso entre a grande cobertura de GEO e o menor atraso de LEO. Sistemas globais de navegação usam constelações MEO para que vários satélites estejam visíveis ao mesmo tempo.'
    },
    geo: {
      label: 'GEO · geoestacionária', shortLabel: 'GEO', altitude: 35786, visualRadius: 298, color: palette.coral,
      caption: '<strong>GEO · órbita geoestacionária:</strong> satélite e Terra possuem praticamente a mesma velocidade angular. Na órbita circular equatorial, eles permanecem alinhados e o satélite parece parado para quem observa do solo.'
    }
  };
  const orbitPhysics = Object.fromEntries(Object.entries(orbitPresets).map(([key, preset]) => {
    const radius = earthRadiusKm + preset.altitude;
    const angularSpeed = Math.sqrt(gravitationalParameter / radius ** 3);
    const horizonAngle = Math.acos(earthRadiusKm / radius);
    return [key, {
      radius,
      angularSpeed,
      period: Math.PI * 2 / angularSpeed,
      orbitalSpeed: Math.sqrt(gravitationalParameter / radius),
      escapeSpeed: Math.sqrt(2 * gravitationalParameter / radius),
      horizonAngle,
      visibleFraction: (1 - Math.cos(horizonAngle)) / 2,
      footprintDiameter: 2 * earthRadiusKm * horizonAngle,
      verticalRttMs: 4 * preset.altitude / lightSpeedKmS * 1000
    }];
  }));
  let selectedOrbit = 'leo';
  let orbitRunning = !reducedMotion;
  let orbitFrame = null;
  let orbitLastTime = performance.now();
  let earthAngle = -0.68;
  const orbitAngles = { leo: earthAngle, meo: earthAngle, geo: earthAngle };

  function formatPeriod(seconds) {
    if (seconds < 7200) return `${(seconds / 60).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} min`;
    return `${(seconds / 3600).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} h`;
  }

  function drawOrbitRing(ctx, centerX, centerY, preset, active) {
    ctx.save();
    ctx.strokeStyle = active ? preset.color : 'rgba(151, 180, 215, .26)';
    ctx.lineWidth = active ? 3 : 1.2;
    ctx.setLineDash(active ? [] : [5, 8]);
    ctx.beginPath();
    ctx.arc(centerX, centerY, preset.visualRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, preset.shortLabel, centerX, centerY - preset.visualRadius + 18, active ? preset.color : '#7890aa', 11, 'center', 850);
    ctx.restore();
  }

  function drawEarth(ctx, centerX, centerY, radius) {
    ctx.save();
    ctx.shadowColor = 'rgba(44, 178, 230, .42)';
    ctx.shadowBlur = 28;
    const ocean = ctx.createRadialGradient(centerX - 38, centerY - 44, 8, centerX, centerY, radius);
    ocean.addColorStop(0, '#5dd8f0');
    ocean.addColorStop(.42, '#147bab');
    ocean.addColorStop(1, '#082d58');
    ctx.fillStyle = ocean;
    ctx.beginPath(); ctx.arc(centerX, centerY, radius, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.arc(centerX, centerY, radius - 1, 0, Math.PI * 2); ctx.clip();

    ctx.translate(centerX, centerY);
    ctx.rotate(earthAngle);
    ctx.fillStyle = '#7ecb86';
    ctx.strokeStyle = '#a8dda0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-72, -66); ctx.bezierCurveTo(-37, -92, -10, -70, -18, -42); ctx.bezierCurveTo(-25, -19, 2, -6, -12, 16); ctx.bezierCurveTo(-27, 31, -57, 5, -65, -14); ctx.bezierCurveTo(-87, -29, -91, -49, -72, -66); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(24, -48); ctx.bezierCurveTo(56, -64, 89, -35, 77, -11); ctx.bezierCurveTo(68, 4, 46, 2, 49, 23); ctx.bezierCurveTo(51, 48, 26, 80, 8, 59); ctx.bezierCurveTo(-7, 42, 4, 16, -5, 2); ctx.bezierCurveTo(-18, -18, 5, -35, 24, -48); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(83, 59, 18, 10, .35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.rotate(-earthAngle);

    ctx.strokeStyle = 'rgba(205, 240, 249, .34)';
    ctx.lineWidth = 1;
    [-58, -30, 0, 30, 58].forEach(offset => {
      const halfWidth = Math.sqrt(Math.max(0, radius ** 2 - offset ** 2));
      ctx.beginPath(); ctx.ellipse(0, offset, halfWidth, Math.max(4, halfWidth * .22), 0, 0, Math.PI * 2); ctx.stroke();
    });
    [-70, -35, 0, 35, 70].forEach(offset => {
      ctx.beginPath(); ctx.ellipse(0, 0, Math.max(8, radius * Math.cos(offset * Math.PI / 180)), radius, 0, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.restore();

    ctx.strokeStyle = 'rgba(124, 220, 242, .76)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(centerX, centerY, radius + 2, 0, Math.PI * 2); ctx.stroke();
  }

  function drawSatellite(ctx, x, y, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);
    ctx.shadowColor = color;
    ctx.shadowBlur = 15;
    ctx.fillStyle = color;
    rounded(ctx, -13, -10, 26, 20, 5); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#72a9dd';
    ctx.strokeStyle = '#b9d7f2';
    ctx.lineWidth = 1;
    rounded(ctx, -42, -8, 25, 16, 2); ctx.fill(); ctx.stroke();
    rounded(ctx, 17, -8, 25, 16, 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#d7ecff';
    ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(-13, 0); ctx.moveTo(13, 0); ctx.lineTo(17, 0); ctx.stroke();
    ctx.fillStyle = '#f4f9ff';
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawOrbitMetric(ctx, label, value, x, y, color) {
    text(ctx, label.toUpperCase(), x, y, '#89a5c3', 10, 'left', 800);
    text(ctx, value, x, y + 25, color, 18, 'left', 850);
  }

  function drawOrbit() {
    if (!orbitCanvas) return;
    const { ctx, width, height } = contextFor(orbitCanvas);
    const preset = orbitPresets[selectedOrbit];
    const physics = orbitPhysics[selectedOrbit];
    const centerX = 352;
    const centerY = 330;
    const globeRadius = 116;
    ctx.clearRect(0, 0, width, height);
    const background = ctx.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, '#06172e');
    background.addColorStop(1, '#102c4d');
    ctx.fillStyle = background; ctx.fillRect(0, 0, width, height);

    for (let index = 0; index < 66; index += 1) {
      const x = (index * 137 + 29) % 710;
      const y = (index * 79 + 47) % height;
      const size = index % 9 === 0 ? 1.7 : .8;
      ctx.fillStyle = `rgba(220, 239, 255, ${index % 5 === 0 ? .72 : .34})`;
      ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill();
    }

    Object.entries(orbitPresets).forEach(([key, item]) => drawOrbitRing(ctx, centerX, centerY, item, key === selectedOrbit));

    const angle = orbitAngles[selectedOrbit];
    const satelliteX = centerX + Math.cos(angle) * preset.visualRadius;
    const satelliteY = centerY + Math.sin(angle) * preset.visualRadius;
    const firstTangent = angle - physics.horizonAngle;
    const secondTangent = angle + physics.horizonAngle;
    const tangentA = { x: centerX + Math.cos(firstTangent) * globeRadius, y: centerY + Math.sin(firstTangent) * globeRadius };
    const tangentB = { x: centerX + Math.cos(secondTangent) * globeRadius, y: centerY + Math.sin(secondTangent) * globeRadius };

    ctx.fillStyle = `${preset.color}26`;
    ctx.beginPath(); ctx.moveTo(centerX, centerY); ctx.arc(centerX, centerY, globeRadius, firstTangent, secondTangent); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `${preset.color}a8`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(satelliteX, satelliteY); ctx.lineTo(tangentA.x, tangentA.y); ctx.moveTo(satelliteX, satelliteY); ctx.lineTo(tangentB.x, tangentB.y); ctx.stroke();
    ctx.setLineDash([]);
    drawEarth(ctx, centerX, centerY, globeRadius);
    ctx.fillStyle = `${preset.color}2b`;
    ctx.beginPath(); ctx.moveTo(centerX, centerY); ctx.arc(centerX, centerY, globeRadius, firstTangent, secondTangent); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = preset.color; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(centerX, centerY, globeRadius + 6, firstTangent, secondTangent); ctx.stroke(); ctx.lineCap = 'butt';

    const cityX = centerX + Math.cos(earthAngle) * (globeRadius + 2);
    const cityY = centerY + Math.sin(earthAngle) * (globeRadius + 2);
    const subpointX = centerX + Math.cos(angle) * (globeRadius + 2);
    const subpointY = centerY + Math.sin(angle) * (globeRadius + 2);
    ctx.fillStyle = palette.gold; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cityX, cityY, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = preset.color;
    ctx.beginPath(); ctx.arc(subpointX, subpointY, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    drawSatellite(ctx, satelliteX, satelliteY, angle, preset.color);

    text(ctx, 'ponto fixo na Terra', cityX + (Math.cos(earthAngle) >= 0 ? 12 : -12), cityY - 10, '#f8d87d', 10, Math.cos(earthAngle) >= 0 ? 'left' : 'right', 750);
    text(ctx, 'área visível até o horizonte', 352, 624, '#96afc9', 11, 'center', 650);
    ctx.strokeStyle = preset.color; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(246, 619); ctx.lineTo(272, 619); ctx.stroke();

    ctx.fillStyle = 'rgba(7, 24, 46, .88)';
    ctx.strokeStyle = 'rgba(132, 176, 218, .28)';
    ctx.lineWidth = 1;
    rounded(ctx, 718, 55, 335, 620, 18); ctx.fill(); ctx.stroke();
    text(ctx, preset.label, 752, 98, preset.color, 21, 'left', 850);
    text(ctx, 'distâncias orbitais fora de escala', 752, 120, '#849fbb', 10, 'left', 650);
    ctx.strokeStyle = 'rgba(137, 169, 201, .25)'; ctx.beginPath(); ctx.moveTo(752, 141); ctx.lineTo(1019, 141); ctx.stroke();

    drawOrbitMetric(ctx, 'Período', formatPeriod(physics.period), 752, 174, '#eef7ff');
    drawOrbitMetric(ctx, 'Velocidade angular', `${(physics.angularSpeed * 180 / Math.PI).toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}°/s`, 752, 234, preset.color);
    drawOrbitMetric(ctx, 'Velocidade linear orbital', `${physics.orbitalSpeed.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} km/s`, 752, 294, '#eef7ff');
    drawOrbitMetric(ctx, 'Velocidade de escape', `${physics.escapeSpeed.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} km/s`, 752, 354, palette.gold);
    drawOrbitMetric(ctx, 'Diâmetro sobre a superfície', `${numberPt.format(physics.footprintDiameter)} km`, 752, 414, '#eef7ff');
    drawOrbitMetric(ctx, 'RTT vertical mínimo', `${physics.verticalRttMs.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ms`, 752, 474, preset.color);

    text(ctx, 'FRAÇÃO MÁXIMA DA TERRA VISÍVEL', 752, 538, '#89a5c3', 10, 'left', 800);
    ctx.fillStyle = 'rgba(133, 169, 203, .2)'; rounded(ctx, 752, 553, 267, 14, 7); ctx.fill();
    ctx.fillStyle = preset.color; rounded(ctx, 752, 553, Math.max(8, 267 * physics.visibleFraction / .5), 14, 7); ctx.fill();
    text(ctx, `${(physics.visibleFraction * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`, 1019, 591, preset.color, 19, 'right', 850);
    text(ctx, 'O limite real costuma ser menor:', 752, 618, '#a9bdd2', 10, 'left', 650);
    text(ctx, 'antena, relevo e elevação mínima importam.', 752, 635, '#a9bdd2', 10, 'left', 650);

    const sameLongitude = Math.abs(Math.atan2(Math.sin(angle - earthAngle), Math.cos(angle - earthAngle))) < .055;
    if (selectedOrbit === 'geo' && sameLongitude) {
      ctx.fillStyle = 'rgba(47, 191, 159, .14)'; ctx.strokeStyle = palette.mint;
      rounded(ctx, 185, 24, 334, 42, 21); ctx.fill(); ctx.stroke();
      text(ctx, 'GEO acompanha a rotação: mesma longitude', 352, 51, '#73e2c7', 12, 'center', 800);
    } else {
      ctx.fillStyle = 'rgba(17, 169, 199, .12)'; ctx.strokeStyle = 'rgba(81, 197, 220, .55)';
      rounded(ctx, 199, 24, 306, 42, 21); ctx.fill(); ctx.stroke();
      text(ctx, `${preset.shortLabel} desloca-se em relação ao solo`, 352, 51, '#85d8e8', 12, 'center', 800);
    }
  }

  function updateOrbitReadout() {
    const preset = orbitPresets[selectedOrbit];
    const physics = orbitPhysics[selectedOrbit];
    orbitOutputs.altitude.textContent = `${numberPt.format(preset.altitude)} km`;
    orbitOutputs.period.textContent = formatPeriod(physics.period);
    orbitOutputs.angular.textContent = `${(physics.angularSpeed * 180 / Math.PI).toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}°/s`;
    orbitOutputs.linear.textContent = `${physics.orbitalSpeed.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} km/s`;
    orbitOutputs.escape.textContent = `${physics.escapeSpeed.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} km/s`;
    orbitOutputs.coverage.textContent = `${(physics.visibleFraction * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
    orbitOutputs.latency.textContent = `${physics.verticalRttMs.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ms`;
    orbitCaption.innerHTML = `${preset.caption} <strong>Nesta altitude:</strong> velocidade linear orbital de ${physics.orbitalSpeed.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} km/s e velocidade de escape de ${physics.escapeSpeed.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} km/s.`;
    orbitButtons.forEach(button => button.classList.toggle('active', button.dataset.orbit === selectedOrbit));
  }

  function orbitLoop(now) {
    if (!orbitRunning) { orbitFrame = null; return; }
    const deltaSeconds = Math.min(.05, Math.max(0, (now - orbitLastTime) / 1000));
    orbitLastTime = now;
    earthAngle = (earthAngle + earthAngularSpeed * simulationSpeed * deltaSeconds) % (Math.PI * 2);
    Object.keys(orbitAngles).forEach(key => {
      orbitAngles[key] = (orbitAngles[key] + orbitPhysics[key].angularSpeed * simulationSpeed * deltaSeconds) % (Math.PI * 2);
    });
    drawOrbit();
    orbitFrame = requestAnimationFrame(orbitLoop);
  }

  function setOrbitRunning(running) {
    orbitRunning = running;
    orbitToggle.innerHTML = running ? '<i class="fa-solid fa-pause" aria-hidden="true"></i> Pausar' : '<i class="fa-solid fa-play" aria-hidden="true"></i> Reproduzir';
    if (running && orbitFrame === null) {
      orbitLastTime = performance.now();
      orbitFrame = requestAnimationFrame(orbitLoop);
    }
  }

  orbitButtons.forEach(button => button.addEventListener('click', () => {
    selectedOrbit = button.dataset.orbit;
    updateOrbitReadout();
    drawOrbit();
  }));
  orbitToggle.addEventListener('click', () => setOrbitRunning(!orbitRunning));
  updateOrbitReadout();
  drawOrbit();
  if (orbitRunning) orbitFrame = requestAnimationFrame(orbitLoop);
  else setOrbitRunning(false);

  document.getElementById('revealAnswer').addEventListener('click', event => {
    const answer = document.getElementById('answer');
    const visible = answer.classList.toggle('is-visible');
    event.currentTarget.textContent = visible ? 'Ocultar raciocínio' : 'Ver raciocínio';
  });

  function drawAll() { drawLayers(); drawEncapsulation(); drawDnsRoute(); drawOrbit(); }
  window.addEventListener('resize', drawAll);
  drawAll();
})();
