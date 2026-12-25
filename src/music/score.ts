import { unzipSync, strFromU8 } from "fflate";
import createVerovioModule from "verovio/wasm";
import { VerovioToolkit } from "verovio/esm";
import { MIDIBuilder } from "spessasynth_core";
import DOMPurify from "dompurify";

export type Voice = { id: string; label: string; channel: number };
export type Mix = Record<
  string,
  { volume: number; mute: boolean; solo: boolean }
>;
export type Settings = {
  tempo: number;
  zoom: number;
  mix: Mix;
  visible: string[] | null;
};
export type Frame = { time: number; notes: string[]; measure: string };
export type Occurrence = { id: string; label: string; start: number };
const xml = new DOMParser();
const serializer = new XMLSerializer();
const modulePromise = createVerovioModule();
const channels = Array.from({ length: 16 }, (_, i) => i).filter((i) => i !== 9);
const elements = (parent: ParentNode, selector: string) =>
  Array.from(parent.querySelectorAll(selector));
const text = (parent: ParentNode, selector: string) =>
  parent.querySelector(selector)?.textContent?.trim() || "";
const safePath = (path: string) =>
  !!path &&
  !path.startsWith("/") &&
  !path.includes("\\") &&
  !path.split("/").includes("..");

function parse(input: string): Document {
  const document = xml.parseFromString(input, "application/xml");
  if (document.querySelector("parsererror"))
    throw new Error("Invalid MusicXML document.");
  return document;
}

export function decode(name: string, bytes: ArrayBuffer): Document {
  let source: string;
  if (bytes.byteLength > 40_000_000)
    throw new Error("Score file is too large.");
  if (/\.mxl$/i.test(name)) {
    let expandedSize = 0;
    const files = unzipSync(new Uint8Array(bytes), {
      filter: (file) => {
        if (!safePath(file.name)) throw new Error("Unsafe archive path.");
        expandedSize += file.originalSize;
        if (expandedSize > 40_000_000)
          throw new Error("Score archive is too large.");
        return true;
      },
    });
    if (!files["META-INF/container.xml"])
      throw new Error("MXL container manifest is missing.");
    const manifest = parse(strFromU8(files["META-INF/container.xml"]));
    const path =
      manifest.querySelector("rootfile")?.getAttribute("full-path") || "";
    if (!safePath(path) || !files[path])
      throw new Error("MXL score is missing.");
    source = strFromU8(files[path]);
  } else if (/\.(musicxml|xml)$/i.test(name)) {
    source = new TextDecoder().decode(bytes);
  } else throw new Error("Choose a MusicXML or MXL file.");
  if (/<!ENTITY/i.test(source))
    throw new Error("External XML entities are unsupported.");
  const doc = parse(source.replace(/<!DOCTYPE[^>]*>/gi, ""));
  if (
    !["score-partwise", "score-timewise"].includes(
      doc.documentElement.localName,
    )
  )
    throw new Error("This file is not a MusicXML score.");
  if (doc.documentElement.localName === "score-timewise") {
    const root = doc.createElement("score-partwise");
    root.setAttribute(
      "version",
      doc.documentElement.getAttribute("version") || "4.0",
    );
    const parts = new Map<string, Element>();
    for (const child of Array.from(doc.documentElement.children)) {
      if (child.localName !== "measure") {
        root.append(child.cloneNode(true));
        continue;
      }
      for (const entry of Array.from(child.children)) {
        const id = entry.getAttribute("id") || "";
        let part = parts.get(id);
        if (!part) {
          part = doc.createElement("part");
          part.setAttribute("id", id);
          parts.set(id, part);
          root.append(part);
        }
        const measure = doc.createElement("measure");
        for (const attr of Array.from(child.attributes))
          measure.setAttribute(attr.name, attr.value);
        for (const item of Array.from(entry.children))
          measure.append(item.cloneNode(true));
        part.append(measure);
      }
    }
    doc.replaceChild(root, doc.documentElement);
  }
  if (!doc.querySelector("part > measure > note"))
    throw new Error("Score has no notes.");
  return doc;
}

