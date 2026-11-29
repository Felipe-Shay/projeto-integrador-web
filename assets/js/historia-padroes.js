(() => {
  const colors = {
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

  function text(ctx, value, x, y, size = 15, color = colors.navy, weight = 700, align = 'left') {
    ctx.fillStyle = color; ctx.font = `${weight} ${size}px Inter, Segoe UI, sans-serif`;
    ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(value, x, y);
  }

  function lines(ctx, values, x, y, size = 14, color = colors.muted, gap = 22, weight = 650, align = 'left') {
    values.forEach((value, index) => text(ctx, value, x, y + index * gap, size, color, weight, align));
  }

  function arrow(ctx, x1, y1, x2, y2, color = colors.blue, dashed = false, width = 3) {
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
    ctx.setLineDash(dashed ? [9, 7] : []); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const angle = Math.atan2(y2 - y1, x2 - x1); ctx.setLineDash([]); ctx.beginPath();
    ctx.moveTo(x2, y2); ctx.lineTo(x2 - 11 * Math.cos(angle - Math.PI / 6), y2 - 11 * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - 11 * Math.cos(angle + Math.PI / 6), y2 - 11 * Math.sin(angle + Math.PI / 6)); ctx.closePath(); ctx.fill(); ctx.restore();
  }

  function doubleArrow(ctx, x1, y1, x2, y2, color = colors.blue, width = 3) {
    arrow(ctx, x1, y1, x2, y2, color, false, width); arrow(ctx, x2, y2 + 12, x1, y1 + 12, color, false, width);
  }

  function signal(ctx, x1, y1, x2, y2, progress, color = colors.blue, radius = 8) {
    const x = x1 + (x2 - x1) * progress; const y = y1 + (y2 - y1) * progress;
    ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 12; ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, radius * .38, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }

  function pill(ctx, label, x, y, fill = '#e8f1ff', color = colors.blue, size = 11.5) {
    ctx.font = `800 ${size}px Inter, Segoe UI, sans-serif`;
    const width = ctx.measureText(label).width + 24;
    rounded(ctx, x, y, width, 29, 15, fill);
    text(ctx, label, x + width / 2, y + 15, size, color, 800, 'center');
    return width;
  }

  function clear(ctx, width, height, fill = colors.paper) {
    ctx.clearRect(0, 0, width, height); ctx.fillStyle = fill; ctx.fillRect(0, 0, width, height);
  }

  function card(ctx, x, y, width, height, title, detail, accent = colors.blue, active = true, badge = '') {
    ctx.save(); if (active) { ctx.shadowColor = `${accent}30`; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5; }
    rounded(ctx, x, y, width, height, 15, active ? '#fff' : '#f4f7fa', active ? accent : '#c8d4e1', active ? 3 : 2); ctx.restore();
    rounded(ctx, x, y, 8, height, 7, accent);
    if (badge) { rounded(ctx, x + 20, y + 18, 42, 36, 10, active ? accent : '#a9b7c6'); text(ctx, badge, x + 41, y + 37, badge.length > 2 ? 10 : 13, '#fff', 850, 'center'); }
    text(ctx, title, x + (badge ? 76 : 24), y + 31, 15, colors.navy, 850);
    const details = Array.isArray(detail) ? detail : [detail];
    lines(ctx, details, x + 24, y + (badge ? 78 : 65), 12, colors.muted, 21, 650);
  }

  function setPressed(buttons, predicate) {
    buttons.forEach(button => {
      const active = predicate(button); button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active));
    });
  }

  function flowSignal(ctx, segments, progress, color) {
    const scaled = Math.min(.999, progress) * segments.length;
    const index = Math.floor(scaled); signal(ctx, ...segments[index], scaled - index, color);
  }

  const internetCanvas = $('#internetHistoryCanvas');
  const internetButtons = $$('[data-internet-year]');
  const internetCaption = $('#internetHistoryCaption');
  const internetEvents = [
    { year: '1958', title: 'ARPA', subtitle: 'pesquisa avançada', caption: '<strong>1958 · ARPA:</strong> os Estados Unidos criam a Advanced Research Projects Agency. Anos depois, sua área de pesquisa em computação financiaria experimentos decisivos de redes.', fact: ['Pesquisa de longo prazo', 'financiamento e coordenação', 'a rede ainda não existia'], kind: 'research' },
    { year: '1969', title: 'ARPANET', subtitle: 'quatro nós iniciais', caption: '<strong>1969 · ARPANET:</strong> UCLA, SRI, UC Santa Barbara e University of Utah formam a primeira configuração da rede experimental com comutação de pacotes.', fact: ['hosts ligados a IMPs', 'mensagens entre instituições', 'uma rede experimental'], kind: 'arpanet' },
    { year: '1974', title: 'TCP', subtitle: 'interligar redes', caption: '<strong>1974 · internetworking:</strong> Cerf e Kahn publicam um projeto de protocolo para comunicação entre redes de pacotes. A arquitetura evoluiria para a separação entre TCP e IP.', fact: ['redes permanecem autônomas', 'gateways encaminham datagramas', 'controle ponta a ponta'], kind: 'tcp' },
    { year: '1983', title: 'TCP/IP', subtitle: 'transição coordenada', caption: '<strong>1983 · transição para TCP/IP:</strong> em 1º de janeiro, hosts da ARPANET migram de NCP para a família TCP/IP. O marco demonstra a arquitetura funcionando em escala operacional.', fact: ['IP conecta as redes', 'TCP oferece fluxo confiável', 'UDP preserva datagramas simples'], kind: 'tcpip' },
    { year: '1986', title: 'NSFNET', subtitle: 'backbone acadêmico', caption: '<strong>1986 · NSFNET:</strong> a rede financiada pela National Science Foundation conecta centros e redes regionais, ampliando o alcance acadêmico e a adoção do TCP/IP.', fact: ['backbone de alta capacidade', 'redes regionais conectadas', 'comunidade em expansão'], kind: 'nsfnet' },
    { year: '1990', title: 'ARPANET encerra', subtitle: 'a Internet continua', caption: '<strong>1990 · fim da ARPANET:</strong> a rede precursora é desativada, mas muitas redes já usam TCP/IP. A arquitetura sobrevive porque não dependia mais daquele backbone.', fact: ['uma rede é desligada', 'protocolos permanecem', 'outras redes assumem o tráfego'], kind: 'retire' },
    { year: '1992', title: 'Internet Society', subtitle: 'coordenação comunitária', caption: '<strong>1992 · Internet Society:</strong> a organização é formada para apoiar o desenvolvimento e o uso aberto da Internet, num ecossistema que já envolve IETF, operadores e instituições globais.', fact: ['padrões abertos', 'operação distribuída', 'alcance internacional'], kind: 'global' }
  ];
  let internetIndex = 0;

  function networkDot(ctx, x, y, label, color, active = true) {
    ctx.save(); if (active) { ctx.shadowColor = color; ctx.shadowBlur = 12; }
    ctx.fillStyle = active ? color : '#c4cfdb'; ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    text(ctx, label, x, y + 1, 10, '#fff', 850, 'center');
  }

  function drawInternetScene(ctx, event, progress) {
    rounded(ctx, 32, 90, 1136, 420, 18, '#fff', '#cfdeec');
    pill(ctx, `${event.year} · ${event.title.toUpperCase()}`, 58, 115, '#e8f1ff', colors.blue, 12);
    text(ctx, event.subtitle, 58, 165, 19, colors.navy, 850);
    lines(ctx, event.fact, 58, 202, 13, colors.muted, 25, 650);

    if (event.kind === 'research') {
      card(ctx, 500, 145, 270, 190, 'Pesquisa em computação', ['tempo compartilhado', 'comunicação entre centros', 'comutação de pacotes'], colors.blue, true, 'ARPA');
      ['MIT', 'SRI', 'UCLA'].forEach((label, index) => {
        const x = 450 + index * 190; networkDot(ctx, x, 410, label, [colors.cyan, colors.mint, colors.purple][index], false);
        arrow(ctx, 635, 335, x, 382, '#b8c5d3', true, 2);
      });
      text(ctx, 'ideias e instituições ainda separadas', 635, 472, 12, colors.muted, 750, 'center');
    } else if (event.kind === 'arpanet') {
      const dots = [[500,180,'UCLA'],[860,180,'SRI'],[500,405,'UCSB'],[860,405,'UTAH']];
      [[500,180,860,180],[500,180,500,405],[860,180,860,405],[500,405,860,405],[500,180,860,405]].forEach(edge => { ctx.strokeStyle='#a9bdd2';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(edge[0],edge[1]);ctx.lineTo(edge[2],edge[3]);ctx.stroke(); });
      dots.forEach(([x,y,label], index) => networkDot(ctx,x,y,label,[colors.blue,colors.cyan,colors.mint,colors.purple][index]));
      signal(ctx,500,180,860,180,progress,colors.gold);
      pill(ctx, 'pacotes compartilhando enlaces', 605, 275, '#fff3d8', '#8a650e');
    } else if (event.kind === 'tcp' || event.kind === 'tcpip') {
      const groups = [{x:440,y:145,label:'REDE A',color:colors.blue},{x:795,y:145,label:'REDE B',color:colors.mint},{x:620,y:355,label:'REDE C',color:colors.purple}];
      groups.forEach(group => {
        rounded(ctx,group.x,group.y,230,120,15,'#f8fbff',group.color,3); text(ctx,group.label,group.x+115,group.y+28,13,group.color,850,'center');
        networkDot(ctx,group.x+60,group.y+78,'H1',group.color); networkDot(ctx,group.x+170,group.y+78,'H2',group.color);
      });
      card(ctx, 680, 285, 160, 82, event.kind === 'tcp' ? 'Gateway' : 'Roteador IP', ['interliga redes'], colors.gold, true, event.kind === 'tcp' ? 'GW' : 'IP');
      [[670,205,680,315],[795,205,840,315],[735,355,700,367]].forEach(edge => arrow(ctx,...edge,colors.gold,false,3));
      signal(ctx,500,223,795,223,progress,event.kind === 'tcp' ? colors.coral : colors.blue);
      if (event.kind === 'tcpip') { pill(ctx,'IP entre redes',875,360,'#e8f1ff',colors.blue); pill(ctx,'TCP/UDP nas pontas',875,400,'#e8f8f2','#16886f'); }
    } else if (event.kind === 'nsfnet') {
      rounded(ctx,420,275,650,72,18,'#102849'); text(ctx,'BACKBONE NSFNET',745,312,18,'#fff',900,'center');
      const sites = [[470,165,'OESTE'],[640,145,'CENTRO'],[825,155,'LESTE'],[1010,190,'CAMPUS'],[520,430,'REGIONAL'],[750,450,'SUPER'],[960,425,'REGIONAL']];
      sites.forEach(([x,y,label],index)=>{networkDot(ctx,x,y,label,[colors.blue,colors.cyan,colors.mint,colors.purple][index%4]);arrow(ctx,x,y<275?y+25:y-25,x, y<275?275:347,'#91abc3',false,2);});
      signal(ctx,440,312,1045,312,progress,colors.gold);
    } else if (event.kind === 'retire') {
      card(ctx, 435, 155, 260, 190, 'ARPANET', ['precursora', 'desativada em 1990'], colors.coral, false, 'OFF');
      ctx.save(); ctx.strokeStyle=colors.coral;ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(465,180);ctx.lineTo(665,325);ctx.stroke();ctx.restore();
      card(ctx, 800, 155, 270, 190, 'Internet TCP/IP', ['redes acadêmicas', 'regionais e internacionais'], colors.mint, true, 'ON');
      arrow(ctx,700,250,790,250,colors.mint,false,4); signal(ctx,700,250,790,250,progress,colors.mint);
      pill(ctx,'arquitetura ≠ uma rede',620,400,'#e8f8f2','#16886f');
    } else {
      const center=[760,290]; const nodes=[[490,150,'IETF'],[720,130,'ISP'],[965,165,'UNI'],[1000,375,'EMP'],[730,445,'PESSOA'],[480,380,'REDE']];
      nodes.forEach(([x,y,label],index)=>{ctx.strokeStyle='#a9bdd2';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(center[0],center[1]);ctx.lineTo(x,y);ctx.stroke();networkDot(ctx,x,y,label,[colors.blue,colors.cyan,colors.mint,colors.purple,colors.gold,colors.coral][index]);});
      networkDot(ctx,...center,'TCP/IP',colors.navy); signal(ctx,center[0],center[1],965,165,progress,colors.cyan);
      pill(ctx,'nenhum nó controla tudo',585,470,'#eee9fb',colors.purple);
    }
  }

  function drawInternetHistory(time = 0) {
    if (!internetCanvas) return;
    const { ctx, width, height } = contextFor(internetCanvas); clear(ctx, width, height);
    const progress = reducedMotion ? .65 : (time % 2200) / 2200;
    const event = internetEvents[internetIndex]; drawInternetScene(ctx, event, progress);
    const left = 70; const right = 1130; const y = 610; ctx.strokeStyle='#cad7e5';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();
    internetEvents.forEach((item,index)=>{
      const x=left+(right-left)*index/(internetEvents.length-1); const active=index===internetIndex; const complete=index<internetIndex;
      ctx.fillStyle=active?colors.blue:(complete?colors.mint:'#c8d3df');ctx.beginPath();ctx.arc(x,y,active?18:13,0,Math.PI*2);ctx.fill();
      text(ctx,item.year,x,y+38,11,active?colors.blue:colors.muted,active?900:750,'center');
    });
    text(ctx,'Selecione um ano para relacionar evento, arquitetura e alcance.',600,675,12.5,colors.muted,650,'center');
  }

  internetButtons.forEach(button => button.addEventListener('click', () => {
    internetIndex = Math.max(0, internetEvents.findIndex(event => event.year === button.dataset.internetYear));
    setPressed(internetButtons, candidate => candidate === button);
    if (internetCaption) internetCaption.innerHTML = internetEvents[internetIndex].caption;
    if (reducedMotion) drawInternetHistory();
  }));

  const wwwCanvas = $('#wwwStackCanvas');
  const wwwButtons = $$('[data-www-stage]');
  const wwwCaption = $('#wwwStackCaption');
  let wwwStage = 0;
  const wwwCaptions = [
    '<strong>URL:</strong> fornece um identificador/endereço para o recurso, incluindo esquema, host, porta quando necessária, caminho, consulta e fragmento.',
    '<strong>HTTP:</strong> o navegador envia uma requisição para o servidor associado à origem. A resposta traz status, metadados e uma representação — neste caso, HTML.',
    '<strong>HTML:</strong> o navegador analisa a marcação, constrói o DOM, descobre subrecursos e combina estrutura e estilos para produzir a página.',
    '<strong>Hyperlinks:</strong> âncoras transformam documentos isolados em uma teia. Cada link pode apontar para outro recurso, servidor ou organização sem cadastro central.'
  ];

  function drawWwwStack(time = 0) {
    if (!wwwCanvas) return;
    const {ctx,width,height}=contextFor(wwwCanvas);clear(ctx,width,height);
    const progress=reducedMotion ? .62 : (time%2200)/2200;
    ['URL','HTTP','HTML','LINKS'].forEach((label,index)=>{
      const x=165+index*290; if(index){ctx.strokeStyle=index<=wwwStage?colors.mint:'#ccd8e4';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x-230,54);ctx.lineTo(x-35,54);ctx.stroke();}
      ctx.fillStyle=index===wwwStage?colors.blue:(index<wwwStage?colors.mint:'#c7d3df');ctx.beginPath();ctx.arc(x,54,22,0,Math.PI*2);ctx.fill();text(ctx,String(index+1),x,55,13,'#fff',850,'center');text(ctx,label,x,88,11,index===wwwStage?colors.blue:colors.muted,850,'center');
    });
    card(ctx,45,150,255,200,'Navegador',['barra de endereço','cliente HTTP','parser + renderização'],colors.blue,true,'WEB');
    card(ctx,900,150,255,200,'Servidor Web',['origem: info.cern.ch','recurso: /hypertext/WWW/','representação: text/html'],colors.mint,true,'SRV');
    rounded(ctx,380,142,440,82,14,wwwStage===0?'#eaf3ff':'#fff',wwwStage===0?colors.blue:'#cbd7e4',wwwStage===0?3:2);
    text(ctx,'https://info.cern.ch/hypertext/WWW/',600,171,15,colors.navy,800,'center');
    const parts=[['https','esquema'],['info.cern.ch','host'],['/hypertext/WWW/','caminho']];let cursor=410;parts.forEach(([label,type],index)=>{const w=pill(ctx,label,cursor,185,['#e8f1ff','#e8f8f2','#eee9fb'][index],[colors.blue,'#16886f',colors.purple][index],10);text(ctx,type,cursor+w/2,227,9.5,colors.muted,750,'center');cursor+=w+8;});
    arrow(ctx,300,285,890,285,wwwStage===1?colors.blue:'#aebdcd',wwwStage!==1,3);arrow(ctx,890,325,300,325,wwwStage===1?colors.mint:'#aebdcd',wwwStage!==1,3);
    pill(ctx,'GET /hypertext/WWW/',480,262,wwwStage===1?'#e8f1ff':'#eef2f6',wwwStage===1?colors.blue:colors.muted);
    pill(ctx,'200 OK · text/html',500,335,wwwStage===1?'#e8f8f2':'#eef2f6',wwwStage===1?'#16886f':colors.muted);
    if(wwwStage===1){signal(ctx,300,285,890,285,progress,colors.blue);signal(ctx,890,325,300,325,(progress+.42)%1,colors.mint);}
    rounded(ctx,45,400,525,260,16,wwwStage===2?'#0b1f39':'#f3f6fa',wwwStage===2?colors.cyan:'#cbd7e4',wwwStage===2?3:2);
    text(ctx,'HTML RECEBIDO',70,430,12,wwwStage===2?'#7fe4f4':colors.muted,850);
    const code=['<title>World Wide Web</title>','<h1>World Wide Web</h1>','<p>The WorldWideWeb project...</p>','<a href="History.html">History</a>'];
    lines(ctx,code,70,470,12,wwwStage===2?'#d9e7f6':'#7a8999',36,700);
    rounded(ctx,630,400,525,260,16,'#fff',wwwStage>=2?(wwwStage===3?colors.purple:colors.blue):'#cbd7e4',wwwStage>=2?3:2);
    rounded(ctx,655,425,475,38,8,'#102849'); text(ctx,'info.cern.ch/hypertext/WWW/',893,445,11,'#d9e7f6',750,'center');
    text(ctx,'World Wide Web',675,500,24,colors.navy,900);text(ctx,'The WorldWideWeb project...',675,540,13,colors.muted,650);
    rounded(ctx,675,575,125,34,8,wwwStage===3?'#eee9fb':'#e8f1ff');text(ctx,'History →',738,592,12,wwwStage===3?colors.purple:colors.blue,850,'center');
    rounded(ctx,825,575,150,34,8,wwwStage===3?'#eee9fb':'#e8f1ff');text(ctx,'People →',900,592,12,wwwStage===3?colors.purple:colors.blue,850,'center');
    rounded(ctx,995,575,115,34,8,wwwStage===3?'#eee9fb':'#e8f1ff');text(ctx,'Help →',1053,592,12,wwwStage===3?colors.purple:colors.blue,850,'center');
    if(wwwStage===2) signal(ctx,570,530,630,530,progress,colors.blue);
    if(wwwStage===3){arrow(ctx,738,610,620,650,colors.purple,false,3);arrow(ctx,900,610,900,650,colors.purple,false,3);arrow(ctx,1053,610,1160,650,colors.purple,false,3);}
  }

  wwwButtons.forEach(button=>button.addEventListener('click',()=>{wwwStage=Number(button.dataset.wwwStage);setPressed(wwwButtons,c=>c===button);if(wwwCaption)wwwCaption.innerHTML=wwwCaptions[wwwStage];if(reducedMotion)drawWwwStack();}));

  const generationCanvas=$('#webGenerationCanvas');
  const generationButtons=$$('[data-generation]');
  const generationCaption=$('#webGenerationCaption');
  let generationMode='web1';
  const generationCaptions={
    web1:'<strong>Web 1.0:</strong> poucos publicadores mantêm documentos que muitas pessoas leem e percorrem por hyperlinks. Isso descreve uma tendência, não a ausência total de formulários ou interação.',
    web2:'<strong>Web 2.0:</strong> pessoas produzem conteúdo e sinais dentro de plataformas. Em escala, feeds, experimentos, Big Data e modelos de recomendação passam a decidir quais itens cada pessoa encontra.',
    semantic:'<strong>Web Semântica:</strong> recursos recebem identificadores e relações explícitas para que programas integrem dados de fontes diferentes com significado compartilhado.',
    web3:'<strong>Web3 descentralizada:</strong> carteiras interagem com aplicações e contratos cujo estado é replicado por uma rede. Descentralização real varia conforme interface, infraestrutura e governança.',
    web4:'<strong>Web 4.0 proposta:</strong> uma intenção pode ser interpretada por agentes que combinam contexto, dados, serviços e objetos. Autoridade, confirmação, procedência e segurança limitam o que pode virar ação.'
  };

  function userNode(ctx,x,y,label,color=colors.blue){networkDot(ctx,x,y,label,color);}
  function drawGeneration(time=0){
    if(!generationCanvas)return;const{ctx,width,height}=contextFor(generationCanvas);clear(ctx,width,height);const p=reducedMotion ? .64 : (time%2500)/2500;
    const titles={web1:'WEB 1.0 · PUBLICAÇÃO',web2:'WEB 2.0 · PARTICIPAÇÃO',semantic:'WEB 3.0 · DADOS SEMÂNTICOS',web3:'WEB3 · ESTADO DESCENTRALIZADO',web4:'WEB 4.0 · AGENTES + MUNDO FÍSICO-DIGITAL'};
    const futureMode=generationMode==='web3'||generationMode==='web4';
    pill(ctx,titles[generationMode],45,35,futureMode?'#eee9fb':'#e8f1ff',futureMode?colors.purple:colors.blue,12);
    if(generationMode==='web1'){
      card(ctx,70,170,250,190,'Publicador',['cria documentos','controla o servidor'],colors.blue,true,'AUTOR');
      card(ctx,475,170,250,190,'Site / servidor',['HTML + imagens','URLs + hyperlinks'],colors.cyan,true,'WWW');
      arrow(ctx,320,265,465,265,colors.blue,false,4);signal(ctx,320,265,465,265,p,colors.blue);
      [[930,145,'L1'],[1020,280,'L2'],[880,410,'L3'],[1060,500,'L4']].forEach(([x,y,l],i)=>{userNode(ctx,x,y,l,[colors.mint,colors.cyan,colors.purple,colors.gold][i]);arrow(ctx,735,265,x-30,y,'#9eb2c6',false,2.5);});
      pill(ctx,'1 → muitos',485,420,'#e8f8f2','#16886f');lines(ctx,['Leitura e navegação predominam.','Interação existe, mas não organiza todo o modelo.'],485,475,14,colors.muted,26,700);
    }else if(generationMode==='web2'){
      card(ctx,470,220,270,210,'Plataforma',['perfis + conteúdo','API + recomendação','moderação + dados'],colors.cyan,true,'APP');
      const users=[[230,145,'U1'],[230,360,'U2'],[340,560,'U3'],[930,145,'U4'],[970,360,'U5'],[850,560,'U6']];
      users.forEach(([x,y,l],i)=>{userNode(ctx,x,y,l,[colors.blue,colors.mint,colors.purple,colors.gold,colors.coral,colors.cyan][i]);arrow(ctx,x+(x<470?28:-28),y, x<470?460:750, 300+(i%3)*35,[colors.blue,colors.mint,colors.purple][i%3],false,2.5);});
      pill(ctx,'arquitetura de participação',465,485,'#e8f8f2','#16886f');text(ctx,'pessoas criam · plataforma organiza · rede reage',605,550,14,colors.muted,750,'center');
      signal(ctx,260,360,470,335,p,colors.mint);signal(ctx,740,335,940,360,(p+.4)%1,colors.cyan);
    }else if(generationMode==='semantic'){
      const nodes=[[250,155,'Pessoa'],[500,120,'Projeto'],[800,170,'CERN'],[990,350,'Cidade'],[755,525,'Tema'],[410,520,'Artigo'],[190,370,'Autor']];
      const edges=[[0,1,'trabalha em'],[1,2,'instituição'],[2,3,'localizado em'],[1,4,'pesquisa'],[5,4,'sobre'],[5,6,'escrito por'],[6,0,'é a pessoa']];
      edges.forEach(([a,b,label],i)=>{const from=nodes[a],to=nodes[b];ctx.strokeStyle='#9eb3c8';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(from[0],from[1]);ctx.lineTo(to[0],to[1]);ctx.stroke();text(ctx,label,(from[0]+to[0])/2,(from[1]+to[1])/2-12,10,colors.muted,750,'center');if(i===Math.floor(p*edges.length))signal(ctx,from[0],from[1],to[0],to[1],(p*edges.length)%1,colors.blue,7);});
      nodes.forEach(([x,y,l],i)=>{rounded(ctx,x-62,y-25,124,50,25,'#fff',[colors.blue,colors.cyan,colors.mint,colors.purple][i%4],3);text(ctx,l,x,y,12,colors.navy,850,'center');});
      pill(ctx,'grafo de dados ligados',465,625,'#e8f1ff',colors.blue);
    }else if(generationMode==='web3'){
      rounded(ctx,435,260,330,190,18,'#eee9fb',colors.purple,3);text(ctx,'ESTADO REPLICADO',600,292,15,colors.purple,900,'center');
      for(let i=0;i<5;i++){rounded(ctx,470+i*50,335,38,50,6,i%2?'#8259c8':'#1769e0');text(ctx,String(i+1),489+i*50,361,12,'#fff',850,'center');if(i<4)text(ctx,'↔',519+i*50,361,13,colors.muted,800,'center');}
      const peers=[[210,160,'W1'],[210,480,'W2'],[600,110,'W3'],[990,170,'W4'],[990,480,'W5'],[600,600,'W6']];
      peers.forEach(([x,y,l],i)=>{userNode(ctx,x,y,l,[colors.purple,colors.blue,colors.mint][i%3]);arrow(ctx,x,y, x<435?425:(x>765?775:600), y<260?250:460,'#9f8ac6',false,2.5);});
      signal(ctx,235,480,435,400,p,colors.purple);pill(ctx,'carteira → transação → contrato',455,500,'#eee9fb',colors.purple);
      text(ctx,'Interfaces, nós e serviços auxiliares ainda podem ser centralizados.',600,665,12.5,colors.muted,700,'center');
    }else{
      card(ctx,45,255,210,180,'Pessoa',['expressa intenção','define limites','confirma ações'],colors.blue,true,'EU');
      card(ctx,325,215,245,240,'Agente',['interpreta contexto','planeja etapas','combina capacidades','explica o resultado'],colors.purple,true,'AI');
      card(ctx,640,230,220,210,'Limite de confiança',['identidade','permissão mínima','política + auditoria'],colors.gold,true,'OK');
      const targets=[
        {x:930,y:90,title:'Serviços Web',detail:['APIs + aplicações'],color:colors.blue,badge:'API'},
        {x:930,y:225,title:'Dados ligados',detail:['fontes + procedência'],color:colors.purple,badge:'DATA'},
        {x:930,y:360,title:'Objetos físicos',detail:['sensores + ações'],color:colors.mint,badge:'IoT'},
        {x:930,y:495,title:'Mundo imersivo',detail:['AR · VR · gêmeos'],color:colors.cyan,badge:'XR'}
      ];
      targets.forEach(target=>card(ctx,target.x,target.y,225,105,target.title,target.detail,target.color,true,target.badge));
      const intent=[255,335,315,335];const authorize=[570,335,630,335];
      arrow(ctx,...intent,colors.blue,false,3);arrow(ctx,...authorize,colors.gold,false,3);
      const branches=targets.map(target=>[860,335,target.x-10,target.y+53]);
      branches.forEach((branch,index)=>arrow(ctx,...branch,targets[index].color,false,2.5));
      flowSignal(ctx,[intent,authorize,branches[Math.min(targets.length-1,Math.floor(p*targets.length))]],(p*1.35)%1,colors.purple);
      pill(ctx,'intenção + contexto',78,465,'#e8f1ff',colors.blue);
      pill(ctx,'delegação limitada',650,475,'#fff3d8','#8a650e');
      arrow(ctx,1040,610,170,610,colors.coral,true,2.5);
      text(ctx,'resultado, efeito físico e novo contexto retornam à pessoa',605,640,12.5,colors.muted,750,'center');
      signal(ctx,1040,610,170,610,(p+.3)%1,colors.coral,7);
    }
  }
  generationButtons.forEach(button=>button.addEventListener('click',()=>{generationMode=button.dataset.generation;setPressed(generationButtons,c=>c===button);if(generationCaption)generationCaption.innerHTML=generationCaptions[generationMode];if(reducedMotion)drawGeneration();}));

  const recommendationCanvas=$('#recommendationFeedCanvas');
  const feedObjectiveButtons=$$('[data-feed-objective]');
  const recommendationCaption=$('#recommendationFeedCaption');
  let feedObjective='relevance';
  const feedObjectiveConfig={
    relevance:{label:'RELEVÂNCIA',color:colors.blue,caption:'<strong>Relevância:</strong> o ranking estima quais candidatos têm maior afinidade com o perfil e o contexto desta requisição. O score não é uma verdade: ele representa o objetivo, os dados e as regras escolhidos pelo produto.'},
    freshness:{label:'NOVIDADE',color:colors.coral,caption:'<strong>Novidade:</strong> recência recebe mais peso e itens recém-publicados sobem. Isso ajuda a descobrir eventos e criadores novos, mas pode reduzir a precisão estimada pelo histórico.'},
    diversity:{label:'DIVERSIDADE',color:colors.purple,caption:'<strong>Diversidade:</strong> o sistema reduz repetição de temas e fontes. A lista pode perder alguns pontos de afinidade imediata para ampliar variedade e descoberta.'}
  };
  const feedCandidates=[
    {title:'Tutorial de CSS',source:'canal seguido',topic:'TECNOLOGIA',relevance:94,freshness:56,diversity:72,color:colors.blue},
    {title:'Notícia local',source:'há 4 minutos',topic:'NOTÍCIA',relevance:73,freshness:98,diversity:68,color:colors.coral},
    {title:'Foto de amiga',source:'relação próxima',topic:'SOCIAL',relevance:86,freshness:75,diversity:78,color:colors.mint},
    {title:'Novo criador',source:'tema relacionado',topic:'DESCOBERTA',relevance:64,freshness:84,diversity:99,color:colors.purple}
  ];
  function drawRecommendationFeed(time=0){
    if(!recommendationCanvas)return;
    const{ctx,width,height}=contextFor(recommendationCanvas);clear(ctx,width,height,'#f7fbff');
    const progress=reducedMotion?.66:(time%2600)/2600;
    const config=feedObjectiveConfig[feedObjective];
    pill(ctx,`OBJETIVO · ${config.label}`,40,28,`${config.color}18`,config.color,12);
    card(ctx,40,125,215,210,'Pessoa nesta requisição',['interesses: Web + design','contexto: manhã · celular','histórico: cursos + notícias'],colors.blue,true,'PERFIL');
    text(ctx,'1 · CONTEXTO',147,365,11,colors.muted,900,'center');

    rounded(ctx,300,85,255,510,18,'#fff','#c8d8e9',2);
    text(ctx,'2 · CANDIDATOS',427,112,13,colors.navy,900,'center');
    feedCandidates.forEach((item,index)=>{
      const y=138+index*105;
      rounded(ctx,320,y,215,84,12,'#f8fbff',item.color,2);
      pill(ctx,item.topic,334,y+11,`${item.color}18`,item.color,8.5);
      text(ctx,item.title,334,y+49,12,colors.navy,850);
      text(ctx,item.source,334,y+68,9.5,colors.muted,700);
    });

    card(ctx,600,150,235,330,'Motor de ranking',['recupera candidatos','calcula features','estima resultados','combina scores','aplica regras'],config.color,true,'ML + REGRAS');
    pill(ctx,`peso principal: ${config.label.toLowerCase()}`,615,510,`${config.color}18`,config.color,10);
    arrow(ctx,255,230,290,230,colors.blue,false,3);arrow(ctx,555,335,590,335,config.color,false,3);
    signal(ctx,255,230,290,230,progress,colors.blue,7);signal(ctx,555,335,590,335,(progress+.25)%1,config.color,7);

    rounded(ctx,890,65,270,515,18,'#fff',config.color,3);
    text(ctx,'3 · FEED ORDENADO',1025,96,13,colors.navy,900,'center');
    const ranked=[...feedCandidates].sort((a,b)=>b[feedObjective]-a[feedObjective]);
    ranked.forEach((item,index)=>{
      const y=122+index*100;
      rounded(ctx,910,y,230,78,12,index===0?`${config.color}12`:'#f8fbff',index===0?config.color:'#d5e0ec',index===0?3:1.5);
      rounded(ctx,924,y+18,34,34,9,item.color);text(ctx,String(index+1),941,y+35,12,'#fff',900,'center');
      text(ctx,item.title,974,y+25,11.5,colors.navy,850);
      text(ctx,`score ${item[feedObjective]}`,974,y+49,10,config.color,900);
    });
    arrow(ctx,835,315,880,315,config.color,false,3);signal(ctx,835,315,880,315,(progress+.5)%1,config.color,7);

    arrow(ctx,1040,595,170,595,colors.mint,true,3);
    pill(ctx,'4 · impressão, clique, tempo, ocultar, satisfação',330,620,'#e8f8f2','#16886f',10.5);
    text(ctx,'FEEDBACK ALIMENTA MÉTRICAS, EXPERIMENTOS E NOVOS MODELOS',600,675,12,colors.muted,900,'center');
    signal(ctx,1040,595,170,595,(progress+.72)%1,colors.mint,7);
  }
  feedObjectiveButtons.forEach(button=>button.addEventListener('click',()=>{
    feedObjective=button.dataset.feedObjective;setPressed(feedObjectiveButtons,c=>c===button);
    if(recommendationCaption)recommendationCaption.innerHTML=feedObjectiveConfig[feedObjective].caption;
    if(reducedMotion)drawRecommendationFeed();
  }));

  const iotCanvas=$('#iotJourneyCanvas');
  const iotButtons=$$('[data-iot-scenario]');
  const iotCaption=$('#iotJourneyCaption');
  let iotScenario='home';
  const iotScenarios={
    home:{accent:colors.blue,sensor:'Temperatura',device:'Termostato',event:'23,8 °C',decision:'Meta: 22 °C',actuator:'Ar-condicionado',caption:'<strong>Casa conectada:</strong> o sensor mede a temperatura, o dispositivo publica telemetria, uma regra compara o valor desejado e um comando retorna ao atuador. Parte desse ciclo pode continuar localmente mesmo sem cloud.'},
    industry:{accent:colors.coral,sensor:'Vibração',device:'Motor industrial',event:'8,2 mm/s',decision:'Risco de falha',actuator:'Parada segura',caption:'<strong>Indústria:</strong> vibração fora do padrão chega ao processamento de borda, que pode interromper a máquina imediatamente; a cloud mantém histórico e apoia manutenção preditiva.'},
    agriculture:{accent:colors.mint,sensor:'Umidade do solo',device:'Nó no campo',event:'18%',decision:'Solo abaixo da meta',actuator:'Válvula de irrigação',caption:'<strong>Agricultura:</strong> um nó de baixo consumo envia a umidade por uma rede de longo alcance. A regra considera meta, previsão e disponibilidade de água antes de acionar a irrigação.'}
  };
  function drawIotJourney(time=0){
    if(!iotCanvas)return;
    const{ctx,width,height}=contextFor(iotCanvas);clear(ctx,width,height,'#f7fbff');
    const progress=reducedMotion?.6:(time%3000)/3000;
    const scenario=iotScenarios[iotScenario];
    pill(ctx,'TELEMETRIA · MUNDO FÍSICO → DIGITAL',40,28,`${scenario.accent}18`,scenario.accent,11);
    const nodes=[
      {x:40,y:155,w:180,h:170,title:'Sensor',details:[scenario.sensor,scenario.event],color:scenario.accent,badge:'SENSE'},
      {x:275,y:155,w:180,h:170,title:scenario.device,details:['identidade única','firmware + conexão'],color:colors.cyan,badge:'THING'},
      {x:510,y:155,w:180,h:170,title:'Gateway / edge',details:['valida + agrega','regra de baixa latência'],color:colors.gold,badge:'EDGE'},
      {x:745,y:155,w:180,h:170,title:'Broker + cloud',details:['MQTT / HTTP','histórico + análise'],color:colors.purple,badge:'CLOUD'},
      {x:980,y:155,w:180,h:170,title:'Aplicação',details:['dashboard + alerta',scenario.decision],color:colors.blue,badge:'APP'}
    ];
    nodes.forEach(node=>card(ctx,node.x,node.y,node.w,node.h,node.title,node.details,node.color,true,node.badge));
    const forward=[];
    for(let i=0;i<nodes.length-1;i++){
      const a=nodes[i],b=nodes[i+1];const line=[a.x+a.w,a.y+85,b.x-10,b.y+85];forward.push(line);arrow(ctx,...line,scenario.accent,false,3);
    }
    const activeForward=Math.min(forward.length-1,Math.floor(progress*forward.length));
    signal(ctx,...forward[activeForward],(progress*forward.length)%1,scenario.accent,8);

    rounded(ctx,405,455,390,120,16,'#fff',scenario.accent,3);
    text(ctx,'ATUADOR',600,482,11,scenario.accent,900,'center');
    text(ctx,scenario.actuator,600,520,18,colors.navy,900,'center');
    text(ctx,'executa comando · confirma novo estado',600,550,11,colors.muted,750,'center');
    arrow(ctx,1070,345,800,500,colors.coral,false,3);arrow(ctx,400,515,125,345,colors.mint,false,3);
    signal(ctx,1070,345,800,500,(progress+.22)%1,colors.coral,8);signal(ctx,400,515,125,345,(progress+.58)%1,colors.mint,8);
    pill(ctx,'COMANDO · DIGITAL → FÍSICO',855,405,'#fff0ee',colors.coral,10.5);
    pill(ctx,'CONFIRMAÇÃO / NOVO EVENTO',85,405,'#e8f8f2','#16886f',10.5);
    text(ctx,'O CICLO É FECHADO: PERCEBER → DECIDIR → AGIR → VERIFICAR',600,650,12,colors.muted,900,'center');
  }
  iotButtons.forEach(button=>button.addEventListener('click',()=>{
    iotScenario=button.dataset.iotScenario;setPressed(iotButtons,c=>c===button);
    if(iotCaption)iotCaption.innerHTML=iotScenarios[iotScenario].caption;
    if(reducedMotion)drawIotJourney();
  }));

  const milestonesCanvas=$('#webMilestonesCanvas');
  const milestoneButtons=$$('[data-web-chapter]');
  const milestonesCaption=$('#webMilestonesCaption');
  let milestoneChapter='documents';
  const milestoneStories={
    documents:{
      label:'ATO 1 · DOCUMENTOS CONECTADOS',years:'1990–1998',color:colors.blue,short:'DOCUMENTOS',
      caption:'<strong>Ato 1 · documentos conectados:</strong> o primeiro site mostrou que documentos poderiam ter endereços globais e links. Mosaic tornou a navegação gráfica mais acessível; Amazon e Google mostraram que a Web também poderia organizar catálogos e descoberta em escala.',
      change:['ANTES: informação em sistemas isolados','MUDANÇA: URL + HTTP + HTML + hyperlink','DEPOIS: qualquer site pode apontar para outro'],
      milestones:[
        ['1990','Primeiro site','info.cern.ch explica o projeto WWW.','PÁGINA'],
        ['1993','Mosaic','Navegação gráfica amplia o acesso.','BROWSER'],
        ['1995','Amazon.com','Catálogo e compra chegam à Web.','COMÉRCIO'],
        ['1998','Google','Links ajudam a ordenar a descoberta.','BUSCA']
      ]
    },
    participation:{
      label:'ATO 2 · PARTICIPAÇÃO EM PLATAFORMAS',years:'2001–2006',color:colors.mint,short:'PARTICIPAÇÃO',
      caption:'<strong>Ato 2 · participação em plataformas:</strong> wikis, blogs, redes sociais e vídeo transformam usuários em autores. APIs, feeds e efeitos de rede fazem o serviço melhorar conforme a comunidade cria e reage.',
      change:['ANTES: poucos autores publicam para muitos','MUDANÇA: perfis + uploads + APIs + efeitos de rede','DEPOIS: a comunidade produz o valor da plataforma'],
      milestones:[
        ['2001','Wikipedia','Leitores também editam o conhecimento.','WIKI'],
        ['2003','WordPress','Publicar e estender fica mais acessível.','BLOG'],
        ['2004','Facebook','Perfis e relações viram um grafo social.','REDE'],
        ['2005','YouTube','Qualquer pessoa pode distribuir vídeo.','VÍDEO']
      ]
    },
    algorithms:{
      label:'ATO 3 · FEEDS, BIG DATA E RECOMENDAÇÃO',years:'2006–2019',color:colors.cyan,short:'ALGORITMOS',
      caption:'<strong>Ato 3 · feeds e inteligência de dados:</strong> o volume de conteúdo torna a seleção tão importante quanto a publicação. Plataformas instrumentam interações, constroem pipelines de dados e usam recuperação, ranking, experimentos e aprendizado de máquina para personalizar cada feed.',
      change:['ANTES: seguir links, diretórios ou ordem cronológica','MUDANÇA: eventos + features + predição + ranking','DEPOIS: cada pessoa recebe uma sequência calculada'],
      milestones:[
        ['2006','News Feed','Atualizações sociais chegam em um fluxo.','FEED'],
        ['2009','Like','Uma ação simples vira sinal de preferência.','SINAL'],
        ['2012','Deep learning','Representações aprendidas ganham escala.','IA'],
        ['2016','YouTube RecSys','Geração e ranking neural são documentados.','RANK']
      ]
    },
    data:{
      label:'ATO 3 · DADOS E REDES PROGRAMÁVEIS',years:'2007–2015',color:colors.purple,short:'DADOS / WEB3',
      caption:'<strong>Ato 3 · dados e redes programáveis:</strong> DBpedia e Wikidata materializam a Web de dados ligados; Ethereum abre outra trilha, a Web3 descentralizada. O mesmo rótulo “3.0” passa a esconder duas perguntas diferentes.',
      change:['TRILHA A: dados com significado explícito','TRILHA B: estado e regras replicados por uma rede','LIÇÃO: Web Semântica e Web3 não são sinônimos'],
      milestones:[
        ['2007','DBpedia','Wikipedia vira grafo aberto consultável.','LINKED'],
        ['2011','Schema.org','Vocabulários estruturam páginas.','DADOS'],
        ['2012','Wikidata','Entidades colaborativas ganham IDs.','GRAFO'],
        ['2015','Ethereum','Contratos programam estado compartilhado.','WEB3']
      ]
    },
    agents:{
      label:'ATO 4 · AGENTES E MUNDO FÍSICO-DIGITAL',years:'2020–2023+',color:colors.coral,short:'CONVERGÊNCIA',
      caption:'<strong>Ato 4 · convergência proposta:</strong> objetos descrevem capacidades, ambientes 3D representam sistemas e agentes interpretam intenções. “Web 4.0” continua sendo uma visão em disputa, não uma versão oficial.',
      change:['ANTES: a pessoa opera cada interface','MUDANÇA: intenção + contexto + capacidades descobríveis','DESAFIO: delegar sem perder controle, privacidade e autoria'],
      milestones:[
        ['2020','W3C WoT 1.0','Coisas expõem propriedades, ações e eventos.','OBJETOS'],
        ['2021','Omniverse','Equipes colaboram em mundos simulados.','3D'],
        ['2022','ChatGPT','Linguagem natural vira interface geral.','AGENTES'],
        ['2023','Estratégia da UE','Web 4.0 entra na agenda pública.','VISÃO']
      ]
    }
  };

  function drawMilestoneCard(ctx,x,y,w,h,item,accent,index){
    ctx.save();ctx.shadowColor='rgba(30,57,90,.10)';ctx.shadowBlur=14;ctx.shadowOffsetY=5;
    rounded(ctx,x,y,w,h,14,'#fff',accent,2.5);ctx.restore();
    rounded(ctx,x+16,y+15,65,29,15,`${accent}18`);
    text(ctx,item[0],x+48.5,y+30,12,accent,900,'center');
    rounded(ctx,x+w-75,y+15,59,29,8,accent);text(ctx,item[3],x+w-45.5,y+30,item[3].length>6?8.5:9.5,'#fff',900,'center');
    text(ctx,item[1],x+18,y+70,16,colors.navy,900);
    lines(ctx,[item[2]],x+18,y+101,11.5,colors.muted,20,700);
    rounded(ctx,x+18,y+h-24,w-36,5,3,'#e5edf6');rounded(ctx,x+18,y+h-24,(w-36)*((index+1)/4),5,3,accent);
  }

  function drawWebMilestones(time=0){
    if(!milestonesCanvas)return;
    const{ctx,width,height}=contextFor(milestonesCanvas);clear(ctx,width,height,'#f7fbff');
    const story=milestoneStories[milestoneChapter];
    const chapters=['documents','participation','algorithms','data','agents'];
    const chapterColors=[colors.blue,colors.mint,colors.cyan,colors.purple,colors.coral];
    const chapterPoints=[[125,302],[360,267],[600,227],[840,187],[1075,147]];
    const activeIndex=chapters.indexOf(milestoneChapter);
    const progress=reducedMotion?.72:(time%3200)/3200;

    pill(ctx,story.label,44,30,`${story.color}18`,story.color,12);
    text(ctx,'Da publicação de documentos à delegação de ações',44,88,25,colors.navy,900);
    text(ctx,'A altura organiza a narrativa por capacidade de participação e coordenação — não por “superioridade”.',44,121,12.5,colors.muted,700);

    ctx.save();ctx.strokeStyle='#c8d8e9';ctx.lineWidth=7;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(72,330);
    chapterPoints.forEach(([x,y])=>ctx.lineTo(x,y));ctx.lineTo(1122,128);ctx.stroke();ctx.restore();

    chapters.forEach((chapter,index)=>{
      const[x,y]=chapterPoints[index];const selected=index===activeIndex;const accent=chapterColors[index];
      ctx.save();ctx.shadowColor=selected?`${accent}80`:'transparent';ctx.shadowBlur=selected?20:0;
      ctx.fillStyle=selected?accent:'#b8c8d9';ctx.beginPath();ctx.arc(x,y,selected?20:15,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.stroke();ctx.restore();
      text(ctx,milestoneStories[chapter].years,x,y+40,11,selected?accent:colors.muted,900,'center');
      text(ctx,milestoneStories[chapter].short,x,y+61,10,selected?colors.navy:'#8293a7',850,'center');
    });

    const segmentStart=activeIndex===0?[72,330]:chapterPoints[activeIndex-1];
    const segmentEnd=chapterPoints[activeIndex];
    signal(ctx,segmentStart[0],segmentStart[1],segmentEnd[0],segmentEnd[1],progress,story.color,8);

    story.milestones.forEach((item,index)=>drawMilestoneCard(ctx,42+index*286,380,265,164,item,story.color,index));

    rounded(ctx,42,580,1116,154,16,'#102849');
    pill(ctx,'MUDANÇA CENTRAL',66,604,`${story.color}30`,'#fff',10.5);
    story.change.forEach((item,index)=>{
      const x=70+index*365;
      if(index>0){ctx.strokeStyle='#38516d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-20,652);ctx.lineTo(x-20,706);ctx.stroke();}
      text(ctx,String(index+1).padStart(2,'0'),x,665,12,story.color,900);
      const parts=item.split(': ');text(ctx,parts[0],x+30,665,11.5,'#b7cae0',900);
      lines(ctx,[parts.slice(1).join(': ')],x+30,694,11.5,'#f1f6fb',20,700);
    });
    text(ctx,'Os capítulos se acumulam: documentos, comunidades, dados, redes, agentes e objetos continuam compartilhando a mesma Web.',600,764,11.5,colors.muted,750,'center');
  }

  milestoneButtons.forEach(button=>button.addEventListener('click',()=>{
    milestoneChapter=button.dataset.webChapter;setPressed(milestoneButtons,c=>c===button);
    if(milestonesCaption)milestonesCaption.innerHTML=milestoneStories[milestoneChapter].caption;
    if(reducedMotion)drawWebMilestones();
  }));

  const navigationCanvas=$('#navigationArchitectureCanvas');
  const navigationButtons=$$('[data-navigation-mode]');
  const navigationCaption=$('#navigationArchitectureCaption');
  let navigationMode='mpa';
  const navigationCaptions={
    mpa:'<strong>MPA:</strong> o clique inicia uma navegação. O servidor reconhece <code>/produto/42</code> e pode chamar um script de backend, como PHP, que aplica regras e consulta o banco. O HTML montado no servidor volta ao navegador como um novo documento.',
    spa:'<strong>SPA:</strong> o router intercepta o link interno, atualiza o histórico, busca dados ou código e modifica a interface. O documento principal não é substituído.',
    'mpa-pwa':'<strong>MPA + PWA:</strong> a navegação continua orientada a documentos, mas o Service Worker pode responder com HTML armazenado, oferecer fallback offline e gerenciar recursos da experiência instalada.',
    'spa-pwa':'<strong>SPA + PWA:</strong> o shell e chunks podem ser armazenados; o router atualiza a tela e o Service Worker intermedeia APIs. Instalação não elimina a necessidade de sincronizar dados.'
  };

  function drawBrowserFrame(ctx,x,y,w,h,title,variant){
    rounded(ctx,x,y,w,h,16,'#fff',variant==='new'?colors.mint:colors.blue,3);rounded(ctx,x,y,w,42,14,'#102849');
    ['#f56c61','#edb948','#27b68b'].forEach((c,i)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x+22+i*20,y+21,6,0,Math.PI*2);ctx.fill();});
    rounded(ctx,x+90,y+11,w-110,21,10,'#e8eef5');text(ctx,title,x+105,y+22,9,colors.navy,750);
    rounded(ctx,x+22,y+70,w-44,44,8,variant==='shell'?'#eee9fb':'#e8f1ff');text(ctx,variant==='shell'?'APP SHELL':'Página do produto',x+w/2,y+92,13,variant==='shell'?colors.purple:colors.blue,850,'center');
    rounded(ctx,x+22,y+134,w*.35,100,8,'#dfeafa');rounded(ctx,x+35+w*.35,y+134,w*.48,24,6,'#102849');rounded(ctx,x+35+w*.35,y+172,w*.42,15,5,'#dfe6ef');rounded(ctx,x+35+w*.35,y+199,w*.3,28,6,'#27b68b');
  }

  function drawNavigation(time=0){
    if(!navigationCanvas)return;
    const{ctx,width,height}=contextFor(navigationCanvas);clear(ctx,width,height);
    const p=reducedMotion ? .64 : (time%3200)/3200;
    const isSpa=navigationMode.includes('spa');
    const isPwa=navigationMode.includes('pwa');
    const accent=isSpa?colors.purple:colors.blue;

    pill(ctx,`${isSpa?'SPA':'MPA'}${isPwa?' + PWA':''}`,42,30,isPwa?'#e8f8f2':'#e8f1ff',isPwa?'#16886f':accent,12);
    text(ctx,isSpa?'ROTA CONTROLADA NO CLIENTE':'NAVEGAÇÃO DE DOCUMENTO',600,50,14,accent,900,'center');
    text(ctx,isPwa?'O SERVICE WORKER INTERMEDEIA REQUISIÇÕES — NÃO SUBSTITUI A ARQUITETURA':'O FLUXO USA AS CAPACIDADES NATIVAS DO NAVEGADOR',600,79,10.5,colors.muted,800,'center');

    const browser={x:40,y:145,w:280,h:270};
    drawBrowserFrame(ctx,browser.x,browser.y,browser.w,browser.h,isSpa?'app.exemplo.com/produto/42':'loja.exemplo.com/produto/42',isSpa?'shell':'new');

    if(isPwa){
      const worker={x:350,y:120,w:205,h:150};
      const controller={x:630,y:120,w:220,h:150};
      const remote={x:930,y:120,w:225,h:150};
      const cacheBox={x:350,y:480,w:205,h:140};
      const domBox={x:630,y:480,w:220,h:140};

      card(ctx,worker.x,worker.y,worker.w,worker.h,'Service Worker',['evento fetch','política de resposta'],colors.mint,true,'SW');
      card(ctx,cacheBox.x,cacheBox.y,cacheBox.w,cacheBox.h,'Cache API',['shell / HTML','CSS · JS · imagens'],colors.mint,true,'CACHE');
      card(ctx,controller.x,controller.y,controller.w,controller.h,isSpa?'Router no cliente':'Servidor Web',isSpa?['history.pushState()','renderiza componente']:['rota /produto/42','PHP + banco → template'],isSpa?colors.purple:colors.cyan,true,isSpa?'JS':'SRV');
      card(ctx,remote.x,remote.y,remote.w,remote.h,isSpa?'API':'Resposta',isSpa?['GET /api/produtos/42','200 · JSON']:['200 · text/html','documento completo'],isSpa?colors.cyan:colors.mint,true,isSpa?'API':'HTML');
      card(ctx,domBox.x,domBox.y,domBox.w,domBox.h,isSpa?'DOM atualizado':'Novo Document',isSpa?['documento permanece','região muda']:['parser → DOM','layout → pixels'],colors.blue,true,isSpa?'DOM':'DOC');

      const outbound=[
        [browser.x+browser.w,235,worker.x-10,195],
        [worker.x+worker.w,195,controller.x-10,195],
        [controller.x+controller.w,195,remote.x-10,195]
      ];
      outbound.forEach((segment,index)=>arrow(ctx,...segment,[accent,colors.mint,colors.cyan][index],false,3));
      text(ctx,'1 · clique',330,155,10,accent,850,'center');
      text(ctx,'2 · fetch',592,155,10,colors.mint,850,'center');
      text(ctx,isSpa?'3 · API':'3 · HTML',890,155,10,colors.cyan,850,'center');
      if(!isSpa) pill(ctx,'PHP/backend + banco podem gerar o HTML',620,285,'#eee9fb',colors.purple,10);

      const responseRoute=[[remote.x,245,900,330],[900,330,worker.x+worker.w,330]];
      responseRoute.forEach(segment=>arrow(ctx,...segment,colors.gold,false,2.8));
      text(ctx,'4 · resposta volta pelo Service Worker',728,352,10.5,'#956b0d',850,'center');

      arrow(ctx,worker.x+worker.w/2,270,worker.x+worker.w/2,470,colors.mint,true,2.8);
      signal(ctx,worker.x+worker.w/2,270,worker.x+worker.w/2,470,(p+.35)%1,colors.mint,7);
      pill(ctx,'cache opcional',388,365,'#e8f8f2','#16886f',10.5);

      if(isSpa){
        arrow(ctx,worker.x+worker.w,385,controller.x-10,385,colors.purple,false,2.8);
        arrow(ctx,controller.x+controller.w/2,270,controller.x+controller.w/2,470,colors.blue,false,3);
        text(ctx,'router aplica os dados',740,432,10.5,colors.purple,850,'center');
      }else{
        arrow(ctx,worker.x+worker.w,385,controller.x+controller.w/2,470,colors.blue,false,3);
        text(ctx,'HTML aceito vira novo documento',705,425,10.5,colors.blue,850,'center');
      }
      arrow(ctx,domBox.x,555,browser.x+browser.w+10,350,colors.blue,false,3);
      flowSignal(ctx,[...outbound,...responseRoute],p,accent);
      pill(ctx,isSpa?'JSON / chunk opcional':'HTML completo',905,385,isSpa?'#e8f8fb':'#e8f8f2',isSpa?'#167c91':'#16886f',10.5);
    }else{
      if(!isSpa){
        const server={x:385,y:105,w:235,h:135};
        const backend={x:385,y:315,w:235,h:135};
        const database={x:690,y:315,w:215,h:135};
        const response={x:930,y:105,w:225,h:135};
        const domBox={x:385,y:510,w:235,h:125};

        card(ctx,server.x,server.y,server.w,server.h,'Servidor Web',['recebe a rota','chama o backend'],colors.cyan,true,'SRV');
        card(ctx,backend.x,backend.y,backend.w,backend.h,'Script de backend',['PHP (exemplo)','regras + template'],colors.purple,true,'PHP');
        card(ctx,database.x,database.y,database.w,database.h,'Banco de dados',['produto · preço · estoque','SQL ou outro banco'],colors.gold,true,'DB');
        card(ctx,response.x,response.y,response.w,response.h,'Resposta',['200 · text/html','HTML já montado'],colors.mint,true,'HTML');
        card(ctx,domBox.x,domBox.y,domBox.w,domBox.h,'Novo Document',['parser → DOM','style → layout → pixels'],colors.blue,true,'DOC');

        const path=[
          [browser.x+browser.w,235,server.x-10,173],
          [server.x+70,server.y+server.h,backend.x+70,backend.y-10],
          [backend.x+backend.w,370,database.x-10,370],
          [database.x,415,backend.x+backend.w+10,415],
          [backend.x+170,backend.y-10,server.x+170,server.y+server.h],
          [server.x+server.w,173,response.x-10,173],
          [response.x+response.w/2,response.y+response.h,response.x+response.w/2,480],
          [response.x+response.w/2,480,domBox.x+domBox.w+10,570],
          [domBox.x,570,browser.x+browser.w+10,350]
        ];
        const pathColors=[accent,colors.purple,colors.gold,colors.gold,colors.purple,colors.mint,colors.mint,colors.blue,colors.blue];
        path.forEach((segment,index)=>arrow(ctx,...segment,pathColors[index],false,3));
        flowSignal(ctx,path,p,accent);
        pill(ctx,'1 · GET da rota',270,100,'#e8f1ff',accent,10);
        pill(ctx,'2 · executa PHP / backend',380,270,'#eee9fb',colors.purple,10);
        pill(ctx,'3 · consulta e recebe dados',680,270,'#fff6df','#956b0d',10);
        pill(ctx,'4 · aplica dados ao template',650,235,'#eee9fb',colors.purple,10);
        pill(ctx,'5 · devolve HTML completo',710,120,'#e8f8f2','#16886f',10);
      }else{
        const controller={x:395,y:120,w:250,h:150};
        const remote={x:860,y:120,w:295,h:150};
        const domBox={x:395,y:480,w:250,h:140};

        card(ctx,controller.x,controller.y,controller.w,controller.h,'Router no cliente',['history.pushState()','renderiza componente'],colors.purple,true,'JS');
        card(ctx,remote.x,remote.y,remote.w,remote.h,'API',['GET /api/produtos/42','200 · JSON'],colors.cyan,true,'API');
        card(ctx,domBox.x,domBox.y,domBox.w,domBox.h,'DOM atualizado',['documento permanece','região é atualizada'],colors.blue,true,'DOM');

        const path=[
          [browser.x+browser.w,235,controller.x-10,195],
          [controller.x+controller.w,195,remote.x-10,195],
          [remote.x,245,controller.x+controller.w+10,245],
          [controller.x+controller.w/2,270,controller.x+controller.w/2,470],
          [domBox.x,555,browser.x+browser.w+10,350]
        ];
        path.forEach((segment,index)=>arrow(ctx,...segment,[accent,colors.cyan,colors.gold,colors.blue,colors.blue][index],false,3));
        flowSignal(ctx,path,p,accent);
        text(ctx,'1 · rota',355,168,10,accent,850,'center');
        text(ctx,'2 · busca dados',752,168,10,colors.cyan,850,'center');
        text(ctx,'3 · resposta',752,270,10,'#956b0d',850,'center');
        pill(ctx,'JSON / chunk opcional',690,335,'#e8f8fb','#167c91',10.5);
      }
    }

    rounded(ctx,40,675,1115,58,12,'#102849');
    const summary=isSpa?(isPwa?'shell instalado · router local · requisições mediadas pelo SW':'um documento · router local · dados/API'):(isPwa?'documentos por rota · Service Worker pode responder do cache':'um documento por rota · HTML produzido no servidor');
    text(ctx,summary,598,705,13,'#dceaf7',800,'center');
  }
  navigationButtons.forEach(button=>button.addEventListener('click',()=>{navigationMode=button.dataset.navigationMode;setPressed(navigationButtons,c=>c===button);if(navigationCaption)navigationCaption.innerHTML=navigationCaptions[navigationMode];if(reducedMotion)drawNavigation();}));

  const pwaCanvas=$('#pwaOfflineCanvas');
  const pwaButtons=$$('[data-pwa-network]');
  const pwaCaption=$('#pwaOfflineCaption');
  let pwaMode='online';
  const pwaCaptions={
    online:'<strong>Online · network first:</strong> o Service Worker tenta obter dados atuais na rede e pode armazenar a resposta. Se houver falha, uma resposta compatível do Cache API pode funcionar como fallback.',
    offline:'<strong>Offline:</strong> a tentativa de rede falha. O Service Worker só consegue responder se a estratégia tiver armazenado uma representação adequada; caso contrário, deve mostrar uma falha útil.',
    update:'<strong>Atualização:</strong> um novo Service Worker é baixado e instalado separadamente. Em geral, ele espera até que a versão anterior deixe de controlar páginas antes de ativar e assumir novos clientes.'
  };

  function drawPwaOffline(time=0){
    if(!pwaCanvas)return;const{ctx,width,height}=contextFor(pwaCanvas);clear(ctx,width,height);const p=reducedMotion ? .65 : (time%3000)/3000;
    const offline=pwaMode==='offline';const update=pwaMode==='update';
    card(ctx,35,235,205,165,'Aplicação',['fetch("/api/feed")','espera Response'],colors.blue,true,'APP');
    card(ctx,320,235,235,165,update?'SW ativo · v1':'Service Worker',['evento fetch','decide o caminho'],update?colors.purple:colors.mint,true,'SW');
    card(ctx,645,80,230,155,'Cache API',[offline?'feed armazenado ✓':update?'assets da v1':'fallback disponível','respostas controladas'],colors.mint,true,'CACHE');
    card(ctx,645,410,230,155,offline?'Rede indisponível':'Servidor / CDN',[offline?'falha de conexão':update?'sw-v2.js disponível':'200 · dados atuais','HTTPS'],offline?colors.coral:colors.cyan,!offline,'NET');
    card(ctx,955,235,210,165,'Resultado',[offline?'conteúdo salvo':update?'versão coordenada':'conteúdo atual','interface continua útil'],colors.blue,true,'✓');
    const request=[240,317,310,317];arrow(ctx,...request,colors.blue,false,3);
    if(!update){
      const toNetwork=[555,330,635,465];const networkBack=[875,465,945,345];const toCache=[555,290,635,160];const cacheBack=[875,160,945,290];
      if(offline){arrow(ctx,...toNetwork,colors.coral,true,3);text(ctx,'falha',600,405,11,colors.coral,850,'center');arrow(ctx,...toCache,colors.mint,false,3);arrow(ctx,...cacheBack,colors.mint,false,3);flowSignal(ctx,[request,toNetwork,toCache,cacheBack],p,colors.mint);}
      else{arrow(ctx,...toNetwork,colors.cyan,false,3);arrow(ctx,...networkBack,colors.cyan,false,3);arrow(ctx,760,410,760,245,colors.mint,true,2);text(ctx,'atualiza cache',780,330,10.5,colors.mint,800);flowSignal(ctx,[request,toNetwork,networkBack],p,colors.cyan);}
    }else{
      card(ctx,335,470,205,125,'SW novo · v2',['installing','waiting'],colors.purple,true,'V2');
      arrow(ctx,760,410,540,530,colors.purple,false,3);arrow(ctx,440,460,440,410,colors.purple,true,3);arrow(ctx,555,317,945,317,colors.blue,false,3);
      signal(ctx,760,410,540,530,p,colors.purple);pill(ctx,'ativa quando seguro',545,585,'#eee9fb',colors.purple);
    }
    rounded(ctx,35,605,1130,56,12,offline?'#fff3df':'#102849',offline?'#e3b655':'#102849');
    const note=offline?'OFFLINE NÃO SIGNIFICA “TUDO FUNCIONA” · depende do que foi armazenado e do desenho das operações':update?'CICLO DE VIDA EVITA TROCAR O CONTROLADOR NO MEIO DE UMA SESSÃO':'CACHE API É CONTROLADO PELO APP · O CACHE HTTP CONTINUA SENDO OUTRA CAMADA';
    text(ctx,note,600,634,12,offline?'#765511':'#dceaf7',850,'center');
  }
  pwaButtons.forEach(button=>button.addEventListener('click',()=>{pwaMode=button.dataset.pwaNetwork;setPressed(pwaButtons,c=>c===button);if(pwaCaption)pwaCaption.innerHTML=pwaCaptions[pwaMode];if(reducedMotion)drawPwaOffline();}));

  function drawAll(time=0){drawInternetHistory(time);drawWwwStack(time);drawGeneration(time);drawRecommendationFeed(time);drawIotJourney(time);drawWebMilestones(time);drawNavigation(time);drawPwaOffline(time);}
  let animationFrame;
  function animate(time){drawAll(time);animationFrame=requestAnimationFrame(animate);}
  if(reducedMotion)drawAll();else animationFrame=requestAnimationFrame(animate);
  let resizeFrame;
  window.addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{if(reducedMotion)drawAll();});});
  window.addEventListener('pagehide',()=>cancelAnimationFrame(animationFrame));
})();
