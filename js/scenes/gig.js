import { gigStage } from './gigStage.js';
import { gigBattle } from './gigBattle.js';
import { gigConcert } from './gigConcert.js';
import { fightTracks, gigDialogue } from './gigDialogue.js';

const track = 'https://music.apple.com/us/album/the-undertow/1747249159?i=1747249164';

function fitGameViewport(signal) {
  // WebKit can treat simultaneous dodge and fire touches as a pinch even
  // with a fixed viewport. Keep the pointer events for both controls.
  const preventPinch = event => {
    if (event.cancelable && (!event.touches || event.touches.length > 1)) event.preventDefault();
  };
  for (const type of ['gesturestart', 'gesturechange', 'touchmove']) {
    document.addEventListener(type, preventPinch, { signal, passive: false, capture: true });
  }

  // If Safari already magnified or panned the page, fit the canvas, HUD
  // and fixed exit button together inside the actual visible rectangle.
  const viewport = window.visualViewport;
  if (!viewport) return;
  const style = document.body.style;
  function fit() {
    if (viewport.scale <= 1 || !viewport.width || !viewport.height) {
      style.removeProperty('transform');
      return;
    }
    const width = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;
    const scale = Math.min(viewport.width / width, viewport.height / height);
    const x = viewport.offsetLeft + (viewport.width - width * scale) / 2;
    const y = viewport.offsetTop + (viewport.height - height * scale) / 2;
    style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  }
  viewport.addEventListener('resize', fit, { signal });
  viewport.addEventListener('scroll', fit, { signal });
  window.addEventListener('pageshow', fit, { signal });
  window.addEventListener('resize', fit, { signal });
  signal.addEventListener('abort', () => style.removeProperty('transform'));
  fit();
}

