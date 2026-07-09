/* ═══════════════════════════════════════════════════════
   Ji Fuyao Personal Homepage — Interaction Layer v2
   粒子背景 · 打字机 · 数字计数 · 磁力按钮 · 扫光 · 逐字揭示
═══════════════════════════════════════════════════════ */

// ── 工具：减速首选项检测 ─────────────────────────────
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


// ═══════════════════════════════════════
// 1. CANVAS 星粒子背景 (Hero 区域)
// ═══════════════════════════════════════
(function initParticles() {
  const hero = document.querySelector('.hero');
  if (!hero || prefersReducedMotion) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'hero-particles';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = `
    position:absolute; inset:0; width:100%; height:100%;
    z-index:1; pointer-events:none;
  `;
  hero.insertBefore(canvas, hero.firstChild);

  const ctx = canvas.getContext('2d');
  let W, H, particles = [], mouse = { x: -9999, y: -9999 };

  const PARTICLE_COUNT = 90;
  const VIOLET = [175, 80, 255];
  const WHITE  = [247, 249, 250];

  function resize() {
    W = canvas.width  = hero.offsetWidth;
    H = canvas.height = hero.offsetHeight;
  }

  function rand(min, max) { return Math.random() * (max - min) + min; }

  function createParticle() {
    const isViolet = Math.random() < 0.2;
    const color = isViolet ? VIOLET : WHITE;
    return {
      x: rand(0, W),
      y: rand(0, H),
      r: rand(0.4, isViolet ? 2.2 : 1.4),
      vx: rand(-0.15, 0.15),
      vy: rand(-0.25, -0.05),
      alpha: rand(0.15, isViolet ? 0.7 : 0.5),
      color,
      twinkleSpeed: rand(0.005, 0.02),
      twinkleOffset: rand(0, Math.PI * 2),
      isViolet,
    };
  }

  function resetParticle(p) {
    p.x = rand(0, W);
    p.y = H + 10;
    p.vx = rand(-0.15, 0.15);
    p.vy = rand(-0.25, -0.05);
  }

  function init() {
    resize();
    particles = Array.from({ length: PARTICLE_COUNT }, createParticle);
  }

  function drawConnections() {
    const MAX_DIST = 100;
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < MAX_DIST) {
          const alpha = (1 - d / MAX_DIST) * 0.06;
          ctx.beginPath();
          ctx.strokeStyle = `rgba(247,249,250,${alpha})`;
          ctx.lineWidth = 0.5;
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
    }
  }

  let t = 0;
  function draw() {
    ctx.clearRect(0, 0, W, H);
    t += 0.016;

    drawConnections();

    particles.forEach(p => {
      // Mouse repulsion
      const mdx = p.x - mouse.x;
      const mdy = p.y - mouse.y;
      const md  = Math.sqrt(mdx * mdx + mdy * mdy);
      if (md < 120) {
        const force = (120 - md) / 120 * 0.4;
        p.vx += (mdx / md) * force;
        p.vy += (mdy / md) * force;
      }

      // Damping
      p.vx *= 0.98;
      p.vy *= 0.98;

      p.x += p.vx;
      p.y += p.vy;

      if (p.y < -10) resetParticle(p);
      if (p.x < -10) p.x = W + 10;
      if (p.x > W + 10) p.x = -10;

      const twinkle = Math.sin(t * (p.twinkleSpeed * 60) + p.twinkleOffset) * 0.5 + 0.5;
      const alpha   = p.alpha * (0.5 + twinkle * 0.5);

      // Violet glow
      if (p.isViolet) {
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 6);
        grad.addColorStop(0, `rgba(${p.color.join(',')},${alpha})`);
        grad.addColorStop(1, 'rgba(175,80,255,0)');
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 6, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.color.join(',')},${alpha})`;
      ctx.fill();
    });

    requestAnimationFrame(draw);
  }

  hero.addEventListener('mousemove', e => {
    const rect = hero.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  }, { passive: true });

  hero.addEventListener('mouseleave', () => {
    mouse.x = -9999;
    mouse.y = -9999;
  });

  window.addEventListener('resize', () => { resize(); }, { passive: true });

  init();
  draw();
})();


// ═══════════════════════════════════════
// 2. 打字机效果 —— Hero 副标题
// ═══════════════════════════════════════
(function initTypewriter() {
  const el = document.querySelector('.hero__sub');
  if (!el || prefersReducedMotion) return;

  const text = el.textContent.replace(/\s+/g, ' ').trim();
  el.textContent = '';
  el.style.opacity = '1';

  // Split into chars, preserve <br>
  const chars = text.split('');
  let i = 0;

  const cursor = document.createElement('span');
  cursor.className = 'typewriter-cursor';
  cursor.textContent = '|';
  el.appendChild(cursor);

  function typeNext() {
    if (i >= chars.length) {
      // Blink then remove cursor
      setTimeout(() => {
        cursor.style.animation = 'blink-cursor 1s step-end infinite';
        setTimeout(() => cursor.remove(), 4000);
      }, 400);
      return;
    }
    const span = document.createElement('span');
    span.textContent = chars[i];
    span.style.opacity = '0';
    span.style.transition = 'opacity 0.08s';
    el.insertBefore(span, cursor);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => { span.style.opacity = '1'; });
    });
    i++;
    const delay = chars[i - 1] === ',' || chars[i - 1] === '.' ? 200 : 28;
    setTimeout(typeNext, delay);
  }

  // Start after hero headline animates in
  setTimeout(typeNext, 1400);
})();


// ═══════════════════════════════════════
// 3. 数字滚动计数器 (stats)
// ═══════════════════════════════════════
function animateCounter(el, target, duration = 1200, prefix = '', suffix = '') {
  if (prefersReducedMotion) { el.textContent = prefix + target.toLocaleString() + suffix; return; }
  let start = null;
  const startVal = 0;
  function step(ts) {
    if (!start) start = ts;
    const prog = Math.min((ts - start) / duration, 1);
    // Ease-out cubic
    const eased = 1 - Math.pow(1 - prog, 3);
    const val = Math.round(startVal + (target - startVal) * eased);
    el.textContent = prefix + val.toLocaleString() + suffix;
    if (prog < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function initCounters() {
  const counters = [
    { id: null, selector: '.hero__stat:nth-child(1) .hero__stat-num', target: 1200, suffix: '+' },
    { id: null, selector: '.hero__stat:nth-child(3) .hero__stat-num', target: 58 },
    { id: null, selector: '.hero__stat:nth-child(5) .hero__stat-num', target: 87 },
    { selector: '.stat-panel-item:nth-child(1) .stat-panel-num', target: 1208 },
    { selector: '.stat-panel-item:nth-child(3) .stat-panel-num', target: 87 },
    { selector: '.stat-panel-item:nth-child(5) .stat-panel-num', target: 58 },
    { selector: '.stat-panel-item:nth-child(7) .stat-panel-num', target: 26 },
  ];

  counters.forEach(({ selector, target, prefix = '', suffix = '' }) => {
    const el = document.querySelector(selector);
    if (!el) return;
    const io = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        animateCounter(el, target, 1400, prefix, suffix);
        io.disconnect();
      }
    }, { threshold: 0.5 });
    io.observe(el);
  });
}
initCounters();


// ═══════════════════════════════════════
// 4. STAMP HEADING — 逐字母浮现
// ═══════════════════════════════════════
(function initStampReveal() {
  if (prefersReducedMotion) return;

  document.querySelectorAll('.stamp-heading').forEach(heading => {
    const text = heading.textContent;
    heading.textContent = '';
    heading.style.opacity = '1';

    const letters = text.split('').map(char => {
      const span = document.createElement('span');
      span.textContent = char;
      span.className = 'stamp-letter';
      heading.appendChild(span);
      return span;
    });

    const io = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      letters.forEach((span, i) => {
        setTimeout(() => {
          span.classList.add('stamp-letter--visible');
        }, i * 35);
      });
      io.disconnect();
    }, { threshold: 0.3 });

    io.observe(heading);
  });
})();


// ═══════════════════════════════════════
// 5. 磁力按钮效果
// ═══════════════════════════════════════
(function initMagneticButtons() {
  if (prefersReducedMotion) return;

  document.querySelectorAll('.btn-pill, .btn-filled, .btn-compact').forEach(btn => {
    let rafId = null;

    btn.addEventListener('mousemove', e => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        const rect = btn.getBoundingClientRect();
        const cx = rect.left + rect.width  / 2;
        const cy = rect.top  + rect.height / 2;
        const dx = (e.clientX - cx) / (rect.width  / 2);
        const dy = (e.clientY - cy) / (rect.height / 2);
        btn.style.transform = `translate(${dx * 5}px, ${dy * 4}px) scale(1.04)`;
        rafId = null;
      });
    });

    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
      btn.style.transition = 'transform 0.4s cubic-bezier(0.23,1,0.32,1)';
      setTimeout(() => { btn.style.transition = ''; }, 400);
    });
  });
})();


// ═══════════════════════════════════════
// 6. 项目行 — 光效扫描 hover
// ═══════════════════════════════════════
(function initProjectScan() {
  if (prefersReducedMotion) return;

  document.querySelectorAll('.project-row').forEach(row => {
    row.addEventListener('mouseenter', () => {
      const shine = document.createElement('div');
      shine.className = 'project-shine';
      row.appendChild(shine);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => { shine.classList.add('project-shine--run'); });
      });
      shine.addEventListener('animationend', () => shine.remove());
    });
  });
})();


// ═══════════════════════════════════════
// 7. Violet Bloom 卡片 — 径向光晕跟随鼠标
// ═══════════════════════════════════════
(function initVioletGlow() {
  if (prefersReducedMotion) return;

  document.querySelectorAll('.violet-bloom, .skill-card, .featured-aside, .boarding-pass, .about-stats-panel').forEach(card => {
    let rafId = null;

    card.addEventListener('mousemove', e => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width)  * 100;
        const y = ((e.clientY - rect.top)  / rect.height) * 100;
        card.style.setProperty('--glow-x', `${x}%`);
        card.style.setProperty('--glow-y', `${y}%`);
        card.classList.add('glow-active');
        rafId = null;
      });
    });

    card.addEventListener('mouseleave', () => {
      card.classList.remove('glow-active');
    });
  });
})();


// ═══════════════════════════════════════
// 8. Hero headline 字符动画入场
// ═══════════════════════════════════════
(function initHeroEntrance() {
  if (prefersReducedMotion) return;

  const lines = document.querySelectorAll('.hero__headline--serif, .hero__headline--sans');
  lines.forEach((line, i) => {
    line.style.opacity = '0';
    line.style.transform = 'translateY(32px)';
    line.style.transition = `opacity 0.8s cubic-bezier(0.22,1,0.36,1) ${0.2 + i * 0.18}s,
                              transform 0.8s cubic-bezier(0.22,1,0.36,1) ${0.2 + i * 0.18}s`;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        line.style.opacity = '1';
        line.style.transform = 'translateY(0)';
      });
    });
  });

  // Eyebrow fade
  const eyebrow = document.querySelector('.hero__eyebrow');
  if (eyebrow) {
    eyebrow.style.opacity = '0';
    eyebrow.style.transform = 'translateY(12px)';
    eyebrow.style.transition = 'opacity 0.6s ease 0.05s, transform 0.6s ease 0.05s';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        eyebrow.style.opacity = '1';
        eyebrow.style.transform = 'translateY(0)';
      });
    });
  }

  // CTAs pop in
  const ctas = document.querySelectorAll('.hero__ctas .btn-pill');
  ctas.forEach((btn, i) => {
    btn.style.opacity = '0';
    btn.style.transform = 'scale(0.9) translateY(8px)';
    btn.style.transition = `opacity 0.5s ease ${0.9 + i * 0.12}s, transform 0.5s cubic-bezier(0.34,1.56,0.64,1) ${0.9 + i * 0.12}s`;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        btn.style.opacity = '1';
        btn.style.transform = 'scale(1) translateY(0)';
      });
    });
  });
})();


// ═══════════════════════════════════════
// 9. Boarding Pass 3D tilt + float
// ═══════════════════════════════════════
(function initBoardingPassTilt() {
  const card = document.querySelector('.boarding-pass');
  if (!card || prefersReducedMotion) return;
  const hero = document.querySelector('.hero');
  if (!hero) return;

  let targetRX = 0, targetRY = 0, currentRX = 0, currentRY = 0;
  let mouseIn = false;
  let rafId;
  let floatT = 0;

  card.style.transformStyle = 'preserve-3d';
  card.style.willChange = 'transform';
  card.style.animation = 'none'; // disable CSS float, we handle it in JS

  function lerp(a, b, t) { return a + (b - a) * t; }

  function tick() {
    floatT += 0.012;
    const floatY = mouseIn ? 0 : Math.sin(floatT) * 8;

    currentRX = lerp(currentRX, mouseIn ? targetRX : 0, 0.07);
    currentRY = lerp(currentRY, mouseIn ? targetRY : 0, 0.07);

    card.style.transform = `
      translateY(${floatY}px)
      rotateX(${currentRX}deg)
      rotateY(${currentRY}deg)
    `;
    rafId = requestAnimationFrame(tick);
  }
  tick();

  hero.addEventListener('mousemove', e => {
    mouseIn = true;
    const rect = card.getBoundingClientRect();
    const cx = rect.left + rect.width  / 2;
    const cy = rect.top  + rect.height / 2;
    const dx = (e.clientX - cx) / (rect.width  / 2);
    const dy = (e.clientY - cy) / (rect.height / 2);
    targetRX = dy * -8;
    targetRY = dx *  8;
  }, { passive: true });

  hero.addEventListener('mouseleave', () => {
    mouseIn = false;
    targetRX = 0;
    targetRY = 0;
  });
})();


// ═══════════════════════════════════════
// 10. Skill cards — 交错滑入
// ═══════════════════════════════════════
(function initSkillStagger() {
  if (prefersReducedMotion) return;

  const grid = document.querySelector('.skills-grid');
  if (!grid) return;
  const cards = [...grid.querySelectorAll('.skill-card')];

  cards.forEach(c => {
    c.style.opacity = '0';
    c.style.transform = 'translateY(24px)';
    c.style.transition = 'none';
  });

  const io = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) return;
    cards.forEach((c, i) => {
      setTimeout(() => {
        c.style.transition = `opacity 0.55s ease, transform 0.55s cubic-bezier(0.22,1,0.36,1)`;
        c.style.opacity = '1';
        c.style.transform = 'translateY(0)';
      }, i * 80);
    });
    io.disconnect();
  }, { threshold: 0.15 });

  io.observe(grid);
})();


// ═══════════════════════════════════════
// 11. Barcode 扫描线动画
// ═══════════════════════════════════════
(function initBarcodeScan() {
  const barcode = document.querySelector('.boarding-pass__barcode');
  if (!barcode || prefersReducedMotion) return;

  const scanLine = document.createElement('div');
  scanLine.className = 'barcode-scan-line';
  barcode.style.position = 'relative';
  barcode.style.overflow = 'hidden';
  barcode.appendChild(scanLine);
})();


// ═══════════════════════════════════════
// 12. 实时时间
// ═══════════════════════════════════════
function updateFooterTime() {
  const el = document.getElementById('footer-time');
  if (!el) return;
  const now  = new Date();
  const opts = { timeZone: 'Asia/Shanghai', hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' };
  const time = new Intl.DateTimeFormat('en-GB', opts).format(now);
  el.textContent = `36.0671° N · 120.3826° E · ${time} CST`;
}
updateFooterTime();
setInterval(updateFooterTime, 1000);


// ═══════════════════════════════════════
// 13. Scroll reveal (general)
// ═══════════════════════════════════════
(function initReveal() {
  const targets = document.querySelectorAll(
    '.stamp-heading, .boarding-pass, .featured-layout, .project-row, .about-text, .about-stats-panel, .featured-aside, .hero__stats, .projects-footer, .hairline'
  );
  targets.forEach(el => { if (!el.classList.contains('reveal')) el.classList.add('reveal'); });

  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const siblings = [...entry.target.parentElement.children]
        .filter(c => c.classList.contains('reveal') && !c.classList.contains('visible'));
      const idx = siblings.indexOf(entry.target);
      setTimeout(() => entry.target.classList.add('visible'), idx * 70);
      io.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

  targets.forEach(el => io.observe(el));
})();


// ═══════════════════════════════════════
// 14. Nav scroll & active link
// ═══════════════════════════════════════
(function initNav() {
  const nav = document.getElementById('main-nav');
  if (!nav) return;

  window.addEventListener('scroll', () => {
    nav.style.background = window.scrollY > 60
      ? 'rgba(9,9,9,0.55)'
      : 'rgba(9,9,9,0.35)';
    nav.style.borderBottomColor = window.scrollY > 60
      ? 'rgba(247,249,250,0.18)'
      : 'rgba(247,249,250,0.10)';
  }, { passive: true });

  const links = {
    projects: document.getElementById('nav-projects'),
    skills:   document.getElementById('nav-skills'),
    about:    document.getElementById('nav-about'),
  };

  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const link = links[entry.target.id];
      if (!link) return;
      if (entry.isIntersecting) {
        Object.values(links).forEach(l => l && (l.style.color = '#475467'));
        link.style.color = 'rgba(247,249,250,0.85)';
      }
    });
  }, { threshold: 0.4 });

  ['projects', 'skills', 'about'].forEach(id => {
    const el = document.getElementById(id);
    if (el) io.observe(el);
  });
})();


// ═══════════════════════════════════════
// 15. 彩带粒子 — featured section 背景
// ═══════════════════════════════════════
(function initFeaturedAura() {
  if (prefersReducedMotion) return;
  const section = document.getElementById('featured');
  if (!section) return;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = `
    position:absolute; inset:0; width:100%; height:100%;
    z-index:0; pointer-events:none; opacity:0.35;
  `;
  section.style.position = 'relative';
  section.style.overflow = 'hidden';
  section.insertBefore(canvas, section.firstChild);

  // Ensure inner content sits above
  const inner = section.querySelector('.section__inner');
  if (inner) inner.style.position = 'relative';
  if (inner) inner.style.zIndex = '1';

  const ctx = canvas.getContext('2d');
  let W, H, t = 0;

  function resize() {
    W = canvas.width  = section.offsetWidth;
    H = canvas.height = section.offsetHeight;
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Animate slow drifting violet orbs
  const orbs = Array.from({ length: 4 }, (_, i) => ({
    x: W * (0.2 + i * 0.2),
    y: H * 0.5,
    r: 180 + i * 60,
    phase: i * Math.PI * 0.5,
    speed: 0.003 + i * 0.001,
  }));

  function draw() {
    ctx.clearRect(0, 0, W, H);
    t += 0.008;

    orbs.forEach(orb => {
      const x = orb.x + Math.sin(t * orb.speed * 60 + orb.phase) * 60;
      const y = orb.y + Math.cos(t * orb.speed * 40 + orb.phase) * 40;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, orb.r);
      grad.addColorStop(0, 'rgba(175,80,255,0.12)');
      grad.addColorStop(0.5, 'rgba(175,80,255,0.04)');
      grad.addColorStop(1, 'rgba(175,80,255,0)');
      ctx.beginPath();
      ctx.arc(x, y, orb.r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    });

    requestAnimationFrame(draw);
  }
  draw();
})();
