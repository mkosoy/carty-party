import { inventory } from './engine/collectibles.js';
// world map overlay — a painted winter map of the region, geographically
// accurate relative positions, pins jump into scenes, character picker.
  const TW = { '🚗': '1f697', '⚽': '26bd', '🎄': '1f384', '🪩': '1faa9', '🥂': '1f942', '⛳': '26f3', '🧥': '1f9e5', '🏠': '1f3e0', '🏡': '1f3e1', '🏃': '1f3c3', '✈️': '2708', '🛍️': '1f6cd', '⛸️': '26f8', '🎧': '1f3a7', '🍣': '1f363', '🦷': '1f9b7', '🧪': '1f9ea', '🚀': '1f680', '🌴': '1f334' };
  const twimg = (emoji, px) => `<img src="https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.0.3/assets/72x72/${TW[emoji] || '2753'}.png" style="width:${px}px;height:${px}px;vertical-align:middle" alt="">`;
const PLACES = [

  { id: 'drive', name: 'The Drive', lng: -77.32, lat: 38.97, emoji: '🚗', sub: 'Take the holiday wagon to Columbia' },
  { id: 'backyard', name: 'Santa Shootout', lng: -77.17, lat: 39.04, emoji: '⚽', sub: 'Beat Santa in goal' },
  { id: 'swap',     name: 'The Swap — Baltimore',        lng: -76.61, lat: 39.29, emoji: '🧥', sub: 'swap season, more taste less waste' },
  { id: 'house',    name: "Olivia's — Columbia",         lng: -76.86, lat: 39.20, emoji: '🏠', sub: 'two olivias. somehow.' },
  { id: 'runclub',  name: "Kylie's Run Club — Rockville",lng: -77.15, lat: 39.08, emoji: '🏃', sub: 'wootton track, marathon prep' },
  { id: 'airport',  name: 'Dulles Airport',              lng: -77.45, lat: 38.95, emoji: '✈️', sub: 'chapter 1 — where it all starts' },
  { id: 'shopping', name: 'Montgomery Mall — Bethesda',  lng: -77.10, lat: 38.98, emoji: '🛍️', sub: "kylie's last-minute run" },
  { id: 'dc',       name: 'National Mall — DC',          lng: -77.02, lat: 38.89, emoji: '⛸️', sub: 'the finale — tree, rink, monuments' },
  { id: 'echostage',name: 'Echostage — NE DC',           lng: -76.96, lat: 38.92, emoji: '🎧', sub: 'work a shift behind the stick' },
  { id: 'yogi',     name: 'Yo Yogi — Gaithersburg',      lng: -77.20, lat: 39.14, emoji: '🍣', sub: 'downtown crown — closes at 9. no exceptions.' },
  { id: 'dentist',  name: "Dr. Fritz's Office",          lng: -77.12, lat: 39.11, emoji: '🦷', sub: 'every tooth, sparkling' },
  { id: 'hopkins',  name: 'Johns Hopkins — Baltimore',   lng: -76.62, lat: 39.33, emoji: '🧪', sub: "stacy's environmental science lab" },
  { id: 'museum',   name: 'Air & Space — the Mall',      lng: -77.02, lat: 38.888, emoji: '🚀', sub: "mark's cathedral of flight" },
  { id: 'stacyhouse', name: "Stacy's House — Rockville", lng: -77.20, lat: 39.06, emoji: '🏡', sub: 'carmen + hector. the basement is where the fun is' },
  { id: 'bendavid', name: 'Bensimon Casa — Potomac', lng: -77.21, lat: 39.02, emoji: '🎄', sub: 'the annual christmas party' },
  { id: 'christianhouse', name: 'Christian’s Game', lng: -77.25, lat: 39.09, emoji: '🏡', sub: 'Meet Meg and Rico and bring the piano tune to the basement' },
  { id: 'kyliehouse', name: 'Christmas dinner at Kylie’s', lng: -77.18, lat: 39.10, emoji: '🏠', sub: 'Light the fire, help Susan cook and beat Gavin in the den' },
  { id: 'miami',    name: 'E11EVEN Miami',             lng: -76.55, lat: 38.86, emoji: '🌴', sub: 'the reward — very much not local' },
  { id: 'gig', name: 'Satin Rabbit Holiday Gig', lng: -77.08, lat: 39.12, emoji: '🎧', sub: 'Defend Kim Jong Un’s palace' },
  { id: 'reunion', name: 'Reunion', lng: -75.56, lat: 6.25, emoji: '🌴', sub: 'DJ with Christian or teach yoga as Stacy' },
];
const CAST = [
  { id: 'christian', name: 'Christian' },
  { id: 'olivia',    name: 'Olivia' },
  { id: 'stacy',     name: 'Stacy' },
  { id: 'kylie',     name: 'Kylie' },
  { id: 'mark',      name: 'Mark' },
];

