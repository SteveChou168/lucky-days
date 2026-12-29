(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const D = JSON.parse($('#data').textContent), zh = D.lang.startsWith('zh'), ja = D.lang === 'ja';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const later = (ms, f) => setTimeout(f, calm.matches ? 0 : ms);

  // A wish in Chinese or Japanese may only break after a mark.
  const phrases = (s) => (zh || ja ? s.split(/(?<=[，、？。])(?![」』]|$)/).map((x) => '<span class="ph">' + x + '</span>').join('') : s);

  // ---- the sounds of the app, only ever after a press ----
  const mute = $('#sound'), sounds = {};
  let loud = true;
  try { loud = localStorage.getItem('sound') !== 'off'; } catch {}
  const play = (name) => {
    if (!loud) return;
    const s = (sounds[name] ||= new Audio(D.art + name + '.mp3'));
    s.volume = .7;
    s.currentTime = 0;
    s.play().catch(() => {});
  };
  mute.setAttribute('aria-pressed', String(loud));
  mute.addEventListener('click', () => {
    loud = !loud;
    mute.setAttribute('aria-pressed', String(loud));
    try { localStorage.setItem('sound', loud ? 'on' : 'off'); } catch {}
    if (loud) play('star'); else Object.values(sounds).forEach((s) => s.pause());
  });

  // ---- dates of 2027 ----
  const date = (day) => new Date('2027-' + day + 'T12:00:00');
  const text = (d, o) => new Intl.DateTimeFormat({ en: 'en-US', de: 'de-DE' }[D.lang] || D.lang, o).format(d);
  const month = (d) => (zh ? d.getMonth() + 1 + ' 月' : text(d, { month: 'short' }));
  const short = (d) => (zh ? month(d) + ' ' + d.getDate() + ' 日' : text(d, { month: 'short', day: 'numeric' }));
  const week = (d) => text(d, { weekday: 'long' });

  // ---- the gift box ----
  const gift = $('#gift'), button = $('#open'), cover = $('#cover'), opened = $('#opened'), N = D.boxes.length;
  let at = 0, count = 0, busy = false;
  const label = (t, icon) => { button.innerHTML = (icon ? D.icons.gift : '') + '<span></span>'; button.lastChild.textContent = t; };
  const src = (i, side) => D.art + D.boxes[i % N].id + '-' + side + '.webp';
  const close = () => {
    const b = D.boxes[at % N], d = date(b.day);
    gift.classList.remove('is-open');
    $('#say').hidden = true;
    cover.src = src(at, 'cover');
    cover.alt = b.name;
    opened.src = src(at, 'open');
    opened.alt = '';
    $('#day').innerHTML = '<b>' + b.day.slice(3) + '</b><span>' + month(d) + '<br>' + week(d) + '</span>';
    label(D.open, true);
  };
  const open = async () => {
    const b = D.boxes[at % N], d = date(b.day);
    busy = true;
    play('box');
    gift.classList.add('is-shaking');
    await Promise.all([opened.decode().catch(() => {}), new Promise((r) => later(400, r))]);
    gift.classList.remove('is-shaking');
    gift.classList.add('is-open');
    play('reveal');
    $('#theme').innerHTML = D.icons[D.THEME[b.t]] + D.themes[b.t];
    $('#line').innerHTML = phrases(b.w);
    $('#say').hidden = false;
    $('#day').textContent = short(d) + ' · ' + week(d);
    cover.alt = '';
    opened.alt = b.name;
    $('#count').textContent = ++count;
    $('#track').style.width = Math.max(2, count / 3.65) + '%';
    label(D.again);
    petals();
    // The next pair is ready before it is asked for.
    for (const side of ['cover', 'open']) new Image().src = src(at + 1, side);
    busy = false;
  };
  const press = () => {
    if (busy) return;
    if (gift.classList.contains('is-open')) { at++; close(); } else open();
  };
  button.addEventListener('click', press);
  $('#art').addEventListener('click', () => { if (!gift.classList.contains('is-open')) press(); });
  close();

  // ---- what floats out of the box: Petals.java of the app ----
  const sheet = $('#petals'), g = sheet.getContext('2d'), R = Math.random, mix = (a, b, f) => a + (b - a) * f;
  const smooth = (f) => { f = Math.max(0, Math.min(1, f)); return f * f * (3 - 2 * f); };
  const WASH = [['#fffaf0', '#fde6df', '#f4aaa2', '#e0a197'], ['#fffdf6', '#fff3dc', '#f8dcc0', '#dcb794'], ['#fdd3c4', '#f6a392', '#ec8173', '#fbd9cc']];
  const LEAF = [new Path2D('M-.16 1C-.6.52-.52-.4.2-1C.6-.42.46.48-.16 1Z'), new Path2D('M.05 1C-.52.7-.72-.18-.3-.78C-.16-.98.1-1.02.26-.84C.66-.34.56.58.05 1Z')];
  const VEIN = new Path2D('M-.1.84Q-.08 0 .12-.62'), LEFT = new Path2D('M0-1L-.56.06L0 1Z'), RIGHT = new Path2D('M0-1L.56-.06L0 1Z');
  const RAY = new Path2D('M0-1Q.1-.1 1 0Q.1.1 0 1Q-.1.1-1 0Q-.1-.1 0-1Z'), LENGTH = 3.4;
  let frame = 0;
  const petals = () => {
    cancelAnimationFrame(frame);
    if (calm.matches) return;
    const box = sheet.getBoundingClientRect(), art = $('#art').getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    sheet.width = box.width * dpr;
    sheet.height = box.height * dpr;
    // The page has more room than a phone, so the pieces fly farther here.
    const k = art.width / 324, x = art.left - box.left + art.width / 2, y = art.top - box.top + art.height * .45, far = innerWidth > 760 ? 1.7 : 1.1;
    const bits = [['petal', 22], ['gold', 16], ['star', 8]].flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => {
      const side = mix(-1, 1, (((i * 5) % n) + R()) / n), s = kind === 'petal', o = kind === 'gold';
      return { kind, i, wait: .25 * R(), x: side * 44 + mix(-10, 10, R()), y: mix(-10, 8, R()), turn: 6.283 * R(), tint: WASH[i % 3],
        size: s ? mix(12, 24, R()) : o ? mix(8, 15, R()) : mix(8, 16, R()),
        vx: side * far * (s ? mix(190, 300, R()) : o ? mix(210, 340, R()) : mix(150, 260, R())), vy: -far * .8 * (s ? mix(210, 400, R()) : o ? mix(270, 480, R()) : mix(120, 300, R())),
        drag: mix(2.2, 3, R()), fall: s ? mix(70, 118, R()) : o ? mix(88, 140, R()) : mix(4, 16, R()), sway: s ? mix(7, 17, R()) : 3, pace: s ? mix(2.3, 3.9, R()) : mix(6, 11, R()),
        angle: s ? 6.283 * R() : mix(-.6, .6, R()), spin: (s ? mix(.4, 1.4, R()) : mix(0, .45, R())) * (R() < .5 ? 1 : -1) };
    }));
    const start = performance.now();
    const draw = (now) => {
      const time = Math.max(0, (now - start) / 1000), end = smooth((LENGTH - time) / (LENGTH * .3));
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, box.width, box.height);
      if (time >= LENGTH) return;
      const halo = .5 * smooth(time / .12) * smooth((.6 - time) / .44);
      if (halo > 0) {
        const r = 324 * k * mix(.24, .42, Math.min(1, time / .5)), glow = g.createRadialGradient(x, y, 0, x, y, r);
        glow.addColorStop(0, '#fff3c4'); glow.addColorStop(.3, '#ffe49ad0'); glow.addColorStop(1, '#ffd88a00');
        g.globalAlpha = halo; g.fillStyle = glow; g.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
      for (const b of bits) {
        const t = time - b.wait;
        if (t <= 0) continue;
        // A piece slows down in the air until only its falling speed is left.
        const slow = (1 - Math.exp(-b.drag * t)) / b.drag, loose = 1 - Math.exp(-1.8 * t), swing = Math.sin(b.pace * t + b.turn);
        const seen = end * Math.min(1, t / .1), r = b.size * k / 2;
        g.save();
        g.translate(x + (b.x + b.vx * slow + b.sway * swing * loose) * k, y + (b.y + b.fall * t + (b.vy - b.fall) * slow) * k);
        g.rotate(b.angle + b.spin * t + (b.kind === 'petal' ? .45 * swing * loose : 0));
        if (b.kind === 'petal') {
          g.scale(r * (.96 + .3 * Math.sin(b.pace * .7 * t + b.turn)), r);
          const wash = g.createLinearGradient(-.2, 1, .2, -1);
          wash.addColorStop(0, b.tint[0]); wash.addColorStop(.58, b.tint[1]); wash.addColorStop(1, b.tint[2]);
          g.globalAlpha = .96 * seen; g.fillStyle = wash; g.fill(LEAF[b.i % 3 === 2 ? 1 : 0]);
          g.globalAlpha = .47 * seen; g.strokeStyle = b.tint[3]; g.lineWidth = .07; g.stroke(VEIN);
        } else if (b.kind === 'gold') {
          const face = Math.cos(b.pace * t + b.turn);
          g.scale(r * Math.max(.14, Math.abs(face)), r);
          g.globalAlpha = seen;
          g.fillStyle = face > 0 ? '#eab440' : '#c98d22'; g.fill(LEFT);
          g.fillStyle = face > 0 ? '#c98d22' : '#eab440'; g.fill(RIGHT);
          g.globalAlpha = .85 * seen * Math.max(0, Math.cos(b.pace * t + b.turn - .45)) ** 8; g.fillStyle = '#fff6cf'; g.fill(LEFT);
        } else {
          const w = (.5 + .5 * swing) ** 2, s = 2 * r * (.45 + .55 * w);
          g.scale(s, s);
          g.globalAlpha = seen * (.12 + .88 * w); g.fillStyle = '#fff0b8'; g.fill(RAY);
        }
        g.restore();
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
  };

  // One pressed button in a group.
  const choose = (group, name, then) => group.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    $$('button', group).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    then(+b.dataset[name]);
  });

  // ---- the films: nothing of them is loaded before somebody asks for one ----
  const cinema = $('#cinema'), video = $('video', cinema), fronts = $$('.films__row a');
  const show = (a) => {
    video.poster = $('img', a).src;
    video.src = a.href;
    video.setAttribute('aria-label', a.textContent);
    cinema.showModal();
    // A browser may want a press before there is sound. Then the controls are there.
    video.play().catch(() => {});
  };
  fronts.forEach((a) => a.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || !cinema.showModal) return;
    e.preventDefault();
    Object.values(sounds).forEach((s) => s.pause());
    history.replaceState(null, '', '#' + a.id);
    show(a);
  }));
  cinema.addEventListener('click', (e) => { if (e.target === cinema || e.target.closest('button')) cinema.close(); });
  cinema.addEventListener('close', () => {
    video.pause();
    video.removeAttribute('src');
    video.load();
    history.replaceState(null, '', location.pathname + location.search);
  });
  const asked = fronts.find((a) => '#' + a.id === location.hash);
  if (asked && cinema.showModal) show(asked);

  // ---- the seasons ----
  const TINT = ['#fdeee6', '#fde4e6', '#fbe6ee', '#e8f1dc', '#e6f2ea', '#dcefe6', '#dcf0f6', '#d8ebf5', '#f8eccb', '#fbe3cc', '#f6e2cf', '#e4e8f6'];
  const arts = $('#arts');
  choose($('.months'), 'm', (m) => {
    $('#year').style.setProperty('--season', TINT[m]);
    arts.innerHTML = D.months[m].map(([id]) => '<li><img src="' + D.art + id + '-s.webp" alt="" width="440" height="440"><p></p></li>').join('');
    $$('p', arts).forEach((p, i) => { p.textContent = D.months[m][i][1]; });
    play('flip');
  });

  // ---- the wishes ----
  const line = $('#wishline'), turn = [0, 0, 0, 0, 0];
  let theme = 4;
  const say = () => {
    const list = D.wishes[theme];
    line.innerHTML = '<span>' + phrases(list[turn[theme] % list.length]) + '</span>';
    line.classList.remove('new');
    void line.offsetWidth;
    line.classList.add('new');
  };
  choose($('.themes'), 't', (t) => { theme = t; say(); });
  $('#next').addEventListener('click', () => { turn[theme]++; say(); });

  // ---- the letter ----
  // It is a real one: the app reads the last line of the message (Letter.java). Nothing goes through a server.
  const post = $('#post'), day = $('#date'), words = $('#words'), form = $('#write'), to = $('#to'), from = $('#from');
  const send = $('#send'), sent = $('#sent'), whole = $('#whole'), M = D.mail;
  // Phones have a share menu with every chat app. On a computer the message is copied.
  const shares = !!navigator.share && matchMedia('(pointer: coarse)').matches;
  send.innerHTML = D.icons.mail + '<span></span>';
  send.lastChild.textContent = shares ? M.send : M.copy;
  const now = new Date(), today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  // Before and after the year the app is on its first and its last day, so a letter for that one can be opened at once.
  const reach = today < day.min ? day.min : today > day.max ? day.max : today;
  day.min = reach;
  if (day.value < reach) day.value = reach;
  let idea = 0;
  const code = () => {
    const d = chosen(), json = JSON.stringify({ d: Math.round((Date.UTC(2027, d.getMonth(), d.getDate()) - Date.UTC(2027, 0, 1)) / 864e5) + 1, i: M.art[form.card.value], t: to.value.trim(), f: from.value.trim(), w: words.value.trim() });
    return 'LD27.' + btoa(String.fromCharCode(...new TextEncoder().encode(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const message = () => [day.value > reach ? M.later.replace('%2$s', () => short(chosen())) : M.now, ...M.how, '', code()].join('\n');
  const copy = async (all) => {
    try { await navigator.clipboard.writeText(all); } catch {
      // Some browsers inside chat apps do not let a page copy: then the message is shown, ready to be copied by hand.
      whole.hidden = false;
      whole.value = all;
      whole.focus();
      whole.select();
      if (!document.execCommand('copy')) return;
    }
    sent.textContent = M.copied;
  };
  send.addEventListener('click', async () => {
    const all = message();
    if (!shares) return copy(all);
    try { await navigator.share({ text: all }); } catch (e) { if (e.name !== 'AbortError') await copy(all); }
  });
  const chosen = () => (/^2027-/.test(day.value) ? date(day.value.slice(5)) : date('06-12'));
  const fill = () => {
    const d = chosen();
    $('#noteday').textContent = zh ? '2027 年 ' + short(d) : text(d, { month: 'short', day: 'numeric', year: 'numeric' });
    $('#notewords').textContent = words.value.trim();
    $('#noteto').textContent = to.value.trim() && M.to.replace('%1$s', () => to.value.trim());
    $('#notefrom').textContent = from.value.trim() && M.from.replace('%1$s', () => from.value.trim());
    sent.textContent = '';
    whole.hidden = true;
    if (post.dataset.state !== 'write') post.dataset.state = 'write';
  };
  form.addEventListener('input', (e) => {
    if (e.target.name === 'card') $('#cardart').src = D.art + e.target.value + '-card.webp';
    // The app takes six lines.
    const lines = words.value.split('\n');
    if (lines.length > 6) words.value = [...lines.slice(0, 5), lines.slice(5).join(' ')].join('\n');
    fill();
  });
  $('#ideas').addEventListener('click', () => { idea = (idea + 1) % D.idea.length; words.value = D.idea[idea]; fill(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!words.value.trim()) { words.value = ''; form.reportValidity(); return; }
    fill();
    post.dataset.state = 'sealed';
    const s = document.createElement('span');
    s.textContent = D.wait.replace('{d}', short(chosen()));
    $('#seal').replaceChildren(s);
    play('box');
    if (post.getBoundingClientRect().bottom > innerHeight || post.getBoundingClientRect().top < 60) post.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
  });
  $('#peek').addEventListener('click', () => { post.dataset.state = 'open'; play('gift'); });
  $('#back').addEventListener('click', () => { post.dataset.state = 'write'; words.focus(); });
  fill();

  // ---- menu, and the download button of phones ----
  const menu = $('.menu');
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.open = false; });
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') menu.open = false; });
  const dock = $('.dock'), seen = new Set();
  if (dock) {
    const watch = new IntersectionObserver((list) => {
      list.forEach((x) => (x.isIntersecting ? seen.add(x.target) : seen.delete(x.target)));
      dock.classList.toggle('off', seen.size > 0);
    });
    $$('.hero__get, .post__do, #end, footer').forEach((x) => watch.observe(x));
  }
})();
