// Times are in seconds from the start of each recorded exchange.
const kim = 'Kim Jong Un';
const christian = 'Christian';
export const fightTracks = ['prophecy', 'record', 'decks'];
const script = {
  prophecy: [
    [.3,kim,'I knew this day would come. The prophecy…'],
    [3.59,christian,'What prophecy?!'],
    [5.21,kim,'That the dark wizards would return!'],
    [7.24,kim,'My father banished them in the Great War.'],
    [10.68,kim,'But the old book says only the Great Rabbit can send them back for good.'],
    [15.58],
  ],
  record: [
    [.58,christian,'The Great Rabbit? You don’t think…'],
    [3.11,kim,'Yes, Christian. It’s you. We’ve been watching over you your whole life.'],
    [7.82,kim,'That first record you got in the mail? That was us.'],
    [11.58,christian,'Wait. Even that ad for L.A.?'],
    [14.3,kim,'We paid for that ad.'],
    [16.31],
  ],
  decks: [
    [.3,christian,'Well then… I guess it all comes down to this.'],
    [3.83,kim,'Bring our people together, Christian. Bring peace to the peninsula!'],
    [8.08],
  ],
  finale: [
    [.65,christian,'I’m out! There’s too many of them!'],
    [4.55],
    [5.1,kim,'We’ve got you, brother.'],
    [6.95],
    [7.35,christian,'Kim, how?!'],
    [9.25,kim,'Just a little something I learned at Hogwarts.'],
    [12.65],
    [13.74,'Fidel Castro','Are we late?'],
    [15.12],
    [16.65,'Mark','I think we’re right on time.'],
    [18.65,'Kylie','Attack!!!'],
    [20.25],
    [22.9,christian,'Let me switch to my usual weapon.'],
    [25,kim,'Brother! You’re doing it!'],
    [27,'Everyone','Raaaaaaah!'],
    [29.55],
    [31,christian,'Wait. That was just the soundcheck?'],
    [35],
  ],
  party: [
    [.18,christian,'Brothaaaa Kim!'],
    [1.95,kim,'Brothaaa Carty!'],
    [4.32,'The whole stadium','Let’s partyyyyy!'],
    [6.5],
  ],
};

export function gigDialogue(music, captions, signal) {
  const buffers = {};
  const context = music.ctx;
  const voices = context.createGain();
  // Leave headroom for the combined shout on the .11 master gain.
  voices.gain.value = 7;
  voices.connect(music.master);
  // Retry transient failures once without blocking the timed captions.
  async function load(name) {
    for (const cache of ['default', 'reload']) {
      if (signal.aborted) return;
      try {
        const response = await fetch('assets/gig-' + name + '.mp3', { signal, cache });
        if (!response.ok) continue;
        buffers[name] = await context.decodeAudioData(await response.arrayBuffer());
        return;
      } catch {
        if (signal.aborted) return;
      }
    }
    console.warn('Voice track unavailable:', name);
  }
  for (const name of ['call','intro',...Object.keys(script)]) load(name);
  let source, current, line, startedAt;
  function stop() {
    source?.stop();
    source?.disconnect();
    source = current = line = null;
    captions.hidden = true;
  }
  signal.addEventListener('abort', () => {
    stop();
    voices.disconnect();
  });
  function play(name, time) {
    if (current !== name) {
      stop();
      current = name;
    }
    const buffer = buffers[name];
    const audible = !music.muted && context.state === 'running';
    // The agent waits on the phone until the first audible frame.
    if (name === 'call') {
      if (source) return;
      time = 0;
    }
    // Re-sync after long frames or an interrupted AudioContext on mobile.
    if (source && Math.abs(context.currentTime - startedAt - time) > .25) {
      source.stop();
      source.disconnect();
      source = null;
    }
    if (!source && audible && buffer && time < buffer.duration) {
      source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(voices);
      startedAt = context.currentTime - time;
      source.start(0,time);
    }
    const cues = script[name];
    if (!cues) return;
    const cue = cues.findLast(entry => entry[0] <= time);
    if (cue !== line) {
      line = cue;
      captions.hidden = !cue?.[1];
      if (!captions.hidden) {
        captions.firstElementChild.textContent = cue[1];
        captions.lastElementChild.textContent = cue[2];
        captions.classList.toggle('christian',cue[1] === christian);
      }
    }
    return time >= cues.at(-1)[0];
  }
  return { play, stop };
}
