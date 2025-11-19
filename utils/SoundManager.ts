class SoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmOscillators: OscillatorNode[] = [];
  private bgmGain: GainNode | null = null;
  private isMuted: boolean = false;
  private isPlayingBgm: boolean = false;
  private nextNoteTime: number = 0;
  private timerID: number | undefined;
  
  // Cyberpunk/Synthwave scale (D Minor Pentatonic ish)
  private sequence = [146.83, 174.61, 196.00, 220.00, 174.61, 146.83, 130.81, 110.00]; 
  private currentNoteIndex = 0;

  constructor() {
    const AudioContextClass = (window.AudioContext || (window as any).webkitAudioContext);
    if (AudioContextClass) {
      this.ctx = new AudioContextClass();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
      this.masterGain.gain.value = 0.3; // Master volume
    }
  }

  private ensureContext() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMute(mute: boolean) {
    this.isMuted = mute;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.3, this.ctx!.currentTime, 0.1);
    }
    if (!mute && !this.isPlayingBgm) {
        this.startMusic();
    } else if (mute) {
        this.stopMusic();
    }
  }

  // --- SFX ---

  public playMove() {
    if (this.isMuted || !this.ctx || !this.masterGain) return;
    this.ensureContext();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, this.ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
    
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  }

  public playRotate() {
    if (this.isMuted || !this.ctx || !this.masterGain) return;
    this.ensureContext();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(400, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(600, this.ctx.currentTime + 0.05);
    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
    
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  }

  public playDrop() {
    if (this.isMuted || !this.ctx || !this.masterGain) return;
    this.ensureContext();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(200, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, this.ctx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.2);
  }

  public playClear(lines: number) {
    if (this.isMuted || !this.ctx || !this.masterGain) return;
    this.ensureContext();
    
    // Arpeggio based on lines cleared
    const count = lines >= 4 ? 6 : 3;
    const baseFreq = 440;

    for (let i = 0; i < count; i++) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        const freq = baseFreq * (1 + (i * 0.25)); // Major intervals
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime + (i * 0.05));
        
        gain.gain.setValueAtTime(0, this.ctx.currentTime + (i * 0.05));
        gain.gain.linearRampToValueAtTime(0.2, this.ctx.currentTime + (i * 0.05) + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + (i * 0.05) + 0.3);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(this.ctx.currentTime + (i * 0.05));
        osc.stop(this.ctx.currentTime + (i * 0.05) + 0.4);
    }
  }

  public playGameOver() {
    if (this.isMuted || !this.ctx || !this.masterGain) return;
    this.ensureContext();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, this.ctx.currentTime + 1.5);
    
    // Wobbly effect
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 10;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 500;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfo.start();

    gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 1.5);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 1.5);
    lfo.stop(this.ctx.currentTime + 1.5);
    
    this.stopMusic();
  }

  // --- BGM ---
  // Simple scheduler to play a bassline
  
  private scheduler = () => {
    if (!this.ctx || !this.isPlayingBgm) return;
    
    // Lookahead: 0.1 seconds
    while (this.nextNoteTime < this.ctx.currentTime + 0.1) {
        this.playBgNote(this.nextNoteTime);
        this.nextNoteTime += 0.25; // 16th notes approx
    }
    this.timerID = window.setTimeout(this.scheduler, 25);
  }

  private playBgNote(time: number) {
    if (!this.ctx || !this.bgmGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'square';
    // Low bass freq
    const freq = this.sequence[this.currentNoteIndex % this.sequence.length] / 2;
    osc.frequency.value = freq;
    
    // Filter for that "muffled" electronic bass sound
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 800;
    filter.Q.value = 1;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);

    // Short snappy envelope
    gain.gain.setValueAtTime(0.15, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);

    osc.start(time);
    osc.stop(time + 0.2);

    this.currentNoteIndex++;
  }

  public startMusic() {
    if (this.isPlayingBgm || !this.ctx || this.isMuted) return;
    this.ensureContext();
    
    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.value = 0.4; // BGM volume relative to Master
    this.bgmGain.connect(this.masterGain!);

    this.isPlayingBgm = true;
    this.currentNoteIndex = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.scheduler();
  }

  public stopMusic() {
    this.isPlayingBgm = false;
    if (this.timerID) clearTimeout(this.timerID);
    if (this.bgmGain) {
        this.bgmGain.disconnect();
        this.bgmGain = null;
    }
  }
}

export const soundManager = new SoundManager();