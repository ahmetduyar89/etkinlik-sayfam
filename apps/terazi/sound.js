'use strict';

// Küçük müzik motifleri, ses dosyası indirmeden tarayıcıda üretilir.
// Her nota: MIDI numarası, başlangıç (saniye), süre.
const TeraziSound = (() => {
  const effects = {
    add: { notes: [[76, 0, .09], [81, .045, .11]], volume: .20 },
    remove: { notes: [[74, 0, .09], [69, .045, .11]], volume: .18 },
    select: { notes: [[79, 0, .08]], volume: .16 },
    hint: { notes: [[72, 0, .13], [77, .09, .17]], volume: .20 },
    balance: { notes: [[72, 0, .16], [76, .08, .18], [79, .16, .25]], volume: .24 },
    retry: { notes: [[67, 0, .17], [64, .14, .23]], volume: .20 },
    success: {
      notes: [[72, 0, .16], [76, .11, .17], [79, .22, .20], [84, .36, .38], [76, .36, .32], [79, .36, .32]],
      volume: .23,
    },
    chapter: {
      notes: [[67, 0, .15], [72, .10, .16], [76, .20, .16], [79, .30, .18], [84, .48, .38], [79, .48, .38], [76, .48, .38]],
      volume: .25,
    },
    finish: {
      notes: [[72, 0, .17], [76, .12, .17], [79, .24, .18], [84, .36, .22], [81, .57, .19], [83, .71, .19], [84, .87, .53], [79, .87, .46], [76, .87, .46]],
      volume: .26,
    },
  };
  let enabled = IK.store.get('game-sound', true) !== false;
  let context;
  let currentCue = null;
  let voiceTimer = null;
  let utterance = null;
  let revision = 0;

  function stop() {
    revision++;
    if (currentCue && context) {
      const cue = currentCue;
      currentCue = null;
      cue.gain.cancelScheduledValues(context.currentTime);
      cue.gain.setTargetAtTime(0, context.currentTime, .01);
    }
    clearTimeout(voiceTimer);
    voiceTimer = null;
    if (utterance && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      utterance = null;
    }
  }

  function createContext() {
    if (context) return context;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    try {
      context = new AudioContext();
      return context;
    } catch {
      return null;
    }
  }

  function speak(message) {
    if (!message || !('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return;
    // Türkçe sistem sesi bulunan cihazlarda kısa, doğal bir sesli tebrik.
    try {
      const voice = window.speechSynthesis.getVoices().find((entry) => entry.localService && entry.lang.toLowerCase().startsWith('tr'));
      if (!voice) return;
      const spoken = new SpeechSynthesisUtterance(message);
      spoken.voice = voice;
      spoken.lang = voice.lang;
      spoken.rate = .95;
      spoken.pitch = 1.1;
      spoken.volume = .68;
      spoken.onend = spoken.onerror = () => {
        if (utterance === spoken) utterance = null;
      };
      utterance = spoken;
      window.speechSynthesis.speak(spoken);
    } catch {
      utterance = null;
    }
  }

  function scheduleEffect(audio, effect, message, request) {
    if (!enabled || request !== revision || document.hidden) return;
    const first = audio.currentTime + .015;
    const cue = audio.createGain();
    cue.gain.value = .48;
    cue.connect(audio.destination);
    currentCue = cue;
    let remaining = effect.notes.length;
    let duration = 0;

    for (const [midi, offset, length] of effect.notes) {
      const oscillator = audio.createOscillator();
      const envelope = audio.createGain();
      const start = first + offset;
      const end = start + length;
      oscillator.type = 'sine';
      oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(effect.volume, start + .012);
      envelope.gain.exponentialRampToValueAtTime(.0001, end);
      oscillator.connect(envelope).connect(cue);
      oscillator.onended = () => {
        oscillator.disconnect();
        envelope.disconnect();
        if (--remaining === 0) {
          cue.disconnect();
          if (currentCue === cue) currentCue = null;
        }
      };
      oscillator.start(start);
      oscillator.stop(end + .02);
      duration = Math.max(duration, offset + length);
    }

    if (message) {
      voiceTimer = setTimeout(() => {
        voiceTimer = null;
        if (enabled && revision === request && !document.hidden) speak(message);
      }, (duration + .06) * 1000);
    }
  }

  function play(name, message = '') {
    if (!enabled || document.hidden || !effects[name]) return;
    stop();
    const request = revision;
    const audio = createContext();
    if (!audio) return;
    const schedule = () => {
      try {
        scheduleEffect(audio, effects[name], message, request);
      } catch {
        // Ses desteği olmayan veya sesi engelleyen tarayıcılarda oyun devam eder.
      }
    };
    if (audio.state === 'running') schedule();
    else audio.resume().then(schedule).catch(() => {});
  }

  function paintToggle() {
    const button = document.getElementById('sound-toggle');
    button.setAttribute('aria-pressed', String(enabled));
    document.getElementById('sound-icon').textContent = enabled ? '🔊' : '🔇';
    document.getElementById('sound-label').textContent = enabled ? 'Ses açık' : 'Ses kapalı';
  }

  document.getElementById('sound-toggle').addEventListener('click', () => {
    enabled = !enabled;
    IK.store.set('game-sound', enabled);
    paintToggle();
    if (enabled) play('select');
    else stop();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  paintToggle();

  return { play, stop };
})();
