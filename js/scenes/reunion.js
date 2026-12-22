import { reunionStage } from './reunionStage.js';

const pads = ['Kick', 'Chime', 'Bass'];
const mix = [0,1,2,1, 0,2,0,1, 2,1,0,2];
const poses = ['Tree', 'Side bend', 'Chair'];
const flow = [0,1,2,1,0,2];
const intro = {
  dj: 'Ginny hands Christian the decks. “The yoga mic’s still live. When Stacy says ‘inhale’, drop the bass.”',
  yoga: 'Ginny passes Stacy the mic. “You’re on the DJ speakers. See if you can get the dance floor on one leg.”',
};

export function reunionScene(game) {
  const stage = reunionStage(game);
  const music = window.__music;
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const root = document.createElement('div');
  root.className = 'scene-dom-extra reunion';
  document.body.classList.add('playing-reunion');
  root.innerHTML = `
    <section class="retreat">
      <div aria-live="polite">
        <h2>Reunion</h2>
        <p>Ginny · Founder</p>
      </div>
      <div class="retreat-track" hidden><i></i><b></b></div>
      <div class="retreat-actions"></div>
    </section>`;
  document.body.appendChild(root);
  const title = root.querySelector('h2');
  const message = root.querySelector('p');
  const track = root.querySelector('.retreat-track');
  const cursor = track.querySelector('b');
  const actions = root.querySelector('.retreat-actions');
  let mode, playing, count, perfect, held, progress, pulse, pad;
  let feedbackUntil = 0;

  function button(label, click) {
    const el = document.createElement('button');
    el.textContent = label;
    // A touch can finish a round and send its synthetic click to the new
    // button under the finger. Only accept presses begun on this button.
    let pressed = false;
    el.onpointerdown = () => { pressed = true; };
    el.onpointercancel = () => { pressed = false; };
    el.onclick = event => {
      if (!event.detail || pressed) click?.(event);
      pressed = false;
    };
    actions.appendChild(el);
    return el;
  }

  function card(heading, line) {
    title.textContent = heading;
    message.textContent = line;
    actions.replaceChildren();
    track.hidden = true;
    playing = false;
    held = null;
    progress = pulse = 0;
    pad = 0;
    game.input.reset();
  }

  function choose() {
    mode = '';
    card('Reunion · Medellín, Colombia', 'Ginny, your host, lifts her water bottle. “We hydrate…” The entire mountain answers, “Together.”');
    button('Christian · DJ', () => start('dj'));
    button('Stacy · Yoga', () => start('yoga'));
  }

  function start(role) {
    mode = role;
    const dj = mode === 'dj';
    root.dataset.mode = mode;
    count = perfect = 0;
    music.play(dj ? 'sunset' : 'reunion');
    card(dj ? 'Christian · Sunset set' : 'Stacy · Sunrise yoga', intro[mode]);
    button(dj ? 'Mix the set' : 'Teach the class', play);
    button('Switch roles', () => start(dj ? 'yoga' : 'dj'));
  }

  function hint(text, seconds = 1.1) {
    message.textContent = text;
    feedbackUntil = performance.now() + seconds*1000;
  }

  function prompt() {
    if (mode === 'dj') {
      title.textContent = 'Tap ' + pads[mix[count]] + ' · ' + (count+1) + ' / ' + mix.length;
      Array.from(actions.children).forEach((el,i) => el.classList.toggle('cue',i === mix[count]));
      hint('Hit the lit pad as the marker crosses green.',0);
    } else {
      title.textContent = poses[flow[count]] + ' · ' + (count+1) + ' / ' + flow.length;
      hint('Hold to inhale. Release in green to exhale.',0);
    }
  }

  function play() {
    card('','');
    music.ensure();
    playing = true;
    track.hidden = false;
    if (mode === 'dj') {
      pads.forEach((label,i) => {
        const el = button((i+1) + ' · ' + label, event => {
          if (!event.detail) tap(i);
        });
        el.onpointerdown = event => {
          if (event.button === 0) tap(i);
        };
      });
    } else {
      const el = button('Hold pose · Space');
      el.className = 'cue';
      el.onpointerdown = event => {
        if (event.button || held !== null) return;
        el.setPointerCapture(event.pointerId);
        hold(event.pointerId);
      };
      el.onpointerup = event => release(event.pointerId);
      el.onlostpointercapture = event => cancel(event.pointerId);
      el.onpointercancel = event => cancel(event.pointerId);
    }
    prompt();
  }

  function advance(precise) {
    if (precise) perfect++;
    count++;
    const dj = mode === 'dj';
    const total = dj ? mix.length : flow.length;
    if (count === total) {
      localStorage.setItem('cp-done-reunion','1');
      const punchline = dj ? 'Ginny lifts her bottle. Christian leans into the mic. “TOGETHER!” He takes off his headphones. “Wait. When did I learn that?”'
        : 'Stacy reaches for her water. The entire dance floor raises a bottle in perfect sync. “Okay. That one I didn’t teach.”';
      card((dj ? 'Set complete' : 'Class complete') + ' · ' + perfect + '/' + total + ' perfect', punchline);
      button('Replay', () => start(mode));
      button(dj ? 'Play as Stacy' : 'Play as Christian', () => start(dj ? 'yoga' : 'dj'));
      return;
    }
    prompt();
    if (dj && count === 4) hint('Stacy’s voice fills the valley. “Inhale…”',1.8);
    else if (!dj && count === 3) hint('Christian cuts the bass. “How long do we hold this?”',1.8);
    else hint(precise ? 'Perfect!' : dj ? 'In the groove!' : 'And breathe out…',.62);
  }

  // The beat is scheduled by Web Audio. Either side of the center counts,
  // and the same cue repeats until the player lands it.
  function marker() {
    return (music.ctx.currentTime - music.beatTime + .5) % 1;
  }

  function tap(i) {
    if (!playing || mode !== 'dj') return;
    const now = music.ctx.currentTime;
    if (i === 0) music.kick(now,1.5);
    if (i === 1) music.bell(880,now,.95,.45);
    if (i === 2) music.bass(73.42,now,.38,.85);
    pad = i-1;
    pulse = 1;
    if (i !== mix[count]) return hint('Try ' + pads[mix[count]] + ' on the next beat.');
    const distance = Math.abs(marker()-.5);
    if (distance > .24) return hint('Almost! Tap in the middle of the green.');
    advance(distance < .10);
  }

  function hold(id) {
    if (held !== null || !playing || mode !== 'yoga') return;
    held = id;
    music.ensure();
    hint('Inhale…',0);
  }

  function cancel(id) {
    if (held === null || id !== held) return;
    held = null;
    progress = 0;
    prompt();
  }

  function release(id) {
    if (id !== held) return;
    held = null;
    const amount = progress;
    progress = 0;
    if (amount < .68) return hint('A little longer. Release when you reach green.');
    music.bell([440,554,659][flow[count]],music.ctx.currentTime,.9);
    advance(amount >= .8 && amount < .98);
  }

  function interrupt() {
    cancel(held);
    game.input.reset();
  }
  window.addEventListener('blur',interrupt,options);
  window.addEventListener('orientationchange',interrupt,options);
  document.addEventListener('visibilitychange',interrupt,options);
  window.addEventListener('keydown', event => {
    if (event.repeat) return;
    if (event.code === 'Escape') location.assign(location.pathname);
    if (!playing) return;
    if (mode === 'dj' && /^[123]$/.test(event.key)) tap(Number(event.key)-1);
    if (mode === 'yoga' && event.code === 'Space') {
      event.preventDefault();
      hold('key');
    }
  },options);
  window.addEventListener('keyup', event => {
    if (event.code === 'Space') release('key');
  },options);

  choose();
  return {
    update(dt) {
      pulse *= Math.exp(-dt*5);
      if (playing) {
        if (held !== null) {
          progress = Math.min(1,progress + dt/(2.3 + .25*flow[count]));
          if (progress >= .68) message.textContent = 'Exhale · Release now';
        } else if (feedbackUntil && performance.now() >= feedbackUntil) {
          prompt();
          feedbackUntil = 0;
        }
        cursor.style.left = (mode === 'dj' ? marker() : progress)*100 + '%';
      }
      stage.update(dt,mode,flow[count] ?? 0,progress,pulse,pad);
    },
    dispose() {
      controller.abort();
      stage.dispose();
      root.remove();
      document.body.classList.remove('playing-reunion');
    },
  };
}