export function indexScore(doc: Document) {
  const voices: Voice[] = [];
  const ownership = new Map<string, string>();
  const labels = new Map<string, string>();
  let ambiguous = false;
  let noteIndex = 0;
  const parts = elements(doc, "score-partwise > part");
  for (const [partIndex, part] of parts.entries()) {
    const partId = part.getAttribute("id") || String(partIndex);
    const partLabel = elements(doc, "score-part").find(
      (p) => p.getAttribute("id") === partId,
    );
    const label = partLabel ? text(partLabel, "part-name") || partId : partId;
    const notes = elements(part, "measure > note");
    const voiceIds = new Set(
      notes
        .filter((n) => !n.querySelector("rest"))
        .map((n) => text(n, "voice") || ""),
    );
    if (voiceIds.has("") && (voiceIds.size > 1 || part.querySelector("backup")))
      ambiguous = true;
    // A staff with explicit voice IDs can cross staves without splitting the line.
    const keys = new Map<string, Voice>();
    for (const [measureIndex, measure] of elements(part, "measure").entries()) {
      const mid = "swm-m-" + measureIndex;
      measure.setAttribute(
        "id",
        partIndex === 0 ? mid : mid + "-p" + partIndex,
      );
      labels.set(
        mid,
        measure.getAttribute("number") || String(measureIndex + 1),
      );
      for (const note of elements(measure, ":scope > note")) {
        const key = text(note, "voice") || "1";
        const id = "swm-n-" + noteIndex++;
        note.setAttribute("id", id);
        let voice = keys.get(key);
        if (!voice) {
          voice = {
            id: partId + ":" + key,
            label: voiceIds.size > 1 ? label + " · Voice " + key : label,
            channel: channels[voices.length] ?? 0,
          };
          keys.set(key, voice);
          voices.push(voice);
        }
        ownership.set(id, voice.id);
      }
    }
  }
  if (voices.length > channels.length) ambiguous = true;
  // MusicXML sound directions set playback tempo; supply an initial default if absent.
  const first = parts[0]?.querySelector("measure");
  if (first && !first.querySelector("sound[tempo], metronome")) {
    const direction = doc.createElement("direction");
    const sound = doc.createElement("sound");
    sound.setAttribute("tempo", "120");
    direction.append(sound);
    const firstNote = first.querySelector("note");
    first.insertBefore(direction, firstNote);
  }
  return { voices, ownership, labels, ambiguous };
}

export class Score {
  readonly toolkit: VerovioToolkit;
  readonly voices: Voice[];
  readonly ownership: Map<string, string>;
  readonly frames: Frame[];
  private readonly tempos: { time: number; bpm: number }[];
  readonly occurrences: Occurrence[];
  readonly duration: number;
  readonly midi: ArrayBuffer;
  readonly separable: boolean;
  readonly filterable: boolean;
  private readonly layerVoices = new Map<string, string>();
  readonly source: string;
  private projection: VerovioToolkit | null = null;

  private constructor(
    toolkit: VerovioToolkit,
    doc: Document,
    index: ReturnType<typeof indexScore>,
  ) {
    this.toolkit = toolkit;
    this.source = serializer.serializeToString(doc);
    this.voices = index.voices;
    this.ownership = index.ownership;
    const map = toolkit.renderToTimemap({
      includeMeasures: true,
      includeRests: true,
    });
    this.tempos = [
      { time: 0, bpm: 120 },
      ...map.flatMap((event) =>
        event.tempo ? [{ time: event.tstamp / 1000, bpm: event.tempo }] : [],
      ),
    ];
    const active = new Set<string>();
    let measure = "";
    const writtenId = (id: string) => toolkit.getNotatedIdForElement(id) || id;
    this.occurrences = [];
    this.frames = map.map((event) => {
      if (event.measureOn) {
        measure = writtenId(event.measureOn);
        this.occurrences.push({
          id: measure,
          label: index.labels.get(measure) || measure,
          start: event.tstamp / 1000,
        });
      }
      for (const id of [...(event.off || []), ...(event.restsOff || [])])
        active.delete(id);
      for (const id of [...(event.on || []), ...(event.restsOn || [])])
        active.add(id);
      return {
        time: event.tstamp / 1000,
        notes: [...active].map(writtenId),
        measure,
      };
    });
    const converted = toolkit.renderToMIDIJson();
    this.separable =
      !index.ambiguous &&
      converted.tracks.every((track) =>
        track.notes.every(
          (note) => note.id && index.ownership.has(writtenId(note.id)),
        ),
      );
    const normalized = parse(toolkit.getMEI());
    let consistentLayers = true;
    for (const layer of elements(normalized, "layer")) {
      const key = this.layerKey(layer);
      const ids = new Set(
        elements(layer, "note, rest, mRest")
          .map((note) => this.ownership.get(note.getAttribute("xml:id") || ""))
          .filter((id): id is string => !!id),
      );
      for (const voiceId of ids) {
        const previous = this.layerVoices.get(key);
        if (previous && previous !== voiceId) consistentLayers = false;
        this.layerVoices.set(key, voiceId);
      }
    }
    this.filterable =
      this.separable &&
      consistentLayers &&
      this.voices.every((voice) =>
        [...this.layerVoices.values()].includes(voice.id),
      );
    const builder = new MIDIBuilder({
      format: 1,
      timeDivision: converted.header.ppq,
      initialTempo: 120,
    });
    for (const tempo of converted.header.tempos)
      builder.setTempo(tempo.ticks, tempo.bpm);
    const voiceById = new Map(this.voices.map((voice) => [voice.id, voice]));
    const count = this.separable ? this.voices.length : converted.tracks.length;
    for (let i = 0; i < count; i++) {
      builder.addTrack(
        this.separable ? this.voices[i].label : "Part " + (i + 1),
      );
      builder.programChange(
        0,
        i + 1,
        this.separable ? this.voices[i].channel : channels[i % channels.length],
        0,
      );
    }
    for (const [trackIndex, track] of converted.tracks.entries()) {
      for (const note of track.notes) {
        const voice = this.separable
          ? voiceById.get(index.ownership.get(writtenId(note.id!))!)!
          : undefined;
        const channel = voice
          ? voice.channel
          : channels[trackIndex % channels.length];
        const trackNumber = voice
          ? this.voices.indexOf(voice) + 1
          : trackIndex + 1;
        builder.noteOn(
          note.ticks,
          trackNumber,
          channel,
          note.midi,
          Math.max(1, Math.round(note.velocity * 127)),
        );
        builder.noteOff(
          note.ticks + Math.max(1, note.durationTicks),
          trackNumber,
          channel,
          note.midi,
        );
      }
    }
    const lastTick = Math.max(
      0,
      ...converted.tracks.map((t) => t.endOfTrackTicks || 0),
      ...map.map((e) => Math.round((e.qstamp || 0) * converted.header.ppq)),
    );
    builder.controllerChange(lastTick, 1, 0, 1, 0);
    builder.flush();
    this.midi = builder.writeMIDI();
    this.duration = Math.max(this.frames.at(-1)?.time || 0, builder.duration);
    if (!this.occurrences.length || !this.frames.length)
      throw new Error("No playable score timeline was generated.");
  }

