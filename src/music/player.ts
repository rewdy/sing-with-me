import { Sequencer, WorkletSynthesizer } from "spessasynth_lib";
import worklet from "spessasynth_lib/dist/spessasynth_processor.min.js?url";
import type { Score, Settings } from "./score";

export class Player {
  private context: AudioContext | null = null;
  private synth: WorkletSynthesizer | null = null;
  private sequencer: Sequencer | null = null;
  private preparation: Promise<void> | null = null;
  private animationFrame = 0;
  private disposed = false;
  private readonly abort = new AbortController();
  private position = 0;
  playing = false;
  constructor(
    readonly score: Score,
    public settings: Settings,
    private changed: () => void,
  ) {}

  get time() {
    return this.playing && this.sequencer
      ? Math.min(this.score.duration, this.sequencer.currentTime)
      : this.position;
  }

  private async prepare() {
    if (this.preparation) return this.preparation;
    const context = (this.context = new AudioContext());
    context.addEventListener(
      "statechange",
      () => {
        if (!this.disposed && this.playing && context.state !== "running")
          this.pause();
      },
      { signal: this.abort.signal },
    );
    const resume = context.resume();
    this.preparation = (async () => {
      await resume;
      await context.audioWorklet.addModule(worklet);
      if (this.disposed) return;
      const synth = (this.synth = new WorkletSynthesizer(context));
      const response = await fetch(
        import.meta.env.BASE_URL + "soundfonts/GeneralUser-GS.sf2",
        { signal: this.abort.signal },
      );
      if (!response.ok)
        throw new Error("Piano sound bank could not be loaded.");
      const buffer = await response.arrayBuffer();
      if (this.disposed) return;
      await synth.soundBankManager.addSoundBank(buffer, "piano");
      await synth.isReady;
      if (this.disposed) return;
      synth.connect(context.destination);
      const seq = (this.sequencer = new Sequencer(synth));
      seq.autoNextSong = false;
      seq.loopCount = 0;
      seq.skipToFirstNoteOn = false;
      await new Promise<void>((resolve, reject) => {
        const timeout = window.setTimeout(
          () => reject(new Error("MIDI initialization timed out.")),
          15000,
        );
        this.abort.signal.addEventListener(
          "abort",
          () => {
            clearTimeout(timeout);
            reject(
              new DOMException(
                "Playback initialization cancelled",
                "AbortError",
              ),
            );
          },
          { once: true },
        );
        seq.eventHandler.addEvent("songChange", "ready", () => {
          clearTimeout(timeout);
          resolve();
        });
        seq.eventHandler.addEvent("midiError", "error", (error) => {
          clearTimeout(timeout);
          reject(error);
        });
        seq.loadNewSongList([{ binary: this.score.midi.slice(0) }]);
      });
      seq.pause();
      seq.eventHandler.addEvent("songEnded", "end", () => {
        if (this.playing) {
          this.position = this.score.duration;
          this.playing = false;
          cancelAnimationFrame(this.animationFrame);
          this.changed();
        }
      });
      this.applyMix();
      seq.playbackRate = this.settings.tempo;
    })();
    try {
      await this.preparation;
    } catch (error) {
      this.preparation = null;
      if (this.disposed) return;
      this.synth?.destroy();
      this.synth = null;
      this.sequencer = null;
      await context.close().catch(() => {});
      this.context = null;
      throw error;
    }
  }

  async play() {
    if (this.playing || this.disposed) return;
    await this.prepare();
    if (this.disposed || this.playing || !this.sequencer) return;
    await this.context?.resume();
    if (this.position >= this.score.duration) this.position = 0;
    this.sequencer.currentTime = this.position;
    this.applyMix();
    this.sequencer.play();
    this.playing = true;
    this.tick();
  }

  private tick = () => {
    this.changed();
    if (this.playing) this.animationFrame = requestAnimationFrame(this.tick);
  };

  pause() {
    this.position = this.time;
    this.playing = false;
    this.sequencer?.pause();
    this.synth?.stopAll(true);
    cancelAnimationFrame(this.animationFrame);
    this.changed();
  }

  seek(time: number) {
    this.position = Math.max(0, Math.min(this.score.duration, time));
    this.synth?.stopAll(true);
    if (this.sequencer) {
      this.sequencer.currentTime = this.position;
      this.applyMix();
    }
    this.changed();
  }

  jump(delta: number) {
    const occurrences = this.score.occurrences;
    const index = Math.max(
      0,
      Math.min(
        occurrences.length - 1,
        this.score.occurrenceAt(this.time) + Math.trunc(delta),
      ),
    );
    this.seek(occurrences[index].start);
  }

  seekMeasure(id: string) {
    const time = this.time;
    const best = this.score.occurrences
      .filter((o) => o.id === id)
      .sort(
        (a, b) =>
          Math.abs(a.start - time) - Math.abs(b.start - time) ||
          a.start - b.start,
      )[0];
    if (best) this.seek(best.start);
  }

  update(settings: Settings) {
    this.settings = settings;
    if (this.sequencer) this.sequencer.playbackRate = settings.tempo;
    this.applyMix();
    this.changed();
  }

  private applyMix() {
    if (!this.synth || !this.score.separable) return;
    const solo = Object.values(this.settings.mix).some((m) => m.solo);
    for (const voice of this.score.voices) {
      const mix = this.settings.mix[voice.id];
      if (!mix) continue;
      const channel = this.synth.midiChannels[voice.channel];
      channel?.setSystemParameter("isMuted", mix.mute || (solo && !mix.solo));
      channel?.lockController(7, false);
      this.synth.controllerChange(
        voice.channel,
        7,
        Math.round((mix.volume * 127) / 100),
      );
      channel?.lockController(7, true);
    }
  }

  dispose() {
    this.disposed = true;
    this.abort.abort();
    this.playing = false;
    cancelAnimationFrame(this.animationFrame);
    this.sequencer?.pause();
    this.synth?.destroy();
    void this.context?.close().catch(() => {});
    this.score.dispose();
  }
}
