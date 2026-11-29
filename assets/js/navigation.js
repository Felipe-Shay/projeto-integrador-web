(() => {
  const root = new URL('../../', document.currentScript.src);
  const currentPath = window.location.pathname.replace(/\\/g, '/');
  const fontAwesome = document.createElement('link');
  fontAwesome.rel = 'stylesheet';
  fontAwesome.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css';
  fontAwesome.crossOrigin = 'anonymous';
  fontAwesome.referrerPolicy = 'no-referrer';
  document.head.appendChild(fontAwesome);

  const iconMap = {
    '▤': 'fa-solid fa-layer-group', '↔': 'fa-solid fa-globe', '⇆': 'fa-solid fa-arrows-left-right',
    '◫': 'fa-solid fa-server', '≡': 'fa-solid fa-envelope-open-text', '◎': 'fa-solid fa-earth-americas',
    '◇': 'fa-solid fa-sitemap', '⚗': 'fa-solid fa-flask', '◷': 'fa-solid fa-clock-rotate-left',
    '⌘': 'fa-solid fa-globe', '◈': 'fa-solid fa-timeline', '▣': 'fa-solid fa-window-restore',
    'JS': 'fa-brands fa-js', '⬢': 'fa-solid fa-cube', '⌁': 'fa-solid fa-chart-line',
    '△': 'fa-solid fa-shapes', '⌗': 'fa-solid fa-diagram-project', '{ }': 'fa-solid fa-code',
    '◉': 'fa-solid fa-gauge-high', '▧': 'fa-solid fa-display', '▰': 'fa-solid fa-box-archive',
    '⌾': 'fa-solid fa-circle-nodes', '⚡': 'fa-solid fa-bolt', '⇄': 'fa-solid fa-right-left',
    '↯': 'fa-solid fa-tower-broadcast', '↓': 'fa-solid fa-download', '⊙': 'fa-solid fa-user-shield',
    '⌖': 'fa-solid fa-compass-drafting', '▦': 'fa-solid fa-cubes', '⬡': 'fa-solid fa-hexagon-nodes',
    '≈': 'fa-solid fa-wave-square', '⛨': 'fa-solid fa-shield-halved', '⑂': 'fa-solid fa-code-branch',
    '⎈': 'fa-solid fa-dharmachakra', '☁': 'fa-solid fa-cloud', '∞': 'fa-solid fa-infinity',
    '♿': 'fa-solid fa-universal-access', '✓': 'fa-solid fa-list-check',
    'HLS': 'fa-solid fa-circle-play', 'COOKIE': 'fa-solid fa-cookie-bite',
    'ACT-IDEA': 'fa-solid fa-lightbulb', 'ACT-CODE': 'fa-solid fa-code',
    'ACT-UI': 'fa-solid fa-laptop-code', 'ACT-SHIELD': 'fa-solid fa-shield-halved',
    'ACT-DEMO': 'fa-solid fa-person-chalkboard'
  };
  const fa = (classes) => `<i class="${classes}" aria-hidden="true"></i>`;
  const icon = (token) => `<span class="web-menu-icon" aria-hidden="true">${fa(iconMap[token] || 'fa-solid fa-circle')}</span>`;
  const href = (path) => new URL(path, root).href;
  const withoutCurriculumNumber = (title) => title.replace(/^\d+(?:\.\d+)*(?:[–-]\d+(?:\.\d+)*)?\s*·\s*/, '');

  /* Cada item representa uma página didática. Tópicos vizinhos só foram unidos
     quando pertencem ao mesmo modelo mental e podem compartilhar laboratório. */
  const groups = [
    { title: '1 · FUNDAMENTOS DA WEB', items: [
      { title: '1.1–1.3 · OSI e TCP/IP', path: 'pages/fundamentos-web/fundamentos-comunicacao.html', icon: '▤' },
      { title: 'TCP × UDP · Conexão e multicast', path: 'pages/fundamentos-web/udp-datagramas.html', icon: '≈' },
      { title: '1.11 · DNS, hospedagem e TLS', path: 'pages/fundamentos-web/dns-hospedagem-tls.html', icon: '◎' },
      { title: '1.4–1.5 · HTTP, HTTPS e versões', path: 'pages/fundamentos-web/http-https-versoes.html', icon: '↔' },
      { title: 'HTTP Live Streaming · HLS', path: 'pages/fundamentos-web/http-live-streaming.html', icon: 'HLS' },
      { title: '1.6–1.7 · WebSocket e MQTT', path: 'pages/fundamentos-web/websocket-mqtt.html', icon: '⇆' },
      { title: '1.8 · Cliente e servidor', path: 'pages/fundamentos-web/cliente-servidor.html', icon: '◫' },
      { title: '1.9 · Estrutura das mensagens HTTP', path: 'pages/fundamentos-web/mensagens-http.html', icon: '≡' },
      { title: '1.10 · Métodos, status codes, headers, cookies e sessões', path: 'pages/fundamentos-web/http-metodos-estado.html', icon: 'COOKIE' },
      { title: 'HTML → DOM → renderização', path: 'pages/fundamentos-web/renderizacao-dom.html', icon: '▧' }
    ]},
    { title: '2 · HISTÓRIA E PADRÕES', items: [
      { title: 'Internet, ARPANET e TCP/IP', path: 'pages/historia-padroes/historia-internet.html', icon: '◷' },
      { title: 'WWW, HTML, padrões e gerações da Web', path: 'pages/historia-padroes/geracoes-web.html', icon: '◈' },
      { title: 'MPA, SPA e PWA', path: 'pages/historia-padroes/mpa-spa-pwa.html', icon: '▣' }
    ]},
    { title: '7 · INFRAESTRUTURA E CLOUD', items: [
      { title: '7.1–7.2 · Git e colaboração', path: 'pages/infraestrutura-cloud/git-colaboracao.html', icon: '⑂' },
      { title: '7.3–7.5 · Docker e Compose', path: 'pages/infraestrutura-cloud/docker-compose.html', icon: '⬢' },
      { title: '7.6 · Kubernetes', path: 'pages/infraestrutura-cloud/kubernetes.html', icon: '⎈' },
      { title: '7.7–7.8 · Cloud e Serverless', path: 'pages/infraestrutura-cloud/cloud-serverless.html', icon: '☁' },
      { title: '7.9 · CI/CD', path: 'pages/infraestrutura-cloud/ci-cd.html', icon: '∞' },
      { title: '7.10 · Logs, métricas e tracing', path: 'pages/infraestrutura-cloud/observabilidade.html', icon: '⌁' }
    ]},
    { title: '3 · JAVASCRIPT MODERNO', items: [
      { title: '3.1 · Ecossistema JavaScript', icon: 'JS' },
      { title: '3.2–3.3 · Node.js e NPM', icon: '⬢' },
      { title: '3.4–3.6 · Front, back e frameworks', icon: '⌁' },
      { title: '3.7 · Angular, React e Vue.js', icon: '△' },
      { title: '3.8 · Componentes, rotas e estado', icon: '⌗' },
      { title: '3.9 · API com Node.js', icon: '{ }' }
    ]},
    { title: '4 · RENDERIZAÇÃO E DESEMPENHO', items: [
      { title: '4.1 · Ciclo de renderização', icon: '◉' },
      { title: '4.2–4.6 · CSR, SSR, SSG e ISR', icon: '▧' },
      { title: '4.7 · Estratégias de cache', icon: '▰' },
      { title: '4.8 · CDN', icon: '⌾' },
      { title: '4.9 · Otimização de recursos', icon: '⚡' },
      { title: '4.10 · Core Web Vitals', icon: '⌁' }
    ]},
    { title: '5 · APIs E INTEGRAÇÕES', items: [
      { title: '5.1–5.4 · REST, SOAP e GraphQL', icon: '⇄' },
      { title: '5.5–5.8 · gRPC, filas e webhooks', icon: '↯' },
      { title: '5.9 · Consumo de APIs', icon: '↓' },
      { title: '5.10 · OpenAPI e Swagger', icon: '▤' },
      { title: '5.11 · Autenticação e autorização', icon: '⊙' }
    ]},
    { title: '6 · ARQUITETURA DE SOFTWARE', items: [
      { title: '6.1–6.2 · Mapa das decisões', icon: '⌖' },
      { title: '6.3.1–4 · Monólito, SOA e microsserviços', icon: '▦' },
      { title: '6.3.5 · MVC, Clean e Hexagonal', icon: '⬡' },
      { title: '6.3.6–7 · Eventos, batch e streams', icon: '≈' },
      { title: '6.3.8 · Táticas de resiliência', icon: '⛨' },
      { title: '6.3.9 · Escala e observabilidade', icon: '⌁' },
      { title: 'Laboratório integrador', icon: '⚗' }
    ]},
    { title: '8 · SEGURANÇA E PROJETO', items: [
      { title: '8.1–8.4 · Segurança e OWASP', icon: '⛨' },
      { title: '8.5 · Acessibilidade digital', icon: '♿' },
      { title: '8.6 · Usabilidade e UX', icon: '◉' },
      { title: '8.7 · Projeto Web completo', icon: '✓' }
    ]},
    { title: '9 · ATIVIDADES', items: [
      { title: 'Etapa 1 · Descoberta e protótipo', path: 'pages/atividades/atividades-projeto-integrador.html#atividade-1', icon: 'ACT-IDEA' },
      { title: 'Etapa 2 · Node, Express e Docker', path: 'pages/atividades/atividades-projeto-integrador.html#atividade-2', icon: 'ACT-CODE' },
      { title: 'Etapa 3 · Front-end com framework', path: 'pages/atividades/atividades-projeto-integrador.html#atividade-3', icon: 'ACT-UI' },
      { title: 'Etapa 4 · Segurança, slices e cloud', path: 'pages/atividades/atividades-projeto-integrador.html#atividade-4', icon: 'ACT-SHIELD' },
      { title: 'Etapa 5 · Apresentação final', path: 'pages/atividades/atividades-projeto-integrador.html#atividade-5', icon: 'ACT-DEMO' }
    ]}
  ];

  function itemMarkup(item) {
    const targetUrl = item.path ? new URL(item.path, root) : null;
    const currentHash = window.location.hash || '#atividade-1';
    const active = targetUrl && currentPath.endsWith(targetUrl.pathname) && (!targetUrl.hash || targetUrl.hash === currentHash);
    if (item.children) {
      return `<details class="web-menu-branch"><summary>${icon(item.icon)}<span class="web-menu-label">${withoutCurriculumNumber(item.title)}</span><span class="web-branch-arrow">⌄</span></summary><div class="web-submenu">${item.children.map(child => `<span class="web-submenu-item">${child}</span>`).join('')}</div></details>`;
    }
    if (item.path) return `<a class="web-menu-link${active ? ' active' : ''}" href="${href(item.path)}">${icon(item.icon)}<span class="web-menu-label">${withoutCurriculumNumber(item.title)}</span></a>`;
    return `<span class="web-menu-link is-planned" title="Esta página será adicionada à trilha em breve">${icon(item.icon)}<span class="web-menu-copy"><span class="web-menu-label">${withoutCurriculumNumber(item.title)}</span><span class="web-soon">em breve</span></span></span>`;
  }

  const sidebar = document.createElement('aside');
  sidebar.className = 'web-sidebar';
  sidebar.setAttribute('aria-label', 'Navegação principal da trilha');
  sidebar.innerHTML = `
    <div class="web-sidebar-head">
      <a class="web-brand" href="${href('index.html')}" aria-label="Web Engineering Lab, início">
        <span class="web-brand-mark" aria-hidden="true">${fa('fa-solid fa-layer-group')}</span>
        <span class="web-brand-name">Web Engineering Lab</span>
      </a>
      <button class="web-sidebar-toggle" type="button" aria-label="Recolher menu lateral" title="Recolher menu">${fa('fa-solid fa-angles-left')}</button>
    </div>
    <nav class="web-sidebar-scroll">${groups.map(group => `<section class="web-menu-group"><h2>${withoutCurriculumNumber(group.title)}</h2>${group.items.map(itemMarkup).join('')}</section>`).join('')}</nav>`;

  const topbar = document.querySelector('.site-header');
  if (topbar) topbar.innerHTML = `<div class="web-topbar"><nav class="web-topbar-actions" aria-label="Ações da página"><button class="web-topbar-action web-back-button" type="button">${fa('fa-solid fa-arrow-left')}<span>Voltar</span></button><a class="web-topbar-action" href="${href('index.html')}">${fa('fa-solid fa-house')}<span>Home</span></a></nav></div>`;
  const backdrop = document.createElement('div');
  backdrop.className = 'web-sidebar-backdrop';
  const mobileTrigger = document.createElement('button');
  mobileTrigger.className = 'web-mobile-trigger';
  mobileTrigger.type = 'button';
  mobileTrigger.setAttribute('aria-label', 'Abrir menu lateral');
  mobileTrigger.innerHTML = fa('fa-solid fa-bars');
  document.body.insertBefore(sidebar, document.body.firstChild);
  document.body.insertBefore(backdrop, sidebar.nextSibling);
  document.body.insertBefore(mobileTrigger, backdrop.nextSibling);

  let siteFooter = document.querySelector('body > .site-footer');
  if (!siteFooter) {
    siteFooter = document.createElement('footer');
    siteFooter.className = 'site-footer';
    siteFooter.innerHTML = `
      <p class="footer-credit">
        <a href="https://mateusvalente.github.io/programacao-para-internet/">Programação para Internet</a>
        © 2026 por <a href="https://mateusvalente.dev/">Mateus de Sousa Valente, Mestre em Inovação Tecnológica</a> está licenciado sob
        <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>
        <span class="license-icons" aria-label="Creative Commons: Atribuição, Não Comercial e Compartilha Igual">
          <img src="https://mirrors.creativecommons.org/presskit/icons/cc.svg" alt="Creative Commons" />
          <img src="https://mirrors.creativecommons.org/presskit/icons/by.svg" alt="Atribuição" />
          <img src="https://mirrors.creativecommons.org/presskit/icons/nc.svg" alt="Não Comercial" />
          <img src="https://mirrors.creativecommons.org/presskit/icons/sa.svg" alt="Compartilha Igual" />
        </span>
      </p>`;
    document.body.appendChild(siteFooter);
  }
  document.body.classList.add('web-navigation-ready');

  const syncHashActiveState = () => {
    const currentHash = window.location.hash || '#atividade-1';
    sidebar.querySelectorAll('.web-menu-link[href]').forEach(link => {
      const targetUrl = new URL(link.href);
      if (targetUrl.pathname === window.location.pathname && targetUrl.hash) {
        link.classList.toggle('active', targetUrl.hash === currentHash);
      }
    });
  };
  window.addEventListener('hashchange', syncHashActiveState);

  const toggle = sidebar.querySelector('.web-sidebar-toggle');
  const setCollapsed = (collapsed) => {
    document.body.classList.toggle('web-sidebar-collapsed', collapsed);
    toggle.innerHTML = fa(collapsed ? 'fa-solid fa-angles-right' : 'fa-solid fa-angles-left');
    toggle.setAttribute('aria-label', collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral');
    localStorage.setItem('web-sidebar-collapsed', String(collapsed));
  };
  /* Cada página abre com a área de leitura maximizada. O menu pode ser fixado
     aberto durante a navegação atual pelo controle exibido no hover. */
  setCollapsed(true);
  toggle.addEventListener('click', () => setCollapsed(!document.body.classList.contains('web-sidebar-collapsed')));

  const openMobile = () => { sidebar.classList.add('mobile-open'); backdrop.classList.add('visible'); };
  const closeMobile = () => { sidebar.classList.remove('mobile-open'); backdrop.classList.remove('visible'); };
  mobileTrigger.addEventListener('click', openMobile);
  topbar?.querySelector('.web-back-button')?.addEventListener('click', () => {
    if (window.history.length > 1) window.history.back();
    else window.location.href = href('index.html');
  });
  backdrop.addEventListener('click', closeMobile);
  window.addEventListener('keydown', event => { if (event.key === 'Escape') closeMobile(); });
})();
