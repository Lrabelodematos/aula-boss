/* ==========================================================
   Motor da apresentação: navegação, passos, simulações,
   cronômetros, fundo animado e modo apresentador.
   Roda offline, direto do arquivo (file://), no Chrome.
   ========================================================== */
'use strict';
(function () {
  const Q = new URLSearchParams(location.search);
  const AP = Q.has('apresentador');
  const palco = document.getElementById('palco');
  const slides = Array.from(palco.querySelectorAll(':scope > .slide'));
  const N = slides.length;
  let atual = 0, passo = 0, iniciado = false;

  const ATOS = { '0': 'Antes de começar', '1': 'Ato 1 · Abertura', '2': 'Ato 2 · O jogo mudou', '3': 'Ato 3 · A escada da IA', '4': 'Ato 4 · Mão na massa', '5': 'Ato 5 · Fechamento' };
  const FIM_ATO = { '1': 360, '2': 720, '3': 2415, '4': 3075, '5': 3435 };

  /* ---------- utilidades ---------- */
  const seg = (t) => { if (t == null || t === '') return null; const [m, s] = String(t).split(':').map(Number); return m * 60 + (s || 0); };
  const fmt = (s) => { const neg = s < 0; s = Math.abs(Math.round(s)); const m = Math.floor(s / 60), r = s % 60; return (neg ? '-' : '') + m + ':' + String(r).padStart(2, '0'); };
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  const ler = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } };

  let avisoT;
  function aviso(msg, publico) {
    if (!AP && !publico) return;
    const el = document.getElementById('aviso');
    if (!el) return;
    el.textContent = msg; el.classList.add('on');
    clearTimeout(avisoT); avisoT = setTimeout(() => el.classList.remove('on'), 2600);
  }

  /* ---------- escala do palco ---------- */
  function escalar() {
    // clientWidth/Height: no celular, innerWidth cresce junto com o palco e o slide sai cortado
    const de = document.documentElement;
    const s = Math.min((de.clientWidth || innerWidth) / 1920, (de.clientHeight || innerHeight) / 1080);
    palco.style.setProperty('--escala', s);
  }

  /* ---------- decoração gerada ---------- */
  function decorar() {
    palco.querySelectorAll('.graos').forEach((g) => {
      for (let i = 0; i < 42; i++) {
        const e = document.createElement('i');
        e.style.setProperty('--x', (Math.random() * 1200 - 600).toFixed(0) + 'px');
        e.style.top = (Math.random() * 80 - 40).toFixed(0) + 'px';
        e.style.animationDelay = (0.5 + Math.random() * 1.2).toFixed(2) + 's';
        g.appendChild(e);
      }
    });
    palco.querySelectorAll('.faiscas').forEach((f) => {
      for (let i = 0; i < 18; i++) {
        const e = document.createElement('i');
        e.style.setProperty('--a', (i * 20 + Math.random() * 10).toFixed(0) + 'deg');
        e.style.setProperty('--t', (0.1 + Math.random() * 0.5).toFixed(2) + 's');
        f.appendChild(e);
      }
    });
    palco.querySelectorAll('.multi').forEach((m) => {
      [[-170, -110], [170, -120], [-220, 10], [220, 0], [-80, -180], [90, -190], [0, -215]].forEach(([x, y], i) => {
        const e = document.createElement('i');
        e.style.setProperty('--x', x + 'px'); e.style.setProperty('--y', y + 'px'); e.style.setProperty('--t', (i * 0.08).toFixed(2) + 's');
        m.appendChild(e);
      });
    });
    palco.querySelectorAll('.pessoas').forEach((p) => {
      for (let i = 0; i < 10; i++) p.insertAdjacentHTML('beforeend', `<svg class="ico${i === 9 ? ' apagada' : ''}" style="animation-delay:${(0.6 + i * 0.08).toFixed(2)}s"><use href="#i-pessoa"/></svg>`);
    });
    palco.querySelectorAll('.contagem').forEach((c) => {
      const C = 2 * Math.PI * 140;
      c.innerHTML = `<svg viewBox="0 0 300 300"><circle class="trilho" cx="150" cy="150" r="140"/><circle class="arco" cx="150" cy="150" r="140" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="0"/></svg><div class="cont-num">${fmt(+c.dataset.segundos)}</div><div class="cont-rot">${c.dataset.rotulo || ''}</div>`;
      c._C = C;
    });
    slides.forEach((s) => {
      if (s.dataset.escada) s.insertAdjacentHTML('beforeend', `<div class="mini-escada" data-nivel="${s.dataset.escada}"><i></i><i></i><i></i><span>Degrau ${s.dataset.escada}</span></div>`);
    });
  }

  /* ---------- preparação dos slides ---------- */
  function embrulhar(el) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nos = []; while (w.nextNode()) nos.push(w.currentNode);
    nos.forEach((n) => {
      if (!n.nodeValue.trim()) return;
      const frag = document.createDocumentFragment();
      n.nodeValue.split(/(\s+)/).forEach((p) => {
        if (!p) return;
        if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(p));
        else { const sp = document.createElement('span'); sp.className = 'w'; sp.textContent = p; frag.appendChild(sp); }
      });
      n.parentNode.replaceChild(frag, n);
    });
  }
  function calcMax(s) {
    let m = 0;
    s.querySelectorAll('[data-step]').forEach((el) => { m = Math.max(m, +el.dataset.step); });
    s.querySelectorAll('[data-sai]').forEach((el) => { m = Math.max(m, +el.dataset.sai); });
    s.querySelectorAll('[data-seq]').forEach((el) => { m = Math.max(m, +el.dataset.seq); });
    s.querySelectorAll('[data-add]').forEach((el) => el.dataset.add.split(/\s+/).forEach((p) => { m = Math.max(m, +p.split(':')[0]); }));
    return m;
  }
  function formatar(el, v) {
    const c = +(el.dataset.casas || 0);
    return v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
  }
  function preparar() {
    slides.forEach((s, i) => {
      s.dataset.i = i;
      s.querySelectorAll('[data-tipo="digitar"]').forEach((el) => { el.dataset.texto = el.textContent.trim(); el.textContent = ''; });
      s.querySelectorAll('[data-tipo="fluxo"]').forEach(embrulhar);
      s.querySelectorAll('.conta').forEach((el) => { el.textContent = formatar(el, +(el.dataset.de || 0)); });
      s._max = calcMax(s);
      s._tok = 0;
    });
  }

  /* ---------- estado de um slide ---------- */
  function aplicarPassos(s, n) {
    s.dataset.estado = n;
    s.querySelectorAll('[data-step]').forEach((el) => el.classList.toggle('on', n >= +el.dataset.step));
    s.querySelectorAll('[data-sai]').forEach((el) => el.classList.toggle('fora', n >= +el.dataset.sai));
    s.querySelectorAll('[data-add]').forEach((el) => el.dataset.add.split(/\s+/).forEach((p) => {
      const [k, c] = p.split(':'); el.classList.toggle(c, n >= +k);
    }));
  }
  function gatilho(el) {
    const a = el.closest('[data-step]');
    return a ? +a.dataset.step : 0;
  }
  function zerar(s) {
    s._tok++;
    s.querySelectorAll('[data-seq]').forEach((el) => {
      el.classList.remove('vis', 'clicado', 'digitando');
      if (el.dataset.texto !== undefined) el.textContent = '';
      el.querySelectorAll('.w').forEach((w) => w.classList.remove('v'));
    });
    s.querySelectorAll('.conta').forEach((el) => { el.textContent = formatar(el, +(el.dataset.de || 0)); });
  }
  function completar(s, n) {
    s.querySelectorAll('[data-seq]').forEach((el) => {
      const ok = +el.dataset.seq <= n && el.dataset.tipo !== 'pensar';
      el.classList.toggle('vis', ok);
      el.classList.remove('digitando');
      if (el.dataset.tipo === 'clicar') el.classList.toggle('clicado', ok);
      if (el.dataset.texto !== undefined) el.textContent = ok ? el.dataset.texto : '';
      el.querySelectorAll('.w').forEach((w) => w.classList.toggle('v', ok));
    });
    s.querySelectorAll('.conta').forEach((el) => { if (gatilho(el) <= n) el.textContent = formatar(el, +el.dataset.ate); });
  }

  /* ---------- animações disparadas por passo ---------- */
  function contar(el, s) {
    const tok = s._tok, ate = +el.dataset.ate, de = +(el.dataset.de || 0), dur = +(el.dataset.dur || 1600), atraso = +(el.dataset.atraso || 0);
    el.textContent = formatar(el, de);
    setTimeout(() => {
      const t0 = performance.now();
      const f = (t) => {
        if (s._tok !== tok) return;
        const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = formatar(el, de + (ate - de) * e);
        if (p < 1) requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    }, atraso);
  }
  async function digitar(el, s, tok) {
    const txt = Array.from(el.dataset.texto || '');
    el.textContent = ''; el.classList.add('digitando');
    const ms = Math.max(18, Math.min(42, 1500 / Math.max(1, txt.length)));
    for (let i = 0; i < txt.length; i++) {
      if (s._tok !== tok) return;
      el.textContent += txt[i];
      await esperar(ms);
    }
    el.classList.remove('digitando');
  }
  async function fluxo(el, s, tok) {
    const ws = el.querySelectorAll('.w');
    const ms = Math.max(25, Math.min(70, 2400 / Math.max(1, ws.length)));
    for (const w of ws) {
      if (s._tok !== tok) return;
      w.classList.add('v');
      await esperar(ms);
    }
  }
  async function rodarSeq(s, k) {
    const tok = s._tok;
    const itens = Array.from(s.querySelectorAll(`[data-seq="${k}"]`)).sort((a, b) => (+a.dataset.ordem || 0) - (+b.dataset.ordem || 0));
    for (const el of itens) {
      if (s._tok !== tok) return;
      const antes = +(el.dataset.antes || 0);
      if (antes) { await esperar(antes); if (s._tok !== tok) return; }
      const tipo = el.dataset.tipo || 'aparecer';
      if (tipo === 'pensar') {
        el.classList.add('vis');
        await esperar(+(el.dataset.dur || 1100));
        el.classList.remove('vis');
        if (s._tok !== tok) return;
        continue;
      }
      el.classList.add('vis');
      if (tipo === 'digitar') await digitar(el, s, tok);
      else if (tipo === 'fluxo') await fluxo(el, s, tok);
      else if (tipo === 'clicar') { await esperar(550); if (s._tok !== tok) return; el.classList.add('clicado'); await esperar(350); }
      if (s._tok !== tok) return;
      await esperar(+(el.dataset.espera || 280));
    }
  }
  const GANCHOS = {
    confete(el) {
      const box = document.createElement('div'); box.className = 'confete';
      const cores = ['#FF7A1A', '#2BD9F0', '#F5C451', '#EAF0F7', '#3BE38C'];
      for (let i = 0; i < 90; i++) {
        const p = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 180 + Math.random() * 520;
        p.style.setProperty('--x', (Math.cos(a) * d).toFixed(0) + 'px');
        p.style.setProperty('--y', (Math.sin(a) * d - 200).toFixed(0) + 'px');
        p.style.setProperty('--r', (Math.random() * 900 - 450).toFixed(0) + 'deg');
        p.style.background = cores[i % cores.length];
        p.style.animationDelay = (Math.random() * 0.15).toFixed(2) + 's';
        box.appendChild(p);
      }
      el.appendChild(box);
      setTimeout(() => box.remove(), 2800);
    },
  };
  function entrarPasso(s, k) {
    s.querySelectorAll('.conta').forEach((el) => { if (gatilho(el) === k) contar(el, s); });
    rodarSeq(s, k);
    s.querySelectorAll('[data-ao-ligar]').forEach((el) => el.dataset.aoLigar.split(/\s+/).forEach((p) => {
      const [n, nome] = p.split(':'); if (+n === k && GANCHOS[nome]) GANCHOS[nome](el, s);
    }));
  }

  /* ---------- vídeo de abertura ---------- */
  function capturar(v) {
    if (!v || v.readyState < 2) return;
    palco.querySelectorAll('canvas.captura').forEach((cv) => {
      try { cv.width = 960; cv.height = 540; cv.getContext('2d').drawImage(v, 0, 0, 960, 540); cv.classList.add('tem'); } catch (e) { /* quadro indisponível */ }
    });
  }
  function entrar(s) {
    s.querySelectorAll('.contagem').forEach((c) => { if (!c._ini) c._ini = Date.now(); });
    const v = s.querySelector('video');
    if (v && !AP) {
      try { v.currentTime = 0; } catch (e) { /* ainda carregando */ }
      const p = v.play();
      if (p && p.catch) p.then(() => s.classList.remove('bloqueado')).catch(() => s.classList.add('bloqueado'));
    }
  }
  function sair(s, destino) {
    const v = s.querySelector('video');
    if (v) { if (destino > +s.dataset.i) capturar(v); v.pause(); s.classList.remove('bloqueado'); }
  }

  /* ---------- navegação ---------- */
  function ir(i, n, op) {
    op = op || {};
    const animar = op.animar !== false, remoto = !!op.remoto;
    i = Math.max(0, Math.min(N - 1, i | 0));
    const s = slides[i];
    n = Math.max(0, Math.min(s._max, n | 0));
    if (!iniciado || i !== atual) {
      const ant = slides[atual];
      if (iniciado && ant !== s) sair(ant, i);
      slides.forEach((x, j) => { x.classList.toggle('ativo', j === i); x.classList.toggle('passado', j < i); });
      zerar(s); aplicarPassos(s, n);
      if (animar && n === 0) entrarPasso(s, 0); else completar(s, n);
      entrar(s);
    } else if (n !== passo) {
      s._tok++;
      if (animar && n === passo + 1) { completar(s, passo); aplicarPassos(s, n); entrarPasso(s, n); }
      else { aplicarPassos(s, n); completar(s, n); }
    }
    atual = i; passo = n; iniciado = true;
    depoisDeIr(remoto);
  }
  function avancar() {
    if (passo < slides[atual]._max) ir(atual, passo + 1);
    else if (atual < N - 1) ir(atual + 1, 0);
  }
  function voltar() {
    if (passo > 0) ir(atual, passo - 1);
    else if (atual > 0) ir(atual - 1, slides[atual - 1]._max, { animar: false });
  }
  function depoisDeIr(remoto) {
    const s = slides[atual];
    palco.classList.toggle('limpo', s.hasAttribute('data-limpo'));
    const f = document.getElementById('fundo'); if (f) f.classList.toggle('apagado', s.dataset.fundo === 'off');
    const prog = palco.querySelector('#rodape .prog i'); if (prog) prog.style.setProperty('--p', (atual / (N - 1) * 100).toFixed(1) + '%');
    if (!remoto) {
      enviar({ tipo: 'ir', i: atual, n: passo });
      if (atual >= 1 && relogio.inicio == null) iniciarRelogio();
    }
    gravar('boss-copia-pos', { i: atual, n: passo });
    if (AP) atualizarAP();
  }

  /* ---------- relógio da aula ---------- */
  let relogio = ler('boss-copia-relogio') || { inicio: null, pausa: null };
  const salvarRelogio = () => gravar('boss-copia-relogio', relogio);
  function decorrido() { return relogio.inicio == null ? null : ((relogio.pausa != null ? relogio.pausa : Date.now()) - relogio.inicio) / 1000; }
  function iniciarRelogio() { relogio = { inicio: Date.now(), pausa: null }; salvarRelogio(); enviar({ tipo: 'relogio', relogio }); aviso('Relógio da aula iniciado'); }
  function alternarRelogio() {
    if (relogio.inicio == null) return iniciarRelogio();
    if (relogio.pausa == null) { relogio.pausa = Date.now(); aviso('Relógio pausado'); }
    else { relogio.inicio += Date.now() - relogio.pausa; relogio.pausa = null; aviso('Relógio retomado'); }
    salvarRelogio(); enviar({ tipo: 'relogio', relogio });
  }
  function zerarRelogio() { relogio = { inicio: null, pausa: null }; salvarRelogio(); enviar({ tipo: 'relogio', relogio }); aviso('Relógio zerado'); }

  /* ---------- cronômetros do telão ---------- */
  function reiniciarContagem(propagar) {
    slides[atual].querySelectorAll('.contagem').forEach((c) => { c._ini = Date.now(); });
    if (propagar) enviar({ tipo: 'contagem' });
    aviso('Cronômetro reiniciado');
  }
  function tick() {
    palco.querySelectorAll('.contagem').forEach((c) => {
      if (!c._ini) return;
      const tot = +c.dataset.segundos, r = Math.max(0, tot - (Date.now() - c._ini) / 1000);
      c.querySelector('.cont-num').textContent = r <= 0 ? 'Tempo!' : fmt(Math.ceil(r));
      c.querySelector('.arco').style.strokeDashoffset = (c._C * (1 - r / tot)).toFixed(1);
      c.classList.toggle('alerta', r <= 60 && r > 0);
      c.classList.toggle('acabou', r <= 0);
    });
    if (AP) atualizarRelogioAP();
  }

  /* ---------- tela preta e tela cheia ---------- */
  let pretoOn = false;
  function alternarPreto(v, remoto) {
    pretoOn = typeof v === 'boolean' ? v : !pretoOn;
    document.getElementById('preto').classList.toggle('on', pretoOn && !AP);
    if (!remoto) enviar({ tipo: 'preto', v: pretoOn });
    if (AP) atualizarAP();
  }
  function telaCheia() {
    if (!document.fullscreenElement) { const p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); }
    else if (document.exitFullscreen) document.exitFullscreen();
  }

  /* ---------- comunicação entre as duas janelas ---------- */
  const ID = Math.random().toString(36).slice(2);
  let outra = null, contador = 0, ultimoPulso = 0;
  const vistos = new Set();
  const bc = ('BroadcastChannel' in window) ? new BroadcastChannel('boss-copia-aula') : null;
  function enviar(m) {
    m.app = 'boss'; m.de = ID; m.id = ID + '-' + (++contador);
    try { if (outra && !outra.closed) outra.postMessage(m, '*'); } catch (e) { /* janela fechada */ }
    try { if (bc) bc.postMessage(m); } catch (e) { /* sem canal */ }
    try { localStorage.setItem('boss-copia-msg', JSON.stringify(m)); } catch (e) { /* sem armazenamento */ }
  }
  function receber(m, fonte) {
    if (!m || m.app !== 'boss' || m.de === ID || vistos.has(m.id)) return;
    vistos.add(m.id); if (vistos.size > 400) vistos.clear();
    if (fonte && fonte !== window) outra = fonte;
    ultimoPulso = Date.now();
    switch (m.tipo) {
      case 'ir': ir(m.i, m.n, { remoto: true }); break;
      case 'ola': enviar({ tipo: 'estado', i: atual, n: passo, relogio, preto: pretoOn }); break;
      case 'estado':
        relogio = m.relogio || relogio; salvarRelogio();
        ir(m.i, m.n, { animar: false, remoto: true });
        if (typeof m.preto === 'boolean') alternarPreto(m.preto, true);
        break;
      case 'relogio': relogio = m.relogio; salvarRelogio(); break;
      case 'preto': alternarPreto(m.v, true); break;
      case 'contagem': reiniciarContagem(false); break;
      default: break;
    }
  }
  window.addEventListener('message', (e) => receber(e.data, e.source));
  if (bc) bc.onmessage = (e) => receber(e.data, null);
  window.addEventListener('storage', (e) => { if (e.key === 'boss-copia-msg' && e.newValue) { try { receber(JSON.parse(e.newValue), null); } catch (err) { /* mensagem inválida */ } } });
  setInterval(() => enviar({ tipo: 'pulso' }), 2000);

  function abrirAP() {
    const url = location.href.split('#')[0].split('?')[0] + '?apresentador';
    const w = window.open(url, 'boss-copia-apresentador', 'popup,width=1366,height=820');
    if (w) outra = w;
  }

  /* ---------- teclado e mouse ---------- */
  let buffer = '', bufT;
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (/^[0-9]$/.test(k)) {
      buffer += k; clearTimeout(bufT); bufT = setTimeout(() => { buffer = ''; }, 2500);
      aviso('Ir para o slide ' + buffer + ' (Enter)', true); return;
    }
    if (k === 'Enter' && buffer) { e.preventDefault(); const alvo = +buffer - 1; buffer = ''; ir(alvo, 0); return; }
    switch (k) {
      case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ': case 'Enter': e.preventDefault(); avancar(); break;
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace': e.preventDefault(); voltar(); break;
      case 'Home': e.preventDefault(); ir(0, 0); break;
      case 'End': e.preventDefault(); ir(N - 1, 0); break;
      case 'b': case 'B': case '.': case ',': alternarPreto(); break;
      case 'f': case 'F': if (!AP) telaCheia(); break;
      case 'p': case 'P': if (!AP) abrirAP(); break;
      case 't': case 'T': alternarRelogio(); break;
      case 'r': case 'R': reiniciarContagem(true); break;
      case 'h': case 'H': case '?': document.getElementById('ajuda').classList.toggle('on'); break;
      case 'Escape': document.getElementById('ajuda').classList.remove('on'); buffer = ''; if (pretoOn) alternarPreto(false); break;
      case 'F5': e.preventDefault(); break;
      default: break;
    }
  });
  let cursorT;
  document.addEventListener('mousemove', () => {
    document.body.classList.add('mostra-cursor');
    clearTimeout(cursorT); cursorT = setTimeout(() => document.body.classList.remove('mostra-cursor'), 2000);
  });
  document.addEventListener('click', () => {
    if (AP) return;
    const v = slides[atual].querySelector('video');
    if (v && v.paused) { const p = v.play(); if (p && p.then) p.then(() => slides[atual].classList.remove('bloqueado')).catch(() => {}); }
  });

  /* ---------- imagens que podem faltar ---------- */
  function imagens() {
    palco.querySelectorAll('img.qr-material').forEach((img) => {
      img.addEventListener('error', () => { if (!img.dataset.reserva) { img.dataset.reserva = '1'; img.src = 'midia/qr-material-pendente.svg'; } });
      img.src = img.getAttribute('src');
    });
    palco.querySelectorAll('figure.foto img').forEach((img) => {
      img.addEventListener('error', () => img.closest('figure').classList.add('falta'));
      img.addEventListener('load', () => img.closest('figure').classList.remove('falta'));
      img.src = img.getAttribute('src');
    });
    const v = palco.querySelector('video.video-abertura');
    if (v) {
      const s = v.closest('.slide');
      v.addEventListener('loadeddata', () => s.classList.add('com-video'));
      v.addEventListener('error', () => s.classList.remove('com-video'));
      if (v.readyState >= 2) s.classList.add('com-video');
    }
  }

  /* ---------- fundo animado ---------- */
  function fundo() {
    const cv = document.getElementById('fundo'); if (!cv) return;
    const ctx = cv.getContext('2d');
    let W, H, g, ox, oy;
    const pulsos = [];
    function medir() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const s = Math.min(W / 1920, H / 1080); g = 80 * s; ox = (W - 1920 * s) / 2; oy = (H - 1080 * s) / 2;
    }
    function novo(p) {
      p = p || {};
      p.h = Math.random() < 0.6;
      p.cor = Math.random() < 0.55 ? '255,122,26' : '43,217,240';
      p.d = Math.random() < 0.5 ? 1 : -1;
      p.v = (0.5 + Math.random() * 0.9) * (g / 80) * 1.3;
      p.len = (90 + Math.random() * 170) * (g / 80);
      const lim = p.h ? H : W, base = p.h ? (oy % g) : (ox % g);
      p.c = base + Math.floor(Math.random() * (lim / g + 1)) * g;
      const tam = p.h ? W : H;
      p.p = p.d > 0 ? -Math.random() * tam * 0.5 : tam + Math.random() * tam * 0.5;
      return p;
    }
    medir(); for (let i = 0; i < 12; i++) pulsos.push(novo());
    addEventListener('resize', () => { medir(); pulsos.forEach(novo); });
    function quadro() {
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(140,170,210,0.05)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let x = ox % g; x < W; x += g) { ctx.moveTo(Math.round(x) + 0.5, 0); ctx.lineTo(Math.round(x) + 0.5, H); }
      for (let y = oy % g; y < H; y += g) { ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(W, Math.round(y) + 0.5); }
      ctx.stroke();
      pulsos.forEach((p) => {
        p.p += p.v * p.d;
        const x1 = p.h ? p.p : p.c, y1 = p.h ? p.c : p.p;
        const x0 = p.h ? p.p - p.len * p.d : p.c, y0 = p.h ? p.c : p.p - p.len * p.d;
        const gr = ctx.createLinearGradient(x0, y0, x1, y1);
        gr.addColorStop(0, `rgba(${p.cor},0)`); gr.addColorStop(1, `rgba(${p.cor},0.55)`);
        ctx.strokeStyle = gr; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.fillStyle = `rgba(${p.cor},0.95)`; ctx.shadowColor = `rgba(${p.cor},1)`; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(x1, y1, 2, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
        const tam = p.h ? W : H;
        if ((p.d > 0 && p.p - p.len > tam) || (p.d < 0 && p.p + p.len < 0)) novo(p);
      });
      requestAnimationFrame(quadro);
    }
    requestAnimationFrame(quadro);
  }

  /* ==========================================================
     MODO APRESENTADOR
     ========================================================== */
  const ap = {};
  function montarAP() {
    document.body.classList.add('modo-ap');
    document.title = 'Apresentador · Não Enterre Seu Talento';
    const el = document.createElement('div'); el.id = 'ap';
    el.innerHTML = `
      <header class="ap-topo">
        <div class="ap-relogio" id="ap-relbox"><span class="ap-rot">Relógio da aula</span><b id="ap-tempo">0:00</b><em id="ap-status"></em></div>
        <div><span class="ap-rot">Este slide</span><b id="ap-janela">—</b><em id="ap-passo"></em></div>
        <div><span class="ap-rot" id="ap-ato-nome">—</span><b id="ap-ato-fim">—</b><em id="ap-ato-falta"></em></div>
        <div><span class="ap-rot">Cronômetro do telão</span><b id="ap-contagem">—</b><em id="ap-conexao" class="ap-conexao">telão: aguardando</em></div>
        <div><span class="ap-rot">Agora</span><b id="ap-hora">--:--</b><em id="ap-preto-st"></em></div>
      </header>
      <main class="ap-meio">
        <div class="ap-esq">
          <div><div class="ap-cab"><b id="ap-num"></b><span id="ap-titulo"></span></div><div class="ap-tela" id="ap-tela-atual"></div></div>
          <div><div class="ap-cab">Próximo clique · <span id="ap-prox-titulo"></span></div><div class="ap-tela prox" id="ap-tela-prox"></div></div>
          <div class="ap-nota" id="ap-nota"></div>
        </div>
        <section class="ap-fala" id="ap-fala-box"><div class="ap-fala-txt" id="ap-fala"></div></section>
      </main>
      <footer class="ap-pe">
        <button data-acao="voltar">◀ Voltar</button>
        <button data-acao="avancar" class="prim">Avançar ▶</button>
        <button data-acao="relogio">Iniciar ou pausar relógio (T)</button>
        <button data-acao="zerar">Zerar relógio</button>
        <button data-acao="contagem">Reiniciar cronômetro (R)</button>
        <button data-acao="preto" id="ap-btn-preto">Tela preta (B)</button>
        <button data-acao="lista" id="ap-btn-lista">Slides</button>
        <span class="ap-dica">Passador ou setas avançam · número + Enter pula de slide</span>
      </footer>
      <div class="ap-lista" id="ap-lista">${slides.map((s, i) => `<button data-ir="${i}"><b>${i + 1}</b><span>${s.dataset.titulo || ''}</span><em>${s.dataset.ini || ''}</em></button>`).join('')}</div>`;
    document.body.appendChild(el);
    el.querySelectorAll('[id]').forEach((x) => { ap[x.id] = x; });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; b.blur();
      if (b.dataset.ir != null) { ap['ap-lista'].classList.remove('on'); ir(+b.dataset.ir, 0); return; }
      const a = b.dataset.acao;
      if (a === 'lista') { ap['ap-lista'].classList.toggle('on'); const at = ap['ap-lista'].querySelector('.atual'); if (at) at.scrollIntoView({ block: 'center' }); }
      else if (a === 'voltar') voltar();
      else if (a === 'avancar') avancar();
      else if (a === 'relogio') alternarRelogio();
      else if (a === 'zerar') { if (confirm('Zerar o relógio da aula?')) zerarRelogio(); }
      else if (a === 'contagem') reiniciarContagem(true);
      else if (a === 'preto') alternarPreto();
    });
    addEventListener('resize', () => document.querySelectorAll('.ap-tela').forEach(escalarMini));
  }
  function escalarMini(cont) {
    const mp = cont.querySelector('.mini-palco');
    if (mp) mp.style.transform = `scale(${cont.clientWidth / 1920})`;
  }
  function miniatura(cont, i, n) {
    cont.innerHTML = '';
    if (i >= N) { cont.innerHTML = '<div class="ap-fim">Fim da apresentação</div>'; return; }
    const c = slides[i].cloneNode(true);
    c.removeAttribute('id'); c.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
    c.querySelectorAll('video, .fala, .nota').forEach((x) => x.remove());
    c.classList.add('ativo', 'estatico'); c.classList.remove('passado');
    aplicarPassos(c, n); completar(c, n);
    const mp = document.createElement('div'); mp.className = 'mini-palco'; mp.appendChild(c);
    cont.appendChild(mp); escalarMini(cont);
  }
  function atualizarAP() {
    if (!ap['ap-num']) return;
    const s = slides[atual];
    ap['ap-num'].textContent = (atual + 1) + '/' + N;
    ap['ap-titulo'].textContent = s.dataset.titulo || '';
    ap['ap-passo'].textContent = s._max ? `clique ${passo + 1} de ${s._max + 1}` : 'slide sem cliques';
    const fala = s.querySelector('.fala');
    ap['ap-fala'].innerHTML = (fala ? fala.innerHTML : '').replace(/\[([^\]]+)\]/g, '<span class="conf">[$1]</span>');
    let ant = -1;
    ap['ap-fala'].querySelectorAll('p').forEach((p) => {
      const k = p.dataset.p != null ? +p.dataset.p : Math.max(0, ant);
      if (ant >= 0 && k > ant) p.insertAdjacentHTML('afterbegin', '<span class="clique">clique</span>');
      ant = k;
      p.classList.toggle('agora', k === passo);
      p.classList.toggle('dito', k < passo);
    });
    const agora = ap['ap-fala'].querySelector('p.agora');
    if (agora) agora.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const nota = s.querySelector('.nota');
    ap['ap-nota'].innerHTML = nota ? nota.innerHTML.trim() : '';
    miniatura(ap['ap-tela-atual'], atual, passo);
    let pi = atual, pn = passo + 1;
    if (pn > s._max) { pi = atual + 1; pn = 0; }
    ap['ap-prox-titulo'].textContent = pi >= N ? 'fim' : (pi === atual ? 'mesmo slide' : (pi + 1) + '. ' + slides[pi].dataset.titulo);
    miniatura(ap['ap-tela-prox'], pi, pn);
    ap['ap-btn-preto'].classList.toggle('ligado', pretoOn);
    ap['ap-lista'].querySelectorAll('button').forEach((b) => b.classList.toggle('atual', +b.dataset.ir === atual));
    atualizarRelogioAP();
  }
  function atualizarRelogioAP() {
    if (!ap['ap-tempo']) return;
    const d = decorrido(), s = slides[atual];
    const fim = seg(s.dataset.fim), ini = seg(s.dataset.ini);
    const box = ap['ap-relbox'];
    box.classList.remove('ok', 'atencao', 'atrasado', 'parado');
    if (d == null) {
      ap['ap-tempo'].textContent = '0:00';
      ap['ap-status'].textContent = 'parado · começa sozinho no vídeo (ou T)';
      box.classList.add('parado');
    } else {
      ap['ap-tempo'].textContent = fmt(d) + (relogio.pausa != null ? ' ⏸' : '');
      let st = 'ok', txt = 'no tempo';
      if (fim != null) {
        const atraso = d - fim;
        if (atraso > 60) { st = 'atrasado'; txt = 'atrasado ' + fmt(atraso); }
        else if (atraso > 0) { st = 'atencao'; txt = 'passou ' + fmt(atraso) + ' do fim deste slide'; }
        else if (ini != null && d < ini - 30) txt = 'adiantado ' + fmt(ini - d);
      }
      box.classList.add(st); ap['ap-status'].textContent = txt;
    }
    ap['ap-janela'].textContent = ini != null ? fmt(ini) + ' – ' + fmt(fim) : 'antes do início';
    let atoNome = ATOS[s.dataset.ato] || '', atoFim = FIM_ATO[s.dataset.ato];
    if (atual === N - 1 && (passo >= 1 || (d != null && d >= FIM_ATO['5'] - 10))) { atoNome = 'Perguntas'; atoFim = 3600; }
    ap['ap-ato-nome'].textContent = atoNome;
    ap['ap-ato-fim'].textContent = atoFim ? 'termina ' + fmt(atoFim) : '—';
    ap['ap-ato-falta'].textContent = (d != null && atoFim) ? (atoFim - d >= 0 ? 'faltam ' + fmt(atoFim - d) : 'passou ' + fmt(d - atoFim)) : '';
    const c = s.querySelector('.contagem');
    ap['ap-contagem'].textContent = c && c._ini ? c.querySelector('.cont-num').textContent : '—';
    const h = new Date();
    ap['ap-hora'].textContent = String(h.getHours()).padStart(2, '0') + ':' + String(h.getMinutes()).padStart(2, '0');
    const conectado = Date.now() - ultimoPulso < 5000;
    ap['ap-conexao'].textContent = conectado ? 'telão conectado' : 'telão: sem conexão';
    ap['ap-conexao'].classList.toggle('ok', conectado);
    ap['ap-preto-st'].textContent = pretoOn ? 'TELA PRETA LIGADA' : '';
  }

  /* ---------- início ---------- */
  escalar(); addEventListener('resize', escalar);
  decorar(); preparar(); imagens();
  if (AP) montarAP(); else fundo();
  const salvo = ler('boss-copia-pos');
  const hash = /^#(\d+)$/.exec(location.hash);
  if (hash && +hash[1] >= 1 && +hash[1] <= N) {
    ir(+hash[1] - 1, 0, { remoto: true });
  } else if (salvo && salvo.i > 0 && salvo.i < N) {
    ir(salvo.i, salvo.n, { animar: false, remoto: true });
    aviso('Retomado no slide ' + (salvo.i + 1) + '. Home volta ao início.', true);
  } else ir(0, 0, { remoto: true });
  if (AP) { outra = window.opener || null; enviar({ tipo: 'ola' }); }
  addEventListener('hashchange', () => {
    const h = /^#(\d+)$/.exec(location.hash);
    if (h && +h[1] >= 1 && +h[1] <= N) ir(+h[1] - 1, 0);
  });
  setInterval(tick, 250);

  window.__aula = { ir, avancar, voltar, estado: () => ({ atual, passo, max: slides[atual]._max, N }) };
})();
