'use strict';

// ==================== MATRIX CODE RAIN ====================
class MatrixRain {
  constructor() {
    this.canvas = document.getElementById('matrix-canvas');
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    this.resize();
    this.chars = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789ABCDEF{}[]<>/\\;:=+-*&|^~`$#@!?ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'.split('');
    this.fontSize = 14;
    this.columns = Math.floor(this.canvas.width / this.fontSize);
    this.drops = Array(this.columns).fill(1);
    this.speeds = Array(this.columns).fill(0).map(() => Math.random() * 0.5 + 0.3);
    this.animate();
    window.addEventListener('resize', () => this.resize());
  }
  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.columns = Math.floor(this.canvas.width / 14);
    this.drops = Array(this.columns).fill(1);
  }
  animate() {
    this.ctx.fillStyle = 'rgba(5,5,16,0.05)';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    for (let i = 0; i < this.drops.length; i++) {
      const char = this.chars[Math.floor(Math.random() * this.chars.length)];
      const brightness = Math.random();
      if (brightness > 0.98) {
        this.ctx.fillStyle = '#ffffff';
      } else if (brightness > 0.9) {
        this.ctx.fillStyle = '#00f5d4';
      } else {
        this.ctx.fillStyle = `rgba(0,245,212,${0.1 + brightness * 0.3})`;
      }
      this.ctx.font = `${this.fontSize}px JetBrains Mono, monospace`;
      this.ctx.fillText(char, i * this.fontSize, this.drops[i] * this.fontSize);
      if (this.drops[i] * this.fontSize > this.canvas.height && Math.random() > 0.975) {
        this.drops[i] = 0;
      }
      this.drops[i] += this.speeds[i] || 0.5;
    }
    requestAnimationFrame(() => this.animate());
  }
}

// ==================== THREE.JS 3D BACKGROUND (CODE CUBES + CIRCUIT) ====================
class ThreeBackground {
  constructor() {
    this.canvas = document.getElementById('bg-canvas');
    if (!this.canvas || !window.THREE) return;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true });
    this.mouse = { x: 0, y: 0 };
    this.clock = new THREE.Clock();
    this.objects = [];
    this.init();
  }
  init() {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.camera.position.z = 8;
    this.createCodeParticles();
    this.createFloatingGeometry();
    this.createCircuitLines();
    this.bindEvents();
    this.animate();
  }
  createCodeParticles() {
    const count = 3000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color(0x00f5d4),
      new THREE.Color(0x7c5cfc),
      new THREE.Color(0xff6bcb),
      new THREE.Color(0x61dafb),
    ];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 30;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 15;
      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader: `
        attribute vec3 color; varying vec3 vColor; uniform float time;
        void main() {
          vColor = color;
          vec3 p = position;
          p.y += sin(time * 0.3 + position.x * 0.5) * 0.3;
          p.x += cos(time * 0.2 + position.z * 0.3) * 0.2;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = 2.5 * (100.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        void main() {
          float d = distance(gl_PointCoord, vec2(0.5));
          if (d > 0.5) discard;
          float a = 1.0 - smoothstep(0.2, 0.5, d);
          gl_FragColor = vec4(vColor, a * 0.7);
        }
      `,
      transparent: true, vertexColors: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.particles = new THREE.Points(geo, mat);
    this.particleMat = mat;
    this.scene.add(this.particles);
  }
  createFloatingGeometry() {
    const shapes = [
      { geo: new THREE.OctahedronGeometry(0.4, 0), color: 0x7c5cfc },
      { geo: new THREE.TetrahedronGeometry(0.35, 0), color: 0x00f5d4 },
      { geo: new THREE.IcosahedronGeometry(0.3, 0), color: 0xff6bcb },
      { geo: new THREE.OctahedronGeometry(0.25, 0), color: 0x61dafb },
      { geo: new THREE.TetrahedronGeometry(0.45, 0), color: 0xffd700 },
      { geo: new THREE.IcosahedronGeometry(0.35, 0), color: 0x7c5cfc },
    ];
    shapes.forEach((s, i) => {
      const mat = new THREE.MeshBasicMaterial({ color: s.color, wireframe: true, transparent: true, opacity: 0.5 });
      const mesh = new THREE.Mesh(s.geo, mat);
      mesh.position.set(
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 6
      );
      mesh.userData = { rx: (Math.random() - 0.5) * 0.015, ry: (Math.random() - 0.5) * 0.02, offset: i };
      this.objects.push(mesh);
      this.scene.add(mesh);
    });
  }
  createCircuitLines() {
    const mat = new THREE.LineBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.1 });
    for (let i = 0; i < 15; i++) {
      const pts = [];
      let x = (Math.random() - 0.5) * 20, y = (Math.random() - 0.5) * 12;
      pts.push(new THREE.Vector3(x, y, -5));
      for (let j = 0; j < 5; j++) {
        if (Math.random() > 0.5) x += (Math.random() - 0.5) * 4;
        else y += (Math.random() - 0.5) * 3;
        pts.push(new THREE.Vector3(x, y, -5));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      this.scene.add(new THREE.Line(geo, mat));
    }
  }
  bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
    window.addEventListener('mousemove', (e) => {
      this.mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      this.mouse.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    });
  }
  animate() {
    requestAnimationFrame(() => this.animate());
    const t = this.clock.getElapsedTime();
    if (this.particleMat) this.particleMat.uniforms.time.value = t;
    if (this.particles) { this.particles.rotation.y = t * 0.01; }
    this.camera.position.x += (this.mouse.x * 0.8 - this.camera.position.x) * 0.04;
    this.camera.position.y += (this.mouse.y * 0.5 - this.camera.position.y) * 0.04;
    this.camera.lookAt(this.scene.position);
    this.objects.forEach((obj, i) => {
      obj.rotation.x += obj.userData.rx;
      obj.rotation.y += obj.userData.ry;
      obj.position.y += Math.sin(t * 0.5 + obj.userData.offset) * 0.003;
    });
    this.renderer.render(this.scene, this.camera);
  }
}

// ==================== TERMINAL ANIMATION ====================
class TerminalAnimation {
  constructor() {
    this.el = document.getElementById('terminal-output');
    if (!this.el) return;
    this.lines = [
      { text: '$ whoami', delay: 0, color: '#00f5d4' },
      { text: 'md-abdullah-ali', delay: 600, color: '#e8e8ff' },
      { text: '$ cat skills.json', delay: 1200, color: '#00f5d4' },
      { text: '{ "languages": ["JS","Python","SQL","HTML","CSS"] }', delay: 1800, color: '#ffd700' },
      { text: '$ git log --oneline -3', delay: 2800, color: '#00f5d4' },
      { text: 'a3f91bc feat: Full Stack Portfolio v3.0', delay: 3400, color: '#a29bfe' },
      { text: '7d2e8fa fix: 3D animations optimized', delay: 3700, color: '#a29bfe' },
      { text: '1b9c4d2 init: Project scaffolding', delay: 4000, color: '#a29bfe' },
      { text: '$ npm run build', delay: 5000, color: '#00f5d4' },
      { text: '✓ Bundle compiled in 1.2s', delay: 5600, color: '#00ff88' },
      { text: '$ _', delay: 6200, color: '#00f5d4', blink: true },
    ];
    this.run();
  }
  run() {
    this.lines.forEach(line => {
      setTimeout(() => {
        const span = document.createElement('div');
        span.className = 'terminal-line' + (line.blink ? ' blink-line' : '');
        span.style.color = line.color;
        span.textContent = line.text;
        this.el.appendChild(span);
        this.el.scrollTop = this.el.scrollHeight;
      }, line.delay);
    });
  }
}

// ==================== CODE WINDOW TYPING ====================
class CodeWindowTyping {
  constructor() {
    this.el = document.getElementById('code-window-content');
    if (!this.el) return;
    this.code = [
      { text: 'class ', color: '#c792ea' },
      { text: 'Developer', color: '#82aaff' },
      { text: ' {\n', color: '#e8e8ff' },
      { text: '  name', color: '#f78c6c' },
      { text: ' = ', color: '#89ddff' },
      { text: '"Md. Abdullah Ali"', color: '#c3e88d' },
      { text: ';\n', color: '#e8e8ff' },
      { text: '  skills', color: '#f78c6c' },
      { text: ' = ', color: '#89ddff' },
      { text: '["React","Node","Python","SQL"]', color: '#c3e88d' },
      { text: ';\n\n', color: '#e8e8ff' },
      { text: '  buildProject', color: '#82aaff' },
      { text: '(idea) {\n', color: '#e8e8ff' },
      { text: '    return ', color: '#c792ea' },
      { text: 'this', color: '#f78c6c' },
      { text: '.skills\n', color: '#e8e8ff' },
      { text: '      .map', color: '#82aaff' },
      { text: '(s => s', color: '#e8e8ff' },
      { text: ' + ', color: '#89ddff' },
      { text: '" magic"', color: '#c3e88d' },
      { text: ');\n  }\n', color: '#e8e8ff' },
      { text: '}\n\n', color: '#e8e8ff' },
      { text: 'const ', color: '#c792ea' },
      { text: 'me ', color: '#f78c6c' },
      { text: '= ', color: '#89ddff' },
      { text: 'new ', color: '#c792ea' },
      { text: 'Developer();\n', color: '#82aaff' },
      { text: '// ✨ Result: Amazing portfolio!', color: '#546e7a' },
    ];
    this.idx = 0;
    this.charIdx = 0;
    this.type();
  }
  type() {
    if (this.idx >= this.code.length) {
      setTimeout(() => { this.el.innerHTML = ''; this.idx = 0; this.charIdx = 0; this.type(); }, 4000);
      return;
    }
    const token = this.code[this.idx];
    if (this.charIdx === 0) {
      const span = document.createElement('span');
      span.style.color = token.color;
      span.dataset.idx = this.idx;
      this.el.appendChild(span);
    }
    const span = this.el.querySelector(`[data-idx="${this.idx}"]`);
    if (span) span.textContent = token.text.substring(0, this.charIdx + 1).replace(/\n/g, '\n');
    if (span) span.innerHTML = token.text.substring(0, this.charIdx + 1).replace(/\n/g, '<br>');
    this.charIdx++;
    if (this.charIdx >= token.text.length) { this.idx++; this.charIdx = 0; }
    setTimeout(() => this.type(), token.text[this.charIdx - 1] === '\n' ? 60 : 28);
  }
}

// ==================== CURSOR GLOW ====================
class CursorGlow {
  constructor() {
    this.el = document.getElementById('cursorGlow');
    if (!this.el) return;
    this.x = 0; this.y = 0; this.cx = 0; this.cy = 0;
    window.addEventListener('mousemove', e => { this.x = e.clientX; this.y = e.clientY; });
    this.loop();
  }
  loop() {
    this.cx += (this.x - this.cx) * 0.08;
    this.cy += (this.y - this.cy) * 0.08;
    this.el.style.left = this.cx + 'px';
    this.el.style.top = this.cy + 'px';
    requestAnimationFrame(() => this.loop());
  }
}

// ==================== NAVBAR ====================
class Navbar {
  constructor() {
    this.nav = document.getElementById('navbar');
    this.toggle = document.getElementById('navToggle');
    this.menu = document.getElementById('navMenu');
    this.links = document.querySelectorAll('.nav-link');
    this.init();
  }
  init() {
    window.addEventListener('scroll', () => {
      this.nav.classList.toggle('scrolled', window.scrollY > 50);
      this.updateActive();
    });
    this.toggle?.addEventListener('click', () => {
      this.toggle.classList.toggle('active');
      this.menu.classList.toggle('open');
    });
    this.links.forEach(l => l.addEventListener('click', () => {
      this.toggle?.classList.remove('active');
      this.menu?.classList.remove('open');
    }));
  }
  updateActive() {
    let current = '';
    document.querySelectorAll('section[id]').forEach(s => {
      if (window.scrollY >= s.offsetTop - 200) current = s.id;
    });
    this.links.forEach(l => {
      l.classList.toggle('active', l.dataset.section === current);
    });
  }
}

// ==================== TYPING EFFECT ====================
class TypeWriter {
  constructor() {
    this.el = document.getElementById('heroRole');
    if (!this.el) return;
    this.texts = ['Full Stack Developer', 'Web Developer', 'Problem Solver', 'Open Source Dev', 'YouTuber & Mentor'];
    this.idx = 0; this.charIdx = 0; this.deleting = false;
    this.type();
  }
  type() {
    const cur = this.texts[this.idx];
    this.el.textContent = this.deleting ? cur.substring(0, this.charIdx--) : cur.substring(0, this.charIdx++);
    let delay = this.deleting ? 55 : 95;
    if (!this.deleting && this.charIdx === cur.length + 1) { delay = 2000; this.deleting = true; }
    else if (this.deleting && this.charIdx === 0) { this.deleting = false; this.idx = (this.idx + 1) % this.texts.length; delay = 400; }
    setTimeout(() => this.type(), delay);
  }
}

// ==================== SCROLL ANIMATIONS ====================
class ScrollAnimator {
  constructor() {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('animated'); obs.unobserve(e.target); } });
    }, { threshold: 0.1 });
    document.querySelectorAll('[data-animate]').forEach(el => obs.observe(el));
  }
}

// ==================== COUNTER ====================
class Counter {
  constructor() {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { this.animate(e.target); obs.unobserve(e.target); } });
    }, { threshold: 0.5 });
    document.querySelectorAll('.counter-number, .stat-number, .count-number').forEach(el => obs.observe(el));
  }
  animate(el) {
    const target = parseInt(el.dataset.target);
    const step = target / (2000 / 16);
    let current = 0;
    const timer = setInterval(() => {
      current = Math.min(current + step, target);
      el.textContent = Math.floor(current);
      if (current >= target) clearInterval(timer);
    }, 16);
  }
}

// ==================== SKILL BARS ====================
class SkillBars {
  constructor() {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.style.width = e.target.dataset.width + '%'; obs.unobserve(e.target); } });
    }, { threshold: 0.3 });
    document.querySelectorAll('.skill-progress').forEach(b => obs.observe(b));
  }
}

// ==================== 3D CARD TILT ====================
class CardTilt {
  constructor() {
    document.querySelectorAll('.project-card, .contact-card, .timeline-content, .counter-item, .tech-card').forEach(card => {
      card.addEventListener('mousemove', e => {
        const rect = card.getBoundingClientRect();
        const dx = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2);
        const dy = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2);
        card.style.transform = `perspective(800px) rotateX(${-dy * 10}deg) rotateY(${dx * 10}deg) translateZ(20px) scale(1.02)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
        card.style.transition = 'transform 0.6s cubic-bezier(0.34,1.56,0.64,1)';
      });
    });
  }
}

