type SoundType = 'match' | 'combo' | 'swap' | 'invalid' | 'levelComplete' | 'special' | 'hint' | 'shuffle' | 'iceBreak' | 'chainBreak' | 'slimeClear';

class AudioSystem {
  private audioContext: AudioContext | null = null;
  private enabled: boolean = true;
  private masterVolume: number = 0.3;

  private getContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return this.audioContext;
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  setVolume(volume: number) {
    this.masterVolume = Math.max(0, Math.min(1, volume));
  }

  private playTone(frequency: number, duration: number, type: OscillatorType = 'sine', volume: number = 1) {
    if (!this.enabled) return;

    try {
      const ctx = this.getContext();
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
      
      gainNode.gain.setValueAtTime(this.masterVolume * volume, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + duration);
    } catch (e) {
      console.warn('Audio playback failed:', e);
    }
  }

  private playCardShuffle() {
    if (!this.enabled) return;
    
    try {
      const ctx = this.getContext();
      const duration = 0.6;
      const numCards = 20;
      
      for (let i = 0; i < numCards; i++) {
        const delay = (i / numCards) * duration;
        setTimeout(() => {
          // Create noise burst for each "card flick"
          const bufferSize = ctx.sampleRate * 0.015;
          const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
          const data = buffer.getChannelData(0);
          
          for (let j = 0; j < bufferSize; j++) {
            data[j] = (Math.random() * 2 - 1) * Math.exp(-j / (bufferSize * 0.3));
          }
          
          const source = ctx.createBufferSource();
          source.buffer = buffer;
          
          // Filter to make it sound more like paper
          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.value = 2000 + Math.random() * 1000;
          filter.Q.value = 1;
          
          const gainNode = ctx.createGain();
          gainNode.gain.value = this.masterVolume * (0.3 + Math.random() * 0.2);
          
          source.connect(filter);
          filter.connect(gainNode);
          gainNode.connect(ctx.destination);
          
          source.start();
        }, delay * 1000);
      }
    } catch (e) {
      console.warn('Card shuffle sound failed:', e);
    }
  }

  private playChord(frequencies: number[], duration: number, type: OscillatorType = 'sine') {
    frequencies.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, duration, type, 0.5), i * 50);
    });
  }

  play(sound: SoundType) {
    if (!this.enabled) return;

    switch (sound) {
      case 'match':
        this.playTone(523, 0.1, 'sine');
        setTimeout(() => this.playTone(659, 0.1, 'sine'), 50);
        break;

      case 'combo':
        this.playChord([523, 659, 784], 0.2, 'triangle');
        break;

      case 'swap':
        this.playTone(440, 0.05, 'sine', 0.3);
        break;

      case 'invalid':
        this.playTone(200, 0.15, 'sawtooth', 0.2);
        break;

      case 'levelComplete':
        const notes = [523, 659, 784, 1047];
        notes.forEach((freq, i) => {
          setTimeout(() => this.playTone(freq, 0.3, 'sine', 0.8), i * 150);
        });
        break;

      case 'special':
        this.playTone(880, 0.1, 'square', 0.4);
        setTimeout(() => this.playTone(1100, 0.15, 'square', 0.4), 80);
        break;

      case 'hint':
        this.playTone(600, 0.08, 'sine', 0.2);
        setTimeout(() => this.playTone(800, 0.08, 'sine', 0.2), 100);
        break;

      case 'shuffle':
        this.playCardShuffle();
        break;
        
      case 'iceBreak':
        // Crisp cracking sound
        this.playTone(800, 0.08, 'triangle', 0.5);
        setTimeout(() => this.playTone(1200, 0.06, 'triangle', 0.4), 30);
        setTimeout(() => this.playTone(1600, 0.04, 'triangle', 0.3), 60);
        break;
        
      case 'chainBreak':
        // Metallic clank
        this.playTone(300, 0.15, 'sawtooth', 0.4);
        setTimeout(() => this.playTone(200, 0.1, 'square', 0.3), 50);
        break;
        
      case 'slimeClear':
        // Squelchy pop
        this.playTone(400, 0.1, 'sine', 0.3);
        setTimeout(() => this.playTone(600, 0.08, 'sine', 0.4), 50);
        break;
    }
  }
}

export const audio = new AudioSystem();
