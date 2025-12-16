
// A simple procedural audio synthesizer for game SFX
// This avoids the need for loading external mp3 assets

let audioCtx: AudioContext | null = null;
let isMuted = false;

export const initAudio = () => {
  if (!audioCtx) {
    const Ctx = (window.AudioContext || (window as any).webkitAudioContext);
    audioCtx = new Ctx();
  }
  if (audioCtx?.state === 'suspended') {
    audioCtx.resume();
  }
};

export const toggleMute = () => {
  isMuted = !isMuted;
  return isMuted;
};

type SoundType = 
  | 'SWIPE_START' // Paper friction sound
  | 'POP'         // Standard UI click
  | 'COIN'        // Money gain
  | 'DAMAGE'      // Bad stat hit
  | 'GAME_OVER'   // Sad tune
  | 'START'       // Happy startup sound
  | 'SUCCESS';    // Positive event

export const playSfx = (type: SoundType) => {
  if (isMuted || !audioCtx) return;
  
  // Ensure context is running (sometimes needed for mobile)
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const t = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  switch (type) {
    case 'SWIPE_START':
      // White noise burst with low pass filter to simulate paper friction
      const bufferSize = audioCtx.sampleRate * 0.1; // 0.1 seconds
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;
      const noiseGain = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 800;
      
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(audioCtx.destination);
      
      noiseGain.gain.setValueAtTime(0.3, t);
      noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
      noise.start();
      break;

    case 'POP':
      // Short high tick
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, t);
      osc.frequency.exponentialRampToValueAtTime(400, t + 0.1);
      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
      osc.start();
      osc.stop(t + 0.1);
      break;

    case 'COIN':
      // High pitched double ping
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, t);
      osc.frequency.setValueAtTime(1600, t + 0.1);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.linearRampToValueAtTime(0.1, t + 0.3);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.5);
      osc.start();
      osc.stop(t + 0.5);
      break;

    case 'DAMAGE':
      // Low saw wave thud
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.linearRampToValueAtTime(50, t + 0.3);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
      osc.start();
      osc.stop(t + 0.3);
      break;

    case 'SUCCESS':
       // Major chord arpeggio
       playNote(523.25, t, 0.1, 'triangle'); // C5
       playNote(659.25, t + 0.1, 0.1, 'triangle'); // E5
       playNote(783.99, t + 0.2, 0.2, 'triangle'); // G5
       break;

    case 'START':
      // Power up sound
      osc.type = 'square';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(880, t + 0.4);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.linearRampToValueAtTime(0, t + 0.4);
      osc.start();
      osc.stop(t + 0.4);
      break;

    case 'GAME_OVER':
      // Sad descending slide
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(400, t);
      osc.frequency.linearRampToValueAtTime(100, t + 1.5);
      // Vibrato effect
      const lfo = audioCtx.createOscillator();
      lfo.frequency.value = 5;
      const lfoGain = audioCtx.createGain();
      lfoGain.gain.value = 20;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start();
      
      gain.gain.setValueAtTime(0.3, t);
      gain.gain.linearRampToValueAtTime(0, t + 1.5);
      osc.start();
      osc.stop(t + 1.5);
      lfo.stop(t + 1.5);
      break;
  }
};

// Helper for chords
const playNote = (freq: number, time: number, duration: number, type: OscillatorType = 'sine') => {
    if (!audioCtx) return;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type;
    o.frequency.value = freq;
    o.connect(g);
    g.connect(audioCtx.destination);
    g.gain.setValueAtTime(0.1, time);
    g.gain.exponentialRampToValueAtTime(0.01, time + duration);
    o.start(time);
    o.stop(time + duration);
};