// ==================== ABOUT IMAGE 3D TILT ====================
class AboutTilt {
  constructor() {
    const card = document.querySelector('.about-image-card');
    if (!card) return;
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const dx = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2);
      const dy = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2);
      card.style.transform = `rotateY(${dx * 18}deg) rotateX(${-dy * 12}deg) translateZ(40px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
      card.style.transition = 'transform 0.7s cubic-bezier(0.34,1.56,0.64,1)';
    });
  }
}

// ==================== BACK TO TOP ====================
class BackToTop {
  constructor() {
    const btn = document.getElementById('backToTop');
    if (!btn) return;
    window.addEventListener('scroll', () => btn.classList.toggle('visible', window.scrollY > 400));
  }
}

// ==================== FLOATING CARDS PARALLAX ====================
class Parallax3D {
  constructor() {
    window.addEventListener('mousemove', e => {
      const mx = e.clientX / window.innerWidth - 0.5;
      const my = e.clientY / window.innerHeight - 0.5;
      document.querySelectorAll('.floating-card').forEach((c, i) => {
        const depth = (i + 1) * 10;
        c.style.transform = `translate(${mx * depth}px, ${my * depth}px) rotateX(${-my * 15}deg) rotateY(${mx * 15}deg)`;
      });
    });
  }
}

// ==================== GITHUB CONTRIBUTION GRAPH ====================
class GithubGraph {
  constructor() {
    const container = document.getElementById('github-graph');
    if (!container) return;
    const weeks = 26;
    const days = 7;
    for (let w = 0; w < weeks; w++) {
      const col = document.createElement('div');
      col.className = 'gh-col';
      for (let d = 0; d < days; d++) {
        const cell = document.createElement('div');
        cell.className = 'gh-cell';
        const rand = Math.random();
        let level = 0;
        if (rand > 0.6) level = 1;
        if (rand > 0.75) level = 2;
        if (rand > 0.87) level = 3;
        if (rand > 0.94) level = 4;
        cell.dataset.level = level;
        cell.title = `${level * Math.floor(Math.random() * 3 + 1)} contributions`;
        col.appendChild(cell);
      }
      container.appendChild(col);
    }
  }
}

// ==================== TECH STACK 3D ORBIT ====================
class TechOrbit {
  constructor() {
    const canvas = document.getElementById('orbit-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = 320; canvas.height = 320;
    const cx = 160, cy = 160;
    const techs = [
      { name: 'JS', color: '#f7df1e', r: 80, angle: 0, speed: 0.025 },
      { name: 'React', color: '#61dafb', r: 110, angle: 1.2, speed: 0.018 },
      { name: 'Python', color: '#ffd43b', r: 135, angle: 2.5, speed: 0.013 },
      { name: 'SQL', color: '#00f5d4', r: 100, angle: 3.8, speed: 0.021 },
      { name: 'Node', color: '#68a063', r: 70, angle: 0.5, speed: 0.03 },
      { name: 'Git', color: '#f05032', r: 120, angle: 4.5, speed: 0.016 },
    ];
    const draw = () => {
      ctx.clearRect(0, 0, 320, 320);
      // Draw orbit rings
      techs.forEach(t => {
        ctx.beginPath();
        ctx.arc(cx, cy, t.r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(124,92,252,0.12)';
        ctx.lineWidth = 1;
        ctx.stroke();
      });
      // Center sphere
      const grad = ctx.createRadialGradient(cx - 8, cy - 8, 2, cx, cy, 28);
      grad.addColorStop(0, '#a29bfe'); grad.addColorStop(1, '#7c5cfc');
      ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2);
      ctx.fillStyle = grad; ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 9px JetBrains Mono';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('< MA />', cx, cy);
      // Tech dots
      techs.forEach(t => {
        t.angle += t.speed;
        const x = cx + Math.cos(t.angle) * t.r;
        const y = cy + Math.sin(t.angle) * t.r;
        // Glow
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 18);
        glow.addColorStop(0, t.color + 'aa'); glow.addColorStop(1, t.color + '00');
        ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2);
        ctx.fillStyle = glow; ctx.fill();
        // Circle
        ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.fillStyle = t.color + '22'; ctx.fill();
        ctx.strokeStyle = t.color; ctx.lineWidth = 1.5; ctx.stroke();
        // Text
        ctx.fillStyle = t.color; ctx.font = 'bold 8px JetBrains Mono';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(t.name, x, y);
      });
      requestAnimationFrame(draw);
    };
    draw();
  }
}

// ==================== GLITCH EFFECT ====================
class GlitchEffect {
  constructor() {
    const name = document.querySelector('.hero-name');
    if (!name) return;
    setInterval(() => {
      name.style.filter = `drop-shadow(0 0 20px rgba(124,92,252,0.9)) drop-shadow(3px 0 rgba(255,107,203,0.7))`;
      setTimeout(() => { name.style.filter = 'drop-shadow(0 0 20px rgba(124,92,252,0.5))'; }, 120);
    }, 4000);
  }
}

// ==================== INIT ====================
document.addEventListener('DOMContentLoaded', () => {
  new MatrixRain();
  if (window.THREE) new ThreeBackground();
  new TerminalAnimation();
  new CodeWindowTyping();
  new CursorGlow();
  new Navbar();
  new TypeWriter();
  new ScrollAnimator();
  new Counter();
  new SkillBars();
  new CardTilt();
  new AboutTilt();
  new BackToTop();
  new Parallax3D();
  new GithubGraph();
  new TechOrbit();
  new GlitchEffect();

  console.log('%c⚡ Software Dev Portfolio — Md Abdullah Ali', 'color:#00f5d4;font-size:18px;font-weight:bold;background:#050510;padding:8px 16px;border-radius:6px;border-left:4px solid #7c5cfc;');
  console.log('%cBuilt with: Three.js | Matrix Rain | WebGL | CSS 3D', 'color:#7c5cfc;font-size:12px;');
});
