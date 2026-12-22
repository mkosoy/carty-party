import { gigStage } from './gigStage.js';
import { gigBattle } from './gigBattle.js';
import { gigConcert } from './gigConcert.js';
import { rescuePortals } from './gigRescue.js';
import { portalDefense } from './gigDefense.js';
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
        <div class="gig-score"></div>
      </div>
      <div class="gig-warning" hidden></div>
      <div class="gig-feedback" hidden></div>
      <div class="gig-reticle" hidden></div>
      <div class="gig-dodge">
        <button data-control="left" aria-label="Step left">‹</button>
        <button data-control="right" aria-label="Step right">›</button>
      </div>
      <button class="gig-fire" data-control="fire">Hold<br>fire</button>
    </div>
    <div class="gig-cover" hidden>
      <img src="assets/gig-cover.webp" alt="Kim slides across the ice and fires at a wizard." draggable="false">
    </div>
    <div class="gig-defense" hidden>
      <div class="gig-defense-stats"><strong></strong><span></span></div>
      <div class="gig-defense-hint"></div>
    </div>
    <div class="gig-chorus" hidden>
      <div>Follow the gold beat · <span></span></div>
      <div class="gig-pads">
        <button data-side="0">Left · A</button>
        <button data-side="1">Right · D</button>
      </div>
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
  const cover = find('.gig-cover');
  const fightHud = find('.gig-fight');
  const coverImage = cover.querySelector('img');
  const listen = find('.gig-track');
  const player = find('.gig-player');
  const controller = new AbortController();
  const battle = gigBattle(game, stage, fightHud, sound, controller.signal);
  const portals = rescuePortals(game.scene,game.camera,controller.signal);
  const defenseHud = find('.gig-defense');
  let defense;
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
  const chorus = find('.gig-chorus');
  const pads = [...chorus.querySelectorAll('button')];
  const notes = [0,1,0,0,1,0,1,1];
  let note, hits, due, played, cheer;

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
    cover.hidden = true;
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
    card('Defend the stage', 'Hold fire or Space. Release when the ring turns gold to reflect spells. Dodge with ‹ › or A / D.', 'Start wave 1', startWave);
  }
  function result(outcome) {
    change(outcome === 'won' ? 'finale' : outcome);
    if (outcome === 'lost') {
      card('Shield down', 'Move off the pink circle. Slide behind a speaker for a moment of cover.', 'Retry wave ' + (wave + 1), startWave);
    } else if (outcome === 'clear') {
      wave++;
      const hint = wave === 1 ? 'Drag to aim at the balconies. Chain three gold releases to hit every wizard.'
        : 'Reflect a spell for triple damage. Move off the red floor before the Conductor drops the beat.';
      card('Wave ' + wave + ' clear · ' + battle.points + ' pts',hint,wave === 1 ? 'Start wave 2' : 'Face the Conductor',startWave);
    } else {
      battle.stop();
      music.stop();
    }
  }
  function encore() {
    music.ensure();
    change('party');
    music.stop();
    concert = gigConcert(game,stage,portals.allies);
  }
  function startDefense() {
    change('defense');
    music.play('gigBattle');
    defense ??= portalDefense(game.camera,portals,defenseHud,sound);
    defense.start();
  }
  function continueFinale() {
    music.stop();
    change('finale',21.2);
  }
  function downbeat() {
    change('encore');
    music.play('gigEncore');
    find('.gig-music').hidden = false;
    card('Pyongyang · May Day Stadium', 'Christian: “MoCo, how did you get front row?”', 'Bring in the crowd', nextCue);
  }
  function startChorus() {
    change('chorus');
    find('.gig-music').hidden = true;
    chorus.hidden = false;
    if (!player.hidden) find('.gig-close').click();
    music.ensure();
    note = hits = 0;
    cheer = -10;
    played = false;
    due = 1.5 - music.gigBeat(0);
  }
  function sing(side) {
    if (phase !== 'chorus' || played || Math.abs(time-due) > .19) return;
    played = true;
    if (side === notes[note]) {
      hits++;
      cheer = time;
      sound(440,side ? 880 : 660,.32);
      music.bell(side ? 880 : 659,music.ctx.currentTime,.8);
    } else sound(160,90,.15);
  }
  pads.forEach((pad,i) => {
    pad.onpointerdown = () => sing(i);
    pad.onclick = event => { if (!event.detail) sing(i); };
  });
  function updateChorus(dt) {
    if (time > due+.27) {
      note++;
      if (note === notes.length) {
        chorus.hidden = true;
        find('.gig-music').hidden = false;
        change('encore');
        nextCue();
        return;
      }
      played = false;
      // Snap the next cue to the nearest backing-track beat after a pause.
      const beat = time - music.gigBeat(time);
      const steps = Math.round((due+1-beat)/music.gigPeriod);
      due = beat + steps*music.gigPeriod;
    }
    const remaining = due-time;
    const side = notes[note];
    pads.forEach((pad,i) => {
      pad.classList.toggle('next',i === side);
      pad.classList.toggle('now',i === side && Math.abs(remaining) <= .19);
      pad.classList.toggle('sung',i === side && time-cheer < .28);
    });
    chorus.style.setProperty('--wait',Math.max(0,remaining));
    chorus.querySelector('span').textContent = hits + ' / ' + notes.length;
    showTime += dt;
    concert.update(dt,cue,time,showTime,{ side, cheer:time-cheer, hits });
  }
  function nextCue() {
    cue++;
    time = 0;
    sound(390,780,.45);
    if (cue === 1) {
      card('Stacy',concert.doubles[0].line);
    } else if (cue === 2) {
      card('Christian', '“I’ll take the high part. You ready?”');
    } else {
      card('Satin Rabbit · Holiday Gig',hits + ' / ' + notes.length + ' crowd cues on beat. The stadium sings the last chorus.');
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
    if (phase === 'fight' || phase === 'defense' || phase === 'finale' || phase === 'party' || phase === 'chorus') {
      const resumePhase = phase;
      const resumeTime = time;
      if (phase === 'fight' || phase === 'defense') music.stop();
      defenseHud.hidden = true;
      change('paused');
      chorus.hidden = true;
      find('.gig-fight').hidden = true;
      card('Paused', 'Pick up where you left off.', 'Resume', () => {
        change(resumePhase, resumeTime);
        find('.gig-fight').hidden = phase !== 'fight' || Boolean(outcome);
        chorus.hidden = phase !== 'chorus';
        defenseHud.hidden = phase !== 'defense';
        if (phase === 'fight' || phase === 'defense') music.play('gigBattle');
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
    } else if (phase === 'defense' && /^(Digit|Numpad)[1-4]$/.test(event.code)) {
      event.preventDefault();
      defense.fire(Number(event.code.slice(-1))-1);
    } else if (phase === 'chorus' && ['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(event.code)) {
      event.preventDefault();
      sing(Number(event.code === 'ArrowRight' || event.code === 'KeyD'));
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
      // Freeze combat on Kim's line, then hold the original art on impact.
      const sliding = wave === 0 && time >= 5.21 && time < 7.24;
      cover.hidden = !sliding || time < 6.61 || !coverImage.naturalWidth;
      fightHud.classList.toggle('sliding',sliding);
      if (sliding) {
        battle.slideShot(time-5.21,dt);
        return;
      }
      let remaining = dt;
      while (remaining > 0 && !outcome) {
        const step = Math.min(.05, remaining);
        outcome = battle.update(step);
        remaining -= step;
        if (outcome) battle.finish();
      }
      if (outcome) battle.rest(dt,outcome === 'lost');
      if (outcome && (outcome === 'lost' || spoken)) result(outcome);
      return;
    }
    if (phase === 'paused') return;
    if (phase === 'defense') {
      stage.frame('palace',dt,0,1.55,4.4,48);
      if (defense.update(time)) {
        defense.stop();
        continueFinale();
      }
      return;
    }
    if (phase === 'finale') {
      // Cut between the attack shout and the turntables. Resume the
      // recorded scene at the same timestamp after the playable volley.
      if (!defense && time >= 21.2) {
        portals.update(-1);
        startDefense();
        return;
      }
      const finished = dialogue.play('finale',time);
      battle.finale(time,dt);
      portals.update(time,dt,stage);
      flash.style.background = '#fff3cb';
      flash.style.opacity = Math.max(0,.82-Math.abs(time-28.97)*1.65,.43-Math.abs(time-6.95)*2.5,.32-Math.abs(time-15.52)*2.2);
      if (finished) {
        battle.stop();
        change('won');
        music.play('gig');
        card('Stage secured · ' + (battle.points + defense.points) + ' pts', 'Christian: “Wait. That was just the soundcheck?”', 'Play the stadium', encore);
      }
      return;
    }
    if (phase === 'party') {
      const ready = dialogue.play('party',time);
      concert.update(dt,0,time,time);
      if (ready) downbeat();
      return;
    }
    if (phase === 'chorus') {
      updateChorus(dt);
      return;
    }
    if (phase === 'encore') {
      showTime += dt;
      concert.update(dt, cue, time, showTime, null, hits);
      if (cue === 1 && time < concert.doubles.length*2) {
        const pair = concert.doubles[Math.floor(time/2)];
        if (line.textContent !== pair.line) card(pair.name[0].toUpperCase()+pair.name.slice(1),pair.line);
      } else if (cue === 1 && action.hidden) {
        card('Christian', '“I was told this was a solo gig.”', 'Cue the duet', nextCue);
      } else if (cue === 2 && time > 2 && time < 4) {
        card('Kim Jong Un', '“I’ve been rehearsing all year. One, two…”');
      } else if (cue === 2 && time >= 4 && action.hidden) {
        card('Cue the crowd', 'Tap the highlighted side or press A / D when the ring turns gold. Each hit adds to the fireworks.', 'Play the chorus', startChorus);
      } else if (cue === 3 && time >= 4 && action.hidden) {
        card('Gig complete · ' + hits + ' / ' + notes.length + ' on beat', 'Agent: “Next time, let me finish.”', 'Replay gig', () => location.replace('?scene=gig'));
      }
      return;
    }
    if (phase === 'clear' || phase === 'lost') {
      battle.rest(dt,phase === 'lost');
      return;
    }
    if (phase === 'won') {
      stage.story(dt,phase,time);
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
    get portraitDetail() {
      return phase === 'defense' || (phase === 'finale' && time >= 6.92 && time < 21.2)
        || (phase === 'encore' && cue === 1);
    },
    dispose() {
      controller.abort();
      battle.stop();
      document.body.classList.remove('playing-gig');
      root.remove();
    },
  };
}
