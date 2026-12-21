// Client-only: background music for the big-screen board.
//
// Track: "Cinematic Epic" by AtlasAudio (Pixabay, free Pixabay Content Licence, no
// attribution needed): public/vision2027/cinematic-epic.mp3
// pixabay.com/music/orchestral-cinematic-epic-630766/
//
// Preloads on creation so it's ready the moment the operator presses Music. Starts
// from the top with only a very short fade-in (a big start), loops, and on stop fades
// out and rewinds so the next launch gets the big start again. Browsers only allow
// sound after a click/keypress, which the Music button / M key provides.

const SRC = "/vision2027/cinematic-epic.mp3";
const VOLUME = 0.9;
const FADE_IN_MS = 250;
const FADE_OUT_MS = 1500;

export class BoardMusic {
  private audio: HTMLAudioElement;
  private fade: ReturnType<typeof setInterval> | null = null;
  playing = false;

  constructor() {
    this.audio = new Audio(SRC);
    this.audio.preload = "auto";
    this.audio.loop = true;
    this.audio.volume = 0;
  }

  /** Ramp volume to `target` over `ms`, then run `done`. */
  private ramp(target: number, ms: number, done?: () => void) {
    if (this.fade) clearInterval(this.fade);
    const from = this.audio.volume;
    const start = performance.now();
    this.fade = setInterval(() => {
      const k = Math.min(1, (performance.now() - start) / ms);
      this.audio.volume = Math.max(0, Math.min(1, from + (target - from) * k));
      if (k >= 1) {
        if (this.fade) clearInterval(this.fade);
        this.fade = null;
        done?.();
      }
    }, 30);
  }

  async start() {
    if (this.playing) return;
    this.playing = true;
    if (this.fade) clearInterval(this.fade);
    this.audio.currentTime = 0;
    this.audio.volume = 0;
    try {
      await this.audio.play();
      this.ramp(VOLUME, FADE_IN_MS);
    } catch {
      // Blocked (no user gesture yet) or failed to load: reflect that it isn't playing.
      this.playing = false;
    }
  }

  stop() {
    if (!this.playing) return;
    this.playing = false;
    this.ramp(0, FADE_OUT_MS, () => {
      if (!this.playing) {
        this.audio.pause();
        this.audio.currentTime = 0;
      }
    });
  }

  toggle() {
    return this.playing ? (this.stop(), false) : (this.start(), true);
  }
}
