(() => {
  const get = id => document.getElementById(id);
  const music = get('music');
  const voice = get('voice-recording');
  const musicButton = get('music-toggle');
  const mute = get('mute-toggle');
  const reveal = get('voice-reveal');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const normalVolume = 0.25;
  const quietVolume = 0.08;
  const message = [
    'Three months down, forever to go.',
    'No matter how far apart we are,',
    'my heart will always find its way to you.',
    '',
    'Happy 3rd Monthsary, my love.',
    'Mahal na mahal kita. 🤍'
  ].join('\n');

  let audioContext;
  let musicGain;
  let fadeFrame;
  let visitStarted = false;
  music.volume = 0;
  voice.volume = 1;
  voice.muted = false;

  function unlockAudio() {
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (AudioEngine && location.protocol !== 'file:' && !audioContext) {
      audioContext = new AudioEngine();
      const source = audioContext.createMediaElementSource(music);
      musicGain = audioContext.createGain();
      musicGain.gain.value = 0;
      music.volume = 1;
      source.connect(musicGain).connect(audioContext.destination);
    }
    if (audioContext?.state !== 'running') audioContext?.resume().catch(() => {});
  }

  function fadeMusic(target) {
    if (musicGain) {
      const now = audioContext.currentTime;
      const gain = musicGain.gain;
      if (gain.cancelAndHoldAtTime) {
        gain.cancelAndHoldAtTime(now);
      } else {
        const current = gain.value;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(current, now);
      }
      gain.linearRampToValueAtTime(target, now + 0.65);
      return;
    }
    cancelAnimationFrame(fadeFrame);
    const from = music.volume;
    const started = performance.now();
    const tick = now => {
      const fraction = Math.min(1, (now - started) / 650);
      music.volume = from + (target - from) * fraction;
      if (fraction < 1) fadeFrame = requestAnimationFrame(tick);
    };
    fadeFrame = requestAnimationFrame(tick);
  }

  function mixSound() {
    const level = !voice.paused && !voice.ended ? quietVolume : normalVolume;
    fadeMusic(music.paused ? 0 : level);
  }

  function updateMusicLabel() {
    const verb = music.paused ? 'Play' : 'Pause';
    get('music-label').textContent = verb + ' music';
    musicButton.setAttribute('aria-label', verb + ' background music');
  }

  function playMusic() {
    unlockAudio();
    music.play().catch(updateMusicLabel);
  }

  function startVisit() {
    if (visitStarted) return;
    visitStarted = true;
    voice.play().catch(mixSound);
    if (music.paused) playMusic();
  }

  get('open-heart').addEventListener('click', startVisit, { once: true });
  musicButton.addEventListener('click', () => {
    if (music.paused) playMusic();
    else music.pause();
  });
  mute.addEventListener('click', () => {
    music.muted = !music.muted;
    mute.setAttribute('aria-pressed', String(music.muted));
    mute.textContent = music.muted ? 'Unmute' : 'Mute';
  });
  for (const event of ['play', 'pause', 'ended']) {
    music.addEventListener(event, () => { updateMusicLabel(); mixSound(); });
  }
  music.addEventListener('error', () => { get('music-label').textContent = 'Music unavailable'; });
  updateMusicLabel();

  function startTypewriter() {
    if (!reveal.hidden) return;
    reveal.hidden = false;
    const text = get('voice-typewriter');
    const characters = Array.from(message);
    if (reducedMotion.matches) {
      text.textContent = message;
      get('voice-announcement').textContent = message;
      return;
    }
    const start = performance.now();
    const type = now => {
      const length = Math.min(characters.length, Math.floor((now - start) / 17));
      text.textContent = characters.slice(0, length).join('');
      if (length < characters.length) requestAnimationFrame(type);
      else get('voice-announcement').textContent = message;
    };
    requestAnimationFrame(type);
  }

  for (const event of ['play', 'pause', 'ended', 'error']) {
    voice.addEventListener(event, mixSound);
  }
  voice.addEventListener('ended', startTypewriter);
})();
