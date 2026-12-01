(() => {
  'use strict';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const preloader = document.getElementById('pre');
  const hidePreloader = () => preloader?.classList.add('done');
  window.addEventListener('load', () => setTimeout(hidePreloader, 400));
  setTimeout(hidePreloader, 1800);

  const nav = document.querySelector('nav.top');
  const progress = document.getElementById('prog');
  const glow = document.getElementById('glow');
  const updateScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    nav?.classList.toggle('stuck', window.scrollY > 30);
    if (progress) progress.style.width = `${max ? window.scrollY / max * 100 : 0}%`;
  };
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();
  const burger = nav?.querySelector('.burger');
  burger?.addEventListener('click', () => {
    burger.setAttribute('aria-expanded', String(nav.classList.toggle('open')));
  });
  document.addEventListener('mousemove', e => {
    if (glow) glow.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
  });
  document.querySelectorAll('.card').forEach(card => card.addEventListener('mousemove', e => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));

  // Keep internal page transitions smooth without interfering with external links or forms.
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href]');
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !link || link.target || link.hasAttribute('download')) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || /^(mailto:|https?:|tel:)/i.test(href)) return;
    e.preventDefault();
    document.body.classList.add('out');
    setTimeout(() => { window.location.href = href; }, 250);
  });
  window.addEventListener('pageshow', () => document.body.classList.remove('out'));

  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add('in', 'on-v');
      revealObserver.unobserve(el);
      el.querySelectorAll('[data-count]').forEach(counter => {
        const end = Number(counter.dataset.count), start = performance.now();
        const step = now => {
          const t = Math.min((now - start) / 1400, 1);
          counter.textContent = Math.round(end * (1 - (1 - t) ** 3));
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    });
  }, { threshold: .15 });
  document.querySelectorAll('[data-r], .bars').forEach((el, i) => {
    if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', `${i % 4 * .08}s`);
    revealObserver.observe(el);
  });

  const typed = document.getElementById('typed');
  if (typed) {
    const words = JSON.parse(typed.dataset.w);
    if (reducedMotion) typed.textContent = words[0];
    else {
      let wordIndex = 0, charIndex = 0, deleting = false;
      const tick = () => {
        const word = words[wordIndex];
        charIndex += deleting ? -1 : 1;
        typed.textContent = word.slice(0, charIndex);
        let delay = deleting ? 35 : 75;
        if (!deleting && charIndex === word.length) { deleting = true; delay = 1400; }
        else if (deleting && charIndex === 0) { deleting = false; wordIndex = (wordIndex + 1) % words.length; delay = 300; }
        setTimeout(tick, delay);
      };
      tick();
    }
  }

  // Carousel starts in the middle copy; after each full lap, jump invisibly to the equivalent copy.
  const carousel = document.querySelector('.carousel');
  if (carousel) {
    const windowEl = carousel.querySelector('.carousel-window');
    const track = carousel.querySelector('.carousel-track');
    const originals = [...track.children];
    const count = originals.length;
    originals.forEach(slide => {
      const clone = slide.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.querySelectorAll('[data-r]').forEach(el => { el.removeAttribute('data-r'); el.classList.add('in'); });
      clone.querySelectorAll('a,button,[tabindex]').forEach(el => el.setAttribute('tabindex', '-1'));
      track.append(clone);
    });
    originals.slice().reverse().forEach(slide => {
      const clone = slide.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.querySelectorAll('[data-r]').forEach(el => { el.removeAttribute('data-r'); el.classList.add('in'); });
      clone.querySelectorAll('a,button,[tabindex]').forEach(el => el.setAttribute('tabindex', '-1'));
      track.prepend(clone);
    });
    let index = count, visible = 3, stepWidth = 0, pointer = null, suppressClickUntil = 0;
    const measure = () => {
      visible = window.innerWidth <= 640 ? 1 : window.innerWidth <= 1000 ? 2 : 3;
      stepWidth = windowEl.clientWidth / visible;
      track.querySelectorAll('.slide').forEach(slide => { slide.style.flexBasis = `${100 / visible}%`; });
      track.classList.add('no-motion');
      track.style.transform = `translate3d(${-index * stepWidth}px,0,0)`;
      requestAnimationFrame(() => track.classList.remove('no-motion'));
    };
    const moveTo = (next, animate = true) => {
      if (next < 0 || next > count * 3 - visible || reducedMotion) {
        next = count + ((next % count) + count) % count;
        animate = false;
      }
      index = next;
      track.classList.toggle('no-motion', !animate);
      track.style.transform = `translate3d(${-index * stepWidth}px,0,0)`;
      if (!animate) requestAnimationFrame(() => track.classList.remove('no-motion'));
    };
    const wrap = () => {
      if (index >= count * 2) moveTo(index - count, false);
      else if (index < count) moveTo(index + count, false);
    };
    track.addEventListener('transitionend', e => { if (e.target === track) wrap(); });
    carousel.querySelector('.prev').addEventListener('click', () => moveTo(index - 1));
    carousel.querySelector('.next').addEventListener('click', () => moveTo(index + 1));
    windowEl.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointer = { id: e.pointerId, x: e.clientX, startX: e.clientX, offset: -index * stepWidth, moved: false };

    });
    windowEl.addEventListener('pointermove', e => {
      if (!pointer || e.pointerId !== pointer.id) return;
      const delta = e.clientX - pointer.x;
      if (!pointer.moved && Math.abs(e.clientX - pointer.startX) > 7) {
        pointer.moved = true;
        windowEl.setPointerCapture(e.pointerId);
      }
      if (pointer.moved) {
        track.classList.add('no-motion');
        track.style.transform = `translate3d(${pointer.offset + e.clientX - pointer.startX}px,0,0)`;
      }
    });
    const finishDrag = e => {
      if (!pointer || e.pointerId !== pointer.id) return;
      const dx = e.clientX - pointer.startX;
      if (pointer.moved) {
        suppressClickUntil = Date.now() + 350;
        moveTo(index + (Math.abs(dx) > stepWidth * .16 ? (dx < 0 ? 1 : -1) : 0));
      }
      pointer = null;
    };
    windowEl.addEventListener('pointerup', finishDrag);
    windowEl.addEventListener('pointercancel', finishDrag);
    windowEl.addEventListener('click', e => {
      if (Date.now() < suppressClickUntil) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    windowEl.addEventListener('dragstart', e => e.preventDefault());
    window.addEventListener('resize', measure);
    measure();
  }

  const packetTable = document.getElementById('pkt');
  if (packetTable) {
    const packets = [
      ['TCP','192.168.1.14','93.184.216.34','SYN seq=0 win=64240'], ['TCP','93.184.216.34','192.168.1.14','SYN, ACK'],
      ['TCP','192.168.1.14','93.184.216.34','ACK handshake done'], ['DNS','192.168.1.14','1.1.1.1','Query A taltech.ee'],
      ['DNS','1.1.1.1','192.168.1.14','Response 193.40.x.x'], ['TLS','192.168.1.14','193.40.x.x','Client Hello'],
      ['TLS','193.40.x.x','192.168.1.14','Server Hello, Cert'], ['ARP','192.168.1.1','broadcast','Who has 192.168.1.14?']
    ];
    let n = 0;
    const started = Date.now();
    const addPacket = () => {
      const p = packets[n++ % packets.length];
      const row = document.createElement('tr');
      [n, ((Date.now() - started) / 1000).toFixed(3), ...p].forEach((value, i) => {
        const cell = document.createElement('td');
        cell.textContent = value;
        if (i === 2) cell.className = `p-${String(value).toLowerCase()}`;
        row.append(cell);
      });
      packetTable.append(row);
      while (packetTable.children.length > 7) packetTable.firstElementChild.remove();
    };
    for (let i = 0; i < 6; i++) addPacket();
    if (!reducedMotion) setInterval(addPacket, 1100);
  }

  // Draw a still sphere on narrow screens and devices with a coarse primary pointer.
  const canvas = document.getElementById('net');
  if (!canvas) return;
  const still = window.matchMedia('(max-width: 767px), (pointer: coarse)');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let frame = 0;
  let width, height, mouseX = 0, mouseY = 0, autoAngle = 0, rotateX = 0, rotateY = 0, velocityX = 0, velocityY = 0, drag = null, lastFrame = 0;
  const nodes = [], edges = [], packets = [];
  const resizeCanvas = () => {
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth; height = canvas.clientHeight;
    canvas.width = width * scale; canvas.height = height * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  };

  for (let i = 0; i < 110; i++) {
    const u = Math.acos(1 - 2 * (i + .5) / 110), v = Math.PI * (1 + Math.sqrt(5)) * i;
    nodes.push([Math.sin(u) * Math.cos(v), Math.cos(u), Math.sin(u) * Math.sin(v)]);
  }
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const dx = nodes[i][0] - nodes[j][0], dy = nodes[i][1] - nodes[j][1], dz = nodes[i][2] - nodes[j][2];
    if (dx * dx + dy * dy + dz * dz < .22) edges.push([i, j]);
  }

  canvas.addEventListener('pointerdown', e => {
    if (still.matches || e.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    const radius = Math.min(rect.width, rect.height) * .43;
    const centerX = rect.width * .5;
    const centerY = rect.height * .5;
    const localX = e.clientX - rect.left, localY = e.clientY - rect.top;
    // The projected sphere can extend beyond its base radius; use that full visible area.
    if (Math.hypot(localX - centerX, localY - centerY) > radius * 1.65) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp };
    velocityX = 0; velocityY = 0;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', e => {
    if (still.matches) return;
    if (drag && drag.id === e.pointerId) {
      const dx = drag.x - e.clientX, dy = drag.y - e.clientY;
      const elapsed = Math.max(1, e.timeStamp - drag.time);
      rotateY += dx * .008;
      rotateX = Math.max(-1.3, Math.min(1.3, rotateX + dy * .008));
      velocityY = Math.max(-6, Math.min(6, dx / elapsed * 8));
      velocityX = Math.max(-6, Math.min(6, dy / elapsed * 8));
      drag.x = e.clientX; drag.y = e.clientY; drag.time = e.timeStamp;
    } else if (!drag) {
      mouseX = e.clientX / window.innerWidth - .5;
      mouseY = e.clientY / window.innerHeight - .5;
    }
  });
  const stopDrag = e => {
    if (drag && drag.id === e.pointerId) { drag = null; canvas.style.cursor = 'grab'; }
  };
  canvas.addEventListener('pointerup', stopDrag);
  canvas.addEventListener('pointercancel', stopDrag);
  canvas.addEventListener('lostpointercapture', () => { drag = null; canvas.style.cursor = 'grab'; });
  const project = (point, radius, cx, cy) => {
    const yaw = autoAngle + mouseX + rotateY, pitch = mouseY * .6 + rotateX;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const x = point[0] * cos - point[2] * sin, z = point[0] * sin + point[2] * cos;
    const y = point[1] * Math.cos(pitch) - z * Math.sin(pitch);
    const z2 = point[1] * Math.sin(pitch) + z * Math.cos(pitch), perspective = 2.6 / (2.6 + z2);
    return [cx + x * radius * perspective, cy + y * radius * perspective, z2];
  };
  const draw = now => {
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, .05) : 1 / 60;
    lastFrame = now;
    if (!still.matches && !drag) {
      if (!reducedMotion) autoAngle += .22 * dt;
      rotateY += velocityY * dt;
      rotateX = Math.max(-1.3, Math.min(1.3, rotateX + velocityX * dt));
      const friction = Math.exp(-2.1 * dt);
      velocityX *= friction; velocityY *= friction;
    }
    ctx.clearRect(0, 0, width, height);
    const radius = Math.min(width, height) * .43;
    const cx = width * .5, cy = height * .5;
    const projected = nodes.map(point => project(point, radius, cx, cy));
    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.2);
    gradient.addColorStop(0, 'rgba(228,8,127,.22)'); gradient.addColorStop(1, 'rgba(228,8,127,0)');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
    ctx.lineWidth = 1;
    edges.forEach(([a, b]) => {
      const A = projected[a], B = projected[b], alpha = .08 + .26 * ((A[2] + B[2]) / 2 + 1) / 2;
      ctx.strokeStyle = `rgba(255,120,190,${alpha})`; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
    });
    projected.forEach(point => {
      ctx.fillStyle = `rgba(255,255,255,${.35 + (point[2] + 1) * .3})`; ctx.beginPath();
      ctx.arc(point[0], point[1], 1.2 + (point[2] + 1) * 1.3, 0, Math.PI * 2); ctx.fill();
    });
    if (!still.matches && !reducedMotion && packets.length < 14 && Math.random() < .08) packets.push({ edge: edges[Math.random() * edges.length | 0], t: 0, speed: .01 + Math.random() * .02 });
    for (let i = packets.length - 1; i >= 0; i--) {
      const packet = packets[i]; packet.t += packet.speed;
      if (packet.t >= 1) { packets.splice(i, 1); continue; }
      const A = projected[packet.edge[0]], B = projected[packet.edge[1]];
      ctx.shadowColor = '#e4087f'; ctx.shadowBlur = 16; ctx.fillStyle = '#ff4fa8'; ctx.beginPath();
      ctx.arc(A[0] + (B[0] - A[0]) * packet.t, A[1] + (B[1] - A[1]) * packet.t, 3, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    }
    if (!still.matches) frame = requestAnimationFrame(draw);
  };
  const refresh = () => {
    cancelAnimationFrame(frame);
    resizeCanvas();
    lastFrame = 0;
    if (still.matches) {
      if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
      drag = null;
      mouseX = mouseY = autoAngle = rotateX = rotateY = velocityX = velocityY = 0;
      packets.length = 0;
    }
    canvas.style.removeProperty('cursor');
    canvas.setAttribute('aria-label', still.matches ? 'Network sphere' : 'Interactive network sphere');
    draw(performance.now());
  };
  window.addEventListener('resize', refresh);
  still.addEventListener('change', refresh);
  refresh();
})();