export function gigScene(game) {
  const { input } = game;
  const music = window.__music;
  const stage = gigStage(game);
  const root = document.createElement('div');
  root.className = 'scene-dom-extra gig';
  document.body.classList.add('playing-gig');
  root.innerHTML = `
    <img class="gig-guest" src="assets/gig-guest.webp" alt="Kim Jong Un" draggable="false" fetchpriority="high">
    <div class="gig-flash"></div>
    <div class="gig-fight" hidden>
      <div class="gig-stats">
        <div class="gig-ally">
          <img class="gig-portrait" src="assets/gig-guest.webp" alt="">
          <div>Kim Jong Un<div class="gig-support"></div></div>
        </div>
        <div>
          <div class="gig-count"></div>
          <label>Shield <meter min="0" max="100" low="35" high="65" optimum="100"></meter></label>
        </div>
      </div>
      <div class="gig-warning" hidden>Incoming spell · Sidestep!</div>
      <div class="gig-reticle" hidden></div>
      <div class="gig-dodge">
        <button data-control="left" aria-label="Step left">‹</button>
        <button data-control="right" aria-label="Step right">›</button>
      </div>
      <button class="gig-fire" data-control="fire">Hold<br>fire</button>
    </div>
    <div class="gig-subtitles" aria-live="polite" hidden><strong></strong><span></span></div>
    <section class="gig-panel">
      <img class="gig-portrait" src="assets/gig-guest.webp" alt="" hidden>
      <div aria-live="polite">
        <h2></h2>
        <p></p>
      </div>
      <button class="gig-action"></button>
    </section>
    <div class="gig-music" hidden>
      <button class="gig-track">Listen to The Undertow</button>
      <div class="gig-player" hidden>
        <a href="${track}" target="_blank" rel="noopener">Open in Apple Music ↗</a>
        <button class="gig-close" aria-label="Close player">×</button>
      </div>
    </div>`;
  document.body.appendChild(root);
  const find = selector => root.querySelector(selector);
  const panel = find('.gig-panel');
  const portrait = find('.gig-panel .gig-portrait');
  const heading = find('h2');
  const line = find('p');
  const action = find('.gig-action');
  const flash = find('.gig-flash');
  const listen = find('.gig-track');
  const player = find('.gig-player');
  const battle = gigBattle(game, stage, find('.gig-fight'), sound);
  const controller = new AbortController();
  const options = { signal: controller.signal };
  fitGameViewport(controller.signal);
  // WebKit can interrupt the context independently of a visibility change.
  const recoverSound = () => {
    if (!music.muted && music.ctx.state !== 'running') music.ensure();
  };
  root.addEventListener('pointerup', recoverSound, options);
  const dialogue = gigDialogue(music,find('.gig-subtitles'),controller.signal);
  let phase, time, wave = 0;
  let outcome;
  let cue = 0, concert, showTime = 0;

  function sound(from, to, duration) {
    const context = music.ctx;
    if (context.state !== 'running' || !player.hidden) return;
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + duration);
    gain.gain.setValueAtTime(.7, now);
    gain.gain.exponentialRampToValueAtTime(.001, now + duration);
    osc.connect(gain).connect(music.master);
    osc.start();
    osc.stop(now + duration);
  }
  function card(title, text, label, next) {
    panel.hidden = false;
    portrait.hidden = !title.startsWith('Kim Jong Un');
    heading.textContent = title;
    line.textContent = text;
    action.hidden = !label;
    action.textContent = label || '';
    action.onclick = next || null;
  }
  function change(next, elapsed = 0) {
    // The portal and landing share one continuous voice track.
    if (next !== 'arrival' && next !== 'raid') dialogue.stop();
    time = elapsed;
    phase = next;
    root.dataset.phase = next;
    input.reset();
    panel.hidden = true;
    flash.style.opacity = 0;
  }
  function accept() {
    music.ensure();
    change('jump');
    card('Agent', '“Wait, I haven’t told you where—”');
    sound(800,360,.23);
  }
  function startWave() {
    music.ensure();
    music.play('gigBattle');
    change('fight');
    outcome = null;
    battle.start(wave);
  }
  function ready() {
    change('ready');
    card('Defend the stage', 'Kim covers you. Hold fire or Space to lock on. Drag to aim. Dodge with ‹ › or A / D.', 'Start wave 1', startWave);
  }
  function result(outcome) {
    battle.stop();
    change(outcome === 'won' ? 'finale' : outcome);
    if (outcome === 'lost') {
      card('Shield down', 'Dodge when the spell leaves the staff. Your shield recharges between hits.', 'Retry wave ' + (wave + 1), startWave);
    } else if (outcome === 'clear') {
      wave++;
      card('Wave ' + wave + ' clear', 'Shield recharged. The next rift is opening.', 'Start wave ' + (wave + 1), startWave);
    } else {
      music.stop();
    }
  }
  function encore() {
    music.ensure();
    change('party');
    music.stop();
    concert = gigConcert(game, stage);
  }
  function downbeat() {
    change('encore');
    music.play('gigEncore');
    find('.gig-music').hidden = false;
    card('Pyongyang · May Day Stadium', 'Christian: “MoCo, how did you get front row?”', 'Bring in the crowd', nextCue);
  }
  function nextCue() {
    cue++;
    time = 0;
    sound(390,780,.45);
    if (cue === 1) {
      card('Front row', 'Stacy: “Same portal. You left it open!”');
    } else if (cue === 2) {
      card('Christian', '“I’ll take the high part. You ready?”');
    } else {
      card('Satin Rabbit · Holiday Gig', 'The stadium sings the last chorus.');
      localStorage.setItem('cp-done-gig','1');
    }
  }
  listen.onclick = () => {
    music.stop();
    listen.hidden = true;
    player.hidden = false;
    const embed = document.createElement('iframe');
    embed.title = 'The Undertow by Satin Rabbit on Apple Music';
    embed.allow = 'autoplay *; encrypted-media *; fullscreen *; clipboard-write';
    embed.src = track.replace('music.apple.com','embed.music.apple.com');
    player.prepend(embed);
  };
  find('.gig-close').onclick = () => {
    player.querySelector('iframe')?.remove();
    player.hidden = true;
    listen.hidden = false;
    music.play('gigEncore');
  };

  function leave() { location.assign(location.pathname); }
  function interrupt() {
    battle.release();
    if (phase === 'fight' || phase === 'finale' || phase === 'party') {
      const resumePhase = phase;
      const resumeTime = time;
      if (phase === 'fight') music.stop();
      change('paused');
      find('.gig-fight').hidden = true;
      card('Paused', 'Pick up where you left off.', 'Resume', () => {
        change(resumePhase, resumeTime);
        find('.gig-fight').hidden = phase !== 'fight';
        if (phase === 'fight') music.play('gigBattle');
        else music.ensure();
      });
    }
  }
  window.addEventListener('blur', interrupt, options);
  window.addEventListener('orientationchange', interrupt, options);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) interrupt();
    else recoverSound();
  }, options);
  window.addEventListener('keydown', event => {
    if (event.repeat) return;
    if (event.code !== 'KeyM' && event.code !== 'Escape') recoverSound();
    if (event.code === 'Escape') {
      if (!player.hidden) find('.gig-close').click();
      else leave();
    } else if (event.code === 'Space' && phase === 'fight') {
      event.preventDefault();
    } else if ((event.code === 'Enter' || event.code === 'KeyE') && !panel.hidden && !action.hidden
      && !event.target.closest('button,a')) {
      event.preventDefault();
      action.click();
    }
  }, options);

  change('call');
  card('Satin Rabbit Holiday Gig', 'Agent: “Christian, one-day show. They want Satin Rabbit. They need you now.”', 'Accept gig', accept);
  stage.story(0,phase,0);

  function update(dt) {
    time += dt;
    if (phase === 'fight') {
      const spoken = dialogue.play(fightTracks[wave],time);
      while (dt > 0 && !outcome) {
        const step = Math.min(.05, dt);
        outcome = battle.update(step);
        dt -= step;
      }
      if (outcome && (outcome === 'lost' || spoken)) result(outcome);
      return;
    }
    if (phase === 'paused') return;
    if (phase === 'finale') {
      const finished = dialogue.play('finale',time);
      battle.finale(time,dt);
      flash.style.background = '#fff3cb';
      flash.style.opacity = Math.max(0,.82-Math.abs(time-28.97)*1.65,.43-Math.abs(time-6.95)*2.5,.32-Math.abs(time-15.52)*2.2);
      if (finished) {
        battle.stop();
        change('won');
        music.play('gig');
        card('Stage secured', 'Christian: “Wait. That was just the soundcheck?”', 'Play the stadium', encore);
      }
      return;
    }
    if (phase === 'party') {
      const ready = dialogue.play('party',time);
      concert.update(dt,0,time,time);
      if (ready) downbeat();
      return;
    }
    if (phase === 'encore') {
      showTime += dt;
      concert.update(dt, cue, time, showTime);
      if (cue === 1 && time >= 6 && action.hidden) {
        card('Christian', '“I was told this was a solo gig.”', 'Cue the duet', nextCue);
      } else if (cue === 2 && time > 2 && time < 4) {
        card('Kim Jong Un', '“I’ve been rehearsing all year. One, two…”');
      } else if (cue === 2 && time >= 4 && action.hidden) {
        card('Christian & Kim Jong Un', '“Oh-oh, let the winter lights shine!”', 'Launch fireworks', nextCue);
      } else if (cue === 3 && time >= 4 && action.hidden) {
        card('Gig complete · Agent calling', '“Next time, let me finish.”', 'Replay gig', () => location.replace('?scene=gig'));
      }
      return;
    }
    if (phase === 'clear' || phase === 'lost' || phase === 'won') {
      stage.frame('palace',dt,0,1.55,4.6,48);
      return;
    }
    if (phase === 'call') dialogue.play('call',0);
    if (phase === 'jump') dialogue.play('intro',time);
    if (phase === 'arrival') dialogue.play('intro',time+3.05);
    if (phase === 'raid') dialogue.play('intro',time+7.17);
    stage.story(dt,phase,time);
    if (phase === 'raid' || phase === 'ready') battle.raid(phase === 'raid' ? time : time + 2.83);
    if (phase === 'jump') {
      if (time >= 1.54 && heading.textContent === 'Agent') {
        card('Christian · Call ended', '“Count me in!”');
        sound(100,1300,1.8);
      }
      flash.style.opacity = Math.max(0,(time-2.67)*3);
      if (time >= 3.05) {
        change('arrival',time-3.05);
        card('Pyongyang · North Korea', 'Christian: “Kim Jong Un’s palace? Okay… check, one, two—”');
      }
    } else if (phase === 'arrival') {
      flash.style.opacity = Math.max(0,1-time*2);
      if (time >= 4.12) {
        change('raid',time-4.12);
        flash.style.background = '#ce7aff';
        sound(165,29,.85);
        card('Kim Jong Un', '“Not again. You take the mic. I’ll cover you.”');
      }
    } else if (phase === 'raid') {
      flash.style.opacity = Math.max(0,.8-time);
      if (time >= 2.83) ready();
    }
  }

  return {
    update,
    dispose() {
      controller.abort();
      battle.stop();
      document.body.classList.remove('playing-gig');
      root.remove();
    },
  };
}
