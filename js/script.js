(function () {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Theme ---------- */
  const root = document.documentElement;
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch (e) {}
  if (saved) root.setAttribute('data-theme', saved);
  $('#themeBtn').addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  /* ---------- Mobile menu ---------- */
  const menuBtn = $('#menuBtn'), links = $('#navLinks');
  menuBtn.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  $$('#navLinks a').forEach(a => a.addEventListener('click', () => {
    links.classList.remove('open'); menuBtn.setAttribute('aria-expanded', false);
  }));

  /* ---------- Scroll: navbar, progress, to-top, active link ---------- */
  const nav = $('#nav'), prog = $('#progress'), toTop = $('#toTop');
  function onScroll() {
    const y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
    nav.classList.toggle('scrolled', y > 20);
    prog.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    toTop.classList.toggle('show', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  const sections = $$('main section[id]');
  const linkMap = {};
  $$('#navLinks a').forEach(a => linkMap[a.getAttribute('href').slice(1)] = a);
  const spy = new IntersectionObserver(es => {
    es.forEach(e => {
      if (e.isIntersecting) {
        $$('#navLinks a').forEach(a => a.classList.remove('active'));
        if (linkMap[e.target.id]) linkMap[e.target.id].classList.add('active');
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => spy.observe(s));

  /* ---------- Typing effect ---------- */
  const words = ['backend systems with Java', 'REST APIs with Spring Boot', 'database-driven applications', 'clean, readable code'];
  const typed = $('#typed');
  if (reduce) { typed.textContent = words[0]; }
  else {
    let w = 0, c = 0, del = false;
    (function tick() {
      const word = words[w];
      typed.textContent = word.slice(0, c);
      if (!del && c === word.length) { del = true; return setTimeout(tick, 1600); }
      if (del && c === 0) { del = false; w = (w + 1) % words.length; }
      c += del ? -1 : 1;
      setTimeout(tick, del ? 35 : 75);
    })();
  }

  /* ---------- Counters ---------- */
  function count(el) {
    const target = parseFloat(el.dataset.count), dec = parseInt(el.dataset.dec || 0, 10);
    const fin = target.toFixed(dec) + (dec ? '' : '+');
    if (reduce) { el.textContent = fin; return; }
    const dur = 1400, t0 = performance.now();
    (function step(t) {
      const p = Math.min((t - t0) / dur, 1), eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(dec);
      if (p < 1) requestAnimationFrame(step); else el.textContent = fin;
    })(t0);
  }
  const counterObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { count(e.target); counterObs.unobserve(e.target); }
  }), { threshold: .6 });
  $$('[data-count]').forEach(el => counterObs.observe(el));

  /* ---------- Skill bars ---------- */
  const barObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { $('i', e.target).style.width = e.target.dataset.level + '%'; barObs.unobserve(e.target); }
  }), { threshold: .4 });
  $$('.bar').forEach(b => barObs.observe(b));

  /* ---------- Reveal on scroll ---------- */
  const revealTargets = $$('.sec-head, .box, .card, .timeline li, .bar');
  revealTargets.forEach(el => el.classList.add('reveal'));
  const revObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); revObs.unobserve(e.target); }
  }), { threshold: .12 });
  revealTargets.forEach(el => revObs.observe(el));

  /* ---------- Project filter ---------- */
  $('#filters').addEventListener('click', e => {
    const btn = e.target.closest('button'); if (!btn) return;
    $$('#filters button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    $$('#projGrid .card').forEach(c => c.classList.toggle('hide', btn.dataset.f !== 'all' && c.dataset.cat !== btn.dataset.f));
  });

  /* ---------- Contact form ---------- */
  const form = $('#contactForm'), note = $('#formNote');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = { n: $('#fName'), e: $('#fEmail'), s: $('#fSubject'), m: $('#fMsg') };
    let ok = true;
    Object.values(f).forEach(i => { const bad = !i.value.trim(); i.classList.toggle('err', bad); if (bad) ok = false; });
    if (ok && !/^\S+@\S+\.\S+$/.test(f.e.value)) { f.e.classList.add('err'); ok = false; }
    if (!ok) { note.className = 'form-note bad'; note.textContent = 'Please fill every field with a valid email address.'; return; }

    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = 'Sending...';
    note.className = 'form-note';
    note.textContent = '';

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form)
      });
      const result = await response.json();
      if (!response.ok || result.success !== 'true') throw new Error('Message delivery failed');

      note.className = 'form-note ok';
      note.textContent = 'Thanks! Your message has been sent.';
      form.reset();
    } catch (error) {
      note.className = 'form-note bad';
      note.textContent = 'Sorry, your message could not be sent. Please try again or email me directly.';
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = 'Send message';
    }
  });

  $('#year').textContent = new Date().getFullYear();
})();