const LNG0 = -77.52, LNG1 = -76.50, LAT0 = 38.84, LAT1 = 39.33;

export async function initMapScreen() {
  const el = document.createElement('div');
  el.id = 'map-overlay';
  el.setAttribute('role','dialog');
  el.setAttribute('aria-modal','true');
  el.setAttribute('aria-label','MoCo Holiday Map');
  el.style.cssText = 'position:fixed;inset:0;z-index:90;display:none;background:rgba(4,6,12,.92);backdrop-filter:blur(6px);font-family:DM Sans,Arial,sans-serif';
  el.innerHTML = `
    <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:2vh 3vw">
      <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:6px;flex-wrap:wrap;justify-content:center;max-width:92vw">
        <div style="color:#d4af69;font:bold clamp(11px,3.9vw,22px) Georgia;letter-spacing:1px;white-space:nowrap">MoCo Holiday Map</div>
        <button id="map-close">Close ×</button>
      </div>
      <div id="map-cast" style="display:flex;gap:8px;margin-bottom:8px;flex-wrap:wrap;justify-content:center"></div>
      <div style="position:relative;flex:1;width:100%;max-width:980px;min-height:0;overflow:auto">
        <canvas id="map-canvas" style="display:block;width:100%;height:100%;border-radius:14px;box-shadow:0 10px 60px rgba(0,0,0,.6)"></canvas>
        <div id="map-pins" style="position:absolute;inset:0"></div>
      </div>
      <div id="cp-map-collection" style="color:#e8b64c;font-size:13px;margin-top:6px"></div>
      <div style="color:#889;font-size:12px;margin-top:4px">Choose a character, then a destination</div>
    </div>`;
  document.body.appendChild(el);
  el.querySelector('#map-close').addEventListener('click', hide);

  // character picker
  const castRow = el.querySelector('#map-cast');
  let chosen = localStorage.getItem('cp-character') || 'christian';
  for (const c of CAST) {
    const chip = document.createElement('button');
    chip.style.cssText = 'cursor:pointer;padding:4px 10px;border-radius:20px;font-size:12px;color:#dde;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06)';
    chip.innerHTML = `<img src="assets/portraits/${c.id}.png" style="width:20px;height:20px;border-radius:50%;vertical-align:-5px;margin-right:5px" onerror="this.style.display='none'">${c.name}`;
    chip.addEventListener('click', () => {
      chosen = c.id;
      paintChips();
    });
    chip.dataset.cid = c.id;
    castRow.appendChild(chip);
  }
  function paintChips() {
    castRow.querySelectorAll('[data-cid]').forEach((ch) => {
      ch.setAttribute('aria-pressed', String(ch.dataset.cid === chosen));
      ch.style.background = ch.dataset.cid === chosen ? 'rgba(212,175,105,.35)' : 'rgba(255,255,255,.06)';
      ch.style.borderColor = ch.dataset.cid === chosen ? '#d4af69' : 'rgba(255,255,255,.2)';
    });
  }
  paintChips();

  const cv = el.querySelector('#map-canvas');
  const pinsEl = el.querySelector('#map-pins');
  function xy(lng, lat, w, h) {
    // inset projection: edge pins keep their labels onscreen (labels render above/centered on pins)
    let nx = 0.13 + ((lng - LNG0) / (LNG1 - LNG0)) * 0.74;
    let ny = 0.12 + ((LAT1 - lat) / (LAT1 - LAT0)) * 0.78;
    // clamp: extreme-geography pins (Miami) must stay fully tappable onscreen
    nx = Math.max(0.06, Math.min(0.88, nx));
    ny = Math.max(0.05, Math.min(0.95, ny));
    return [nx * w, ny * h];
  }
  function draw() {
    // Reserve disjoint tap areas even in landscape and when the cast wraps.
    // Small screens can scroll the map vertically instead of losing a venue.
    const width = pinsEl.parentElement.clientWidth;
    const columns = Math.max(2, Math.floor(width / 117));
    const minHeight = Math.ceil(PLACES.length / columns) * 62;
    cv.style.minHeight = pinsEl.style.minHeight = minHeight + 'px';
    const r = cv.getBoundingClientRect();
    cv.width = r.width * 2; cv.height = r.height * 2;
    const x = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    // winter night ground
    const grd = x.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#16203a');
    grd.addColorStop(0.55, '#101a2e');
    grd.addColorStop(1, '#0a1220');
    x.fillStyle = grd;
    x.fillRect(0, 0, W, H);
    // snow speckle
    x.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 500; i++) x.fillRect(Math.random() * W, Math.random() * H, 2, 2);
    // warm population-center glows — towns read as lived-in lights from above
    const towns = [
      [-77.20, 39.14, 0.045, 'gaithersburg'], [-77.15, 39.08, 0.05, 'rockville'],
      [-77.10, 38.98, 0.035, 'bethesda'], [-76.86, 39.20, 0.04, 'columbia'],
      [-76.61, 39.29, 0.065, 'baltimore'], [-77.02, 38.89, 0.06, 'dc'],
    ];
    for (const [tg, tt2, tr2] of towns) {
      const [tx2, ty2] = xy(tg, tt2, W, H);
      const glow = x.createRadialGradient(tx2, ty2, 0, tx2, ty2, W * tr2);
      glow.addColorStop(0, 'rgba(255,190,110,0.28)');
      glow.addColorStop(0.6, 'rgba(255,170,90,0.10)');
      glow.addColorStop(1, 'rgba(255,170,90,0)');
      x.fillStyle = glow;
      x.beginPath(); x.arc(tx2, ty2, W * tr2, 0, 6.29); x.fill();
      // scattered house-light specks inside the glow
      x.fillStyle = 'rgba(255,210,140,0.5)';
      for (let li2 = 0; li2 < 26; li2++) {
        const la = Math.random() * 6.28, lr = Math.random() * W * tr2 * 0.7;
        x.fillRect(tx2 + Math.cos(la) * lr, ty2 + Math.sin(la) * lr * 0.8, 2.2, 2.2);
      }
    }
    // christmas-light sparkle along the highways — red/green/gold dots
    const sparklePts = [[-77.13, 39.03], [-77.16, 39.10], [-76.90, 39.05], [-76.72, 39.25], [-77.04, 38.92]];
    for (const [sp2, st2] of sparklePts) {
      const [sx3, sy3] = xy(sp2, st2, W, H);
      for (const [off, col] of [[0, '#ff4040'], [6, '#40ff60'], [12, '#ffd040']]) {
        x.fillStyle = col;
        x.beginPath(); x.arc(sx3 + off, sy3 + (off % 4), 2.6, 0, 6.29); x.fill();
      }
    }
    // stars overhead — winter clear night
    x.fillStyle = 'rgba(255,255,255,0.5)';
    for (let st3 = 0; st3 < 90; st3++) {
      const sxx = Math.random() * W, syy = Math.random() * H * 0.5;
      x.fillRect(sxx, syy, 1.4, 1.4);
    }
    // forest-dark clusters in the rural west — the ag reserve
    x.fillStyle = 'rgba(20,40,28,0.5)';
    for (let fc = 0; fc < 30; fc++) {
      const fx3 = W * (0.02 + Math.random() * 0.25), fy3 = H * (0.05 + Math.random() * 0.5);
      x.beginPath(); x.arc(fx3, fy3, 8 + Math.random() * 14, 0, 6.29); x.fill();
    }

    // potomac river — the western/southern border curve
    x.strokeStyle = 'rgba(90,140,200,0.55)';
    x.lineWidth = W * 0.012;
    x.lineCap = 'round';
    x.beginPath();
    let [px, py] = xy(-77.52, 39.18, W, H);
    x.moveTo(px, py);
    const riverPts = [[-77.45, 39.10], [-77.35, 39.02], [-77.30, 38.95], [-77.20, 38.90], [-77.10, 38.87], [-77.02, 38.855], [-76.95, 38.84]];
    for (const [lg, lt] of riverPts) { const [qx, qy] = xy(lg, lt, W, H); x.lineTo(qx, qy); }
    x.stroke();
    // chesapeake bay — the big water east of baltimore, essential maryland geography
    x.fillStyle = 'rgba(60,110,170,0.5)';
    x.beginPath();
    const [bx1, by1] = xy(-76.55, 39.35, W, H);
    x.ellipse(bx1 + W * 0.06, by1 - H * 0.02, W * 0.055, H * 0.34, 0.1, 0, 6.29);
    x.fill();
    x.fillStyle = 'rgba(255,255,255,0.16)';
    x.font = `italic ${Math.round(W * 0.017)}px Georgia`;
    const [blx, bly] = xy(-76.48, 39.15, W, H);
    x.fillText('chesapeake bay', blx, bly);

    // highways as glowing ribbons
    function road(pts, color, width) {
      x.strokeStyle = color;
      x.lineWidth = width;
      x.lineCap = 'round'; x.lineJoin = 'round';
      x.beginPath();
      const [sx, sy] = xy(pts[0][0], pts[0][1], W, H);
      x.moveTo(sx, sy);
      for (let i = 1; i < pts.length; i++) { const [qx, qy] = xy(pts[i][0], pts[i][1], W, H); x.lineTo(qx, qy); }
      x.stroke();
    }
    // I-270: bethesda → rockville → gaithersburg NW
    road([[-77.10, 38.98], [-77.13, 39.03], [-77.15, 39.08], [-77.18, 39.12], [-77.20, 39.14]], 'rgba(255,180,80,0.65)', W * 0.007);
    // I-95: dc → columbia → baltimore NE
    road([[-77.00, 38.90], [-76.90, 39.05], [-76.86, 39.20], [-76.72, 39.25], [-76.61, 39.29]], 'rgba(255,180,80,0.65)', W * 0.007);
    // I-495 beltway arc around dc
    road([[-77.20, 38.90], [-77.10, 38.98], [-76.98, 38.99], [-76.90, 38.94], [-76.89, 38.87]], 'rgba(255,140,60,0.45)', W * 0.005);
    // dulles access road east
    road([[-77.45, 38.95], [-77.30, 38.95], [-77.20, 38.97]], 'rgba(255,180,80,0.4)', W * 0.004);
    // county label
    x.fillStyle = 'rgba(255,255,255,0.28)';
    x.font = `italic ${Math.round(W * 0.022)}px Georgia`;
    x.textAlign = 'center';
    x.fillText('M O N T G O M E R Y   C O U N T Y', W * 0.5, H * 0.30);
    x.fillStyle = 'rgba(255,255,255,0.2)';
    x.fillText('baltimore ↗', W * 0.82, H * 0.06);
    x.fillText('washington dc ↘', W * 0.72, H * 0.96);
    // place dots under pins
    for (const p of PLACES) {
      const [dx, dy] = xy(p.lng, p.lat, W, H);
      x.fillStyle = 'rgba(212,175,105,0.9)';
      x.beginPath(); x.arc(dx, dy, W * 0.006, 0, 6.29); x.fill();
    }
    // Give each destination the nearest free slot to its map coordinates.
    const rows = Math.max(Math.ceil(PLACES.length / columns), Math.floor(r.height / 62));
    const slots = Array.from({ length: rows * columns }, (_, index) => ({
      x: (index % columns + .5) * r.width / columns,
      y: (Math.floor(index / columns) + .5) * r.height / rows,
    }));
    pinsEl.replaceChildren();
    for (const p of PLACES) {
      const [dx, dy] = xy(p.lng, p.lat, r.width, r.height);
      const distance = slot => Math.hypot(slot.x - dx, slot.y - dy);
      slots.sort((a, b) => distance(a) - distance(b));
      const slot = slots.shift();
      x.strokeStyle = 'rgba(255,225,156,.45)';
      x.lineWidth = 2;
      x.beginPath();
      x.moveTo(dx * 2, dy * 2);
      x.lineTo(slot.x * 2, slot.y * 2);
      x.stroke();
      const pin = document.createElement('button');
      pin.dataset.scene = p.id;
      pin.style.left = slot.x + 'px';
      pin.style.top = slot.y + 'px';
      pin.style.width = (r.width / columns - 6) + 'px';
      const done = localStorage.getItem('cp-done-' + p.id);
      pin.innerHTML = twimg(p.emoji, 23) + '<span>' + p.name.split('—')[0] + (done ? ' ✓' : '') + '</span>';
      if (window.__currentScene === p.id) pin.setAttribute('aria-current','location');
      pin.setAttribute('aria-label', p.name);
      pin.title = p.sub;
      pin.addEventListener('click', () => {
        localStorage.setItem('cp-character', chosen);
        hide();
        if (window.__currentScene === p.id && chosen === characterAtOpen) return;
        // A new document retires pending conversations and scene-specific
        // timers when fast-travelling during a quest or a minigame.
        if (window.__game) {
          const status = document.getElementById('travel');
          status.hidden = false;
          status.textContent = 'Travelling to ' + p.name + '…';
          location.replace('?scene=' + p.id);
        } else {
          window.__startGame(p.id);
        }
      });
      pinsEl.appendChild(pin);
    }
  }
  let characterAtOpen;
  let previousFocus;
  function show() {
    window.__gameInput.reset();
    document.body.classList.add('map-open');
    previousFocus = document.activeElement;
    characterAtOpen = chosen = localStorage.getItem('cp-character') || 'christian';
    paintChips();
    const {cameras, records} = inventory();
    el.querySelector('#cp-map-collection').textContent =
      `${cameras} vintage camera${cameras === 1 ? '' : 's'}  ·  ${records} record${records === 1 ? '' : 's'}`;
    // hector is a session unlock — earn the mustache at stacy's house. checked
    // live on every open since the unlock happens long after boot.
    try {
      const unlocked = sessionStorage.getItem('cp-hector-unlocked');
      const hasChip = !!castRow.querySelector('[data-cid="hector"]');
      if (unlocked && !hasChip) {
        const chip = document.createElement('button');
        chip.style.cssText = 'cursor:pointer;padding:4px 10px;border-radius:20px;font-size:12px;color:#dde;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06)';
        chip.innerHTML = `<img src="assets/portraits/hector.png" style="width:20px;height:20px;border-radius:50%;vertical-align:-5px;margin-right:5px" onerror="this.style.display='none'">Hector`;
        chip.dataset.cid = 'hector';
        chip.addEventListener('click', () => {
          chosen = 'hector';
          paintChips();
        });
        castRow.appendChild(chip);
        paintChips();
      }
    } catch {}
    el.style.display = 'block';
    const mb = document.getElementById('menu-button'); if (mb) mb.style.visibility = 'hidden';
    draw();
    el.querySelector('#map-close').focus();
  }
  function hide() {
    el.style.display = 'none';
    document.body.classList.remove('map-open');
    document.getElementById('menu-button').style.visibility = '';
    window.__gameInput.reset();
    previousFocus?.focus();
  }
  window.addEventListener('keydown', event => {
    if (el.style.display === 'none') return;
    if (event.key === 'Escape') hide();
    if (event.key === 'Tab') {
      const buttons = el.querySelectorAll('button');
      const first = buttons[0], last = buttons[buttons.length-1];
      if (document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
    event.stopImmediatePropagation();
  }, true);
  window.addEventListener('resize', () => {
    if (el.style.display !== 'none') draw();
  });
  // floating map button — always available
  const btn = document.createElement('button');
  btn.id = 'world-map';
  btn.textContent = 'Map';
  btn.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:80;background:rgba(10,12,24,.8);color:#ffd;border:1px solid rgba(212,175,105,.5);border-radius:10px;padding:9px 14px;font:bold 14px Arial;cursor:pointer;backdrop-filter:blur(4px)';
  btn.addEventListener('click', show);
  document.body.appendChild(btn);
  window.__showMap = show;
  return { show, hide };
}