  static async load(name: string, bytes: ArrayBuffer) {
    const doc = decode(name, bytes);
    const index = indexScore(doc);
    const toolkit = new VerovioToolkit(await modulePromise);
    try {
      toolkit.setOptions({
        xmlIdChecksum: true,
        adjustPageHeight: true,
        footer: "none",
        midiNoCue: true,
      });
      if (!toolkit.loadData(serializer.serializeToString(doc)))
        throw new Error("The score could not be engraved.");
      const score = new Score(toolkit, doc, index);
      score.setModule(await modulePromise);
      return score;
    } catch (error) {
      toolkit.destroy();
      throw error;
    }
  }

  defaults(): Settings {
    return {
      tempo: 1,
      zoom: 100,
      mix: Object.fromEntries(
        this.voices.map((voice) => [
          voice.id,
          { volume: 85, mute: false, solo: false },
        ]),
      ),
      visible: null,
    };
  }

  render(width: number, visible: string[] | null, zoom = 100) {
    this.projection?.destroy();
    this.projection = null;
    let renderer = this.toolkit;
    if (visible && this.filterable) {
      const doc = parse(this.toolkit.getMEI());
      for (const layer of elements(doc, "layer")) {
        const owner = this.layerVoices.get(this.layerKey(layer));
        if (owner && !visible.includes(owner)) layer.remove();
      }
      const activeStaff = new Set(
        elements(doc, "staff")
          .filter((staff) => staff.querySelector("layer"))
          .map((staff) => staff.getAttribute("n")),
      );
      for (const staff of elements(doc, "staff, staffDef"))
        if (!activeStaff.has(staff.getAttribute("n"))) staff.remove();
      this.projection = new VerovioToolkit(this.toolkitModule!);
      this.projection.loadData(serializer.serializeToString(doc));
      renderer = this.projection;
    }
    const scale = (50 * zoom) / 100;
    renderer.setOptions({
      pageWidth: Math.max(250, Math.floor((width * 100) / scale)),
      pageHeight: Math.max(900, Math.floor((900 * 100) / scale)),
      scale,
      adjustPageHeight: true,
      footer: "none",
      expandNever: true,
    });
    renderer.redoLayout();
    return Array.from({ length: renderer.getPageCount() }, (_, i) =>
      DOMPurify.sanitize(renderer.renderToSVG(i + 1), {
        USE_PROFILES: { svg: true, svgFilters: true },
        ADD_TAGS: ["use"],
        ADD_ATTR: ["xlink:href"],
      }),
    ).join("");
  }
  private layerKey(layer: Element) {
    return (
      (layer.closest("staff")?.getAttribute("n") || "") +
      ":" +
      (layer.getAttribute("n") || "1")
    );
  }

  private toolkitModule: Awaited<typeof modulePromise> | undefined;
  setModule(module: Awaited<typeof modulePromise>) {
    this.toolkitModule = module;
  }
  tempoAt(time: number) {
    return this.tempos[this.indexAt(this.tempos, time, (t) => t.time)].bpm;
  }
  frameAt(time: number) {
    return this.frames[this.indexAt(this.frames, time, (f) => f.time)];
  }
  occurrenceAt(time: number) {
    return this.indexAt(this.occurrences, time, (o) => o.start);
  }
  private indexAt<T>(items: T[], time: number, getTime: (item: T) => number) {
    let low = 0,
      high = items.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (getTime(items[middle]) <= time) low = middle + 1;
      else high = middle;
    }
    return Math.max(0, low - 1);
  }
  dispose() {
    this.projection?.destroy();
    this.toolkit.destroy();
  }
}
