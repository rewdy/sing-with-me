import "@mantine/core/styles.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import { theme, cssVariablesResolver } from "./theme";
import {
  PiMusicNotesFill,
  PiCaretRightFill,
  PiUploadSimpleFill,
  PiKeyboardFill,
  PiPlayFill,
  PiPauseFill,
  PiSkipBackFill,
  PiSkipForwardFill,
  PiArrowCounterClockwiseFill,
  PiSlidersHorizontalFill,
  PiMagnifyingGlassMinusFill,
  PiMagnifyingGlassPlusFill,
  PiMinusFill,
  PiPlusFill,
  PiXFill,
} from "react-icons/pi";
import "./style.css";
import {
  MantineProvider,
  Box,
  ActionIcon,
  Tooltip,
  Flex,
  Center,
  Divider,
  Transition,
  Title,
  Text,
  Button,
  Group,
  Stack,
  Paper,
  NumberInput,
  Slider,
  Checkbox,
  Alert,
  FileButton,
  Select,
  Popover,
  Kbd,
  Indicator,
  VisuallyHidden,
  SimpleGrid,
  UnstyledButton,
} from "@mantine/core";
import { createRoot } from "react-dom/client";
import { Provider, atom, useAtom } from "jotai";
import { Route } from "wouter";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Score, type Settings } from "./music/score";
import { Player } from "./music/player";
import { clear, restore, save, type SavedScore } from "./music/storage";

const settingsAtom = atom<Settings | null>(null);

const demoScores = [
  {
    title: "Amazing Grace",
    subtitle: "Traditional · SATB",
    file: "amazing-grace.musicxml",
  },
  {
    title: "Panis angelicus",
    subtitle: "Claudio Casciolini · 3 voices",
    file: "panis-angelicus.musicxml",
  },
  {
    title: "For the Love of Cheese",
    subtitle: "Sing with Me · Original SATB",
    file: "for-the-love-of-cheese.musicxml",
  },
];

function ValidationPage() {
  const [settings, setSettings] = useAtom(settingsAtom);
  const [session, setSession] = useState<Player | null>(null);
  const current = useRef<Player | null>(null);
  const record = useRef<SavedScore | null>(null);
  const generation = useRef(0);
  const [revision, refresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const [storageError, setStorageError] = useState("");
  const [saving, setSaving] = useState(false);
  const saveRevision = useRef(0);
  const [jump, setJump] = useState(1);
  const [partsOpen, setPartsOpen] = useState(false);
  const [tempoDraft, setTempoDraft] = useState<string | number | null>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const lastMeasure = useRef("");
  const repaint = () => refresh((n) => n + 1);

  async function load(
    name: string,
    bytes: ArrayBuffer,
    restored?: SavedScore,
    requestedRun?: number,
  ) {
    const run = requestedRun ?? ++generation.current;
    if (run !== generation.current) return;
    setBusy(true);
    setError("");
    let candidate: Score | null = null;
    try {
      const score = (candidate = await Score.load(name, bytes));
      if (run !== generation.current) {
        score.dispose();
        return;
      }
      const defaults = score.defaults();
      const nextSettings = restored
        ? {
            ...defaults,
            ...restored.settings,
            mix: { ...defaults.mix, ...restored.settings.mix },
          }
        : defaults;
      // Validate rendering before replacing the currently active session.
      score.render(
        sheet.current?.clientWidth || 900,
        nextSettings.visible,
        nextSettings.zoom,
      );
      const next = new Player(score, nextSettings, repaint);
      current.current?.dispose();
      current.current = next;
      setStarting(false);
      candidate = null;
      record.current = {
        version: 1,
        id: restored?.id || crypto.randomUUID(),
        name,
        bytes,
        settings: nextSettings,
      };
      lastMeasure.current = "";
      setPartsOpen(false);
      setTempoDraft(null);
      setSettings(nextSettings);
      setSession(next);
      if (!restored)
        persist(record.current, "Score could not be saved locally.");
    } catch (err) {
      candidate?.dispose();
      if (run === generation.current)
        setError(String(err instanceof Error ? err.message : err));
    } finally {
      if (run === generation.current) setBusy(false);
    }
  }

  useEffect(() => {
    const run = generation.current;
    void restore()
      .then((saved) => {
        if (!saved || generation.current !== run) return;
        if (saved.version !== 1 || !saved.settings) {
          setStorageError("Saved score is incompatible. Upload a new score.");
          return;
        }
        void load(saved.name, saved.bytes, saved);
      })
      .catch(() => setStorageError("Local score restoration is unavailable."));
    return () => {
      generation.current++;
      current.current?.dispose();
    };
  }, []);

  function persist(saved: SavedScore, failure: string) {
    const version = ++saveRevision.current;
    setSaving(true);
    void save(saved)
      .then(() => {
        if (version === saveRevision.current) setStorageError("");
      })
      .catch(() => {
        if (version === saveRevision.current) setStorageError(failure);
      })
      .finally(() => {
        if (version === saveRevision.current) setSaving(false);
      });
  }

  function update(next: Settings) {
    if (!current.current || !record.current) return;
    setSettings(next);
    current.current.update(next);
    record.current = { ...record.current, settings: next };
    persist(record.current, "Practice settings could not be saved locally.");
  }

  async function remove() {
    const run = ++generation.current;
    const version = ++saveRevision.current;
    setSaving(true);
    setBusy(true);
    current.current?.pause();
    try {
      await clear();
      if (version === saveRevision.current) setStorageError("");
    } catch {
      if (version === saveRevision.current)
        setStorageError("Saved score could not be cleared.");
    } finally {
      if (version === saveRevision.current) setSaving(false);
      if (run === generation.current) {
        current.current?.dispose();
        current.current = null;
        record.current = null;
        setSession(null);
        setStarting(false);
        setSettings(null);
        setBusy(false);
        setError("");
      }
    }
  }

  useEffect(() => {
    const container = sheet.current;
    if (!container || !session || !settings) return;
    const render = () => {
      try {
        container.innerHTML = session.score.render(
          container.clientWidth,
          settings.visible,
          settings.zoom,
        );
        lastMeasure.current = "";
        repaint();
      } catch (err) {
        setError(String(err));
      }
    };
    render();
    let width = container.clientWidth;
    const observer = new ResizeObserver(() => {
      if (container.clientWidth !== width) {
        width = container.clientWidth;
        render();
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [session, settings?.visible, settings?.zoom]);

  useEffect(() => {
    const container = sheet.current;
    if (!container || !session) return;
    container
      .querySelectorAll(".active-note, .active-measure")
      .forEach((element) =>
        element.classList.remove("active-note", "active-measure"),
      );
    const frame = session.score.frameAt(session.time);
    for (const id of frame.notes)
      container
        .querySelector("#" + CSS.escape(id))
        ?.classList.add("active-note");
    const measure = container.querySelector("#" + CSS.escape(frame.measure));
    measure?.classList.add("active-measure");
    if (measure && frame.measure !== lastMeasure.current) {
      lastMeasure.current = frame.measure;
      measure.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [session, revision]);

  async function loadDemo(file: string, folder = "demos") {
    const run = ++generation.current;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        import.meta.env.BASE_URL + folder + "/" + file,
      );
      if (!response.ok) throw new Error("The demo score could not be loaded.");
      await load(file, await response.arrayBuffer(), undefined, run);
    } catch {
      if (run === generation.current) {
        setError("The demo score could not be loaded. Please try again.");
        setBusy(false);
      }
    }
  }

  function upload(file: File | null) {
    if (!file) return;
    const run = ++generation.current;
    setBusy(true);
    void file
      .arrayBuffer()
      .then((bytes) => load(file.name, bytes, undefined, run))
      .catch(() => {
        if (run === generation.current) {
          setBusy(false);
          setError("Unable to read this file.");
        }
      });
  }

  const score = session?.score;
  const defaultMix = score?.defaults().mix;
  const mixModified = !!(
    score &&
    settings &&
    defaultMix &&
    score.voices.some((voice) => {
      const mix = settings.mix[voice.id];
      const original = defaultMix[voice.id];
      return (
        mix &&
        (mix.volume !== original.volume ||
          mix.mute !== original.mute ||
          mix.solo !== original.solo)
      );
    })
  );
  const partsModified =
    mixModified || (settings != null && settings.visible !== null);
  const occurrence = score?.occurrences[score.occurrenceAt(session?.time || 0)];
  const writtenBpm = score?.tempoAt(session?.time || 0) ?? 120;
  const bpm = Math.round(writtenBpm * (settings?.tempo ?? 1));
  function setBpm(value: number) {
    if (!settings || !Number.isFinite(value)) return;
    update({
      ...settings,
      tempo: Math.max(0.5, Math.min(1.5, value / writtenBpm)),
    });
  }
  function setZoom(value: number) {
    if (settings)
      update({ ...settings, zoom: Math.max(50, Math.min(150, value)) });
  }
  function togglePlayback() {
    if (!session || busy || starting) return;
    if (session.playing) session.pause();
    else {
      setStarting(true);
      void session
        .play()
        .catch((e) => {
          if (current.current === session) setError(String(e));
        })
        .finally(() => {
          if (current.current === session) setStarting(false);
        });
    }
  }

  function focusVoice(voiceId: string) {
    if (!score?.separable || !settings) return;
    update({
      ...settings,
      mix: Object.fromEntries(
        score.voices.map((voice) => [
          voice.id,
          { volume: voice.id === voiceId ? 85 : 60, mute: false, solo: false },
        ]),
      ),
    });
  }

  const handleShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (
      !session ||
      !settings ||
      busy ||
      event.defaultPrevented ||
      event.isComposing ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    )
      return;
    const target = event.target instanceof Element ? event.target : null;
    if (
      target?.closest(
        "input, textarea, select, [contenteditable]:not([contenteditable='false']), [role='slider'], [role='combobox'], [role='listbox'], [role='menu'], [role='option']",
      )
    )
      return;
    if (
      event.key === " " &&
      target?.closest("button:focus-visible, [role='button']:focus-visible")
    )
      return;
    switch (event.key.toLowerCase()) {
      case " ":
        if (!event.repeat) togglePlayback();
        break;
      case "arrowleft":
        session.jump(-jump);
        break;
      case "arrowright":
        session.jump(jump);
        break;
      case "arrowup":
        setBpm(bpm + 1);
        break;
      case "arrowdown":
        setBpm(bpm - 1);
        break;
      case "home":
        session.seek(0);
        break;
      case "m":
        if (!event.repeat) setPartsOpen((open) => !open);
        break;
      case "escape":
        if (!partsOpen) return;
        setPartsOpen(false);
        break;
      case "+":
      case "=":
        setZoom(settings.zoom + 10);
        break;
      case "-":
        setZoom(settings.zoom - 10);
        break;
      default:
        return;
    }
    event.preventDefault();
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleShortcut(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  return (
    <Flex direction="column" className="app-shell">
      <Group
        component="header"
        className="app-header"
        justify="space-between"
        px="lg"
        py="sm"
        bg="white"
        gap="sm"
      >
        <Group gap={10} wrap="nowrap">
          <Center bg="inkBlue.6" c="white" w={38} h={38}>
            <PiMusicNotesFill size={23} />
          </Center>
          <Text fw={700} size="lg" style={{ letterSpacing: "-0.06em" }}>
            sing with me
            <span style={{ color: "var(--mantine-color-accentRed-6)" }}>.</span>
          </Text>
        </Group>
        {session && settings && (
          <Group gap={6} wrap="nowrap" className="score-actions">
            <Group gap={2} wrap="nowrap">
              <Tooltip label="Zoom out">
                <ActionIcon
                  aria-label="Zoom out"
                  onClick={() => setZoom(settings.zoom - 10)}
                  disabled={settings.zoom <= 50}
                  color="dark"
                >
                  <PiMagnifyingGlassMinusFill size={20} />
                </ActionIcon>
              </Tooltip>
              <Tooltip label="Reset zoom">
                <Button
                  variant="subtle"
                  color="dark"
                  size="compact-sm"
                  onClick={() => setZoom(100)}
                  aria-label="Reset zoom"
                >
                  {settings.zoom}%
                </Button>
              </Tooltip>
              <Tooltip label="Zoom in">
                <ActionIcon
                  aria-label="Zoom in"
                  onClick={() => setZoom(settings.zoom + 10)}
                  disabled={settings.zoom >= 150}
                  color="dark"
                >
                  <PiMagnifyingGlassPlusFill size={20} />
                </ActionIcon>
              </Tooltip>
            </Group>
            <Popover position="bottom-end" withArrow shadow="md">
              <Popover.Target>
                <Tooltip label="Keyboard shortcuts">
                  <ActionIcon aria-label="Keyboard shortcuts" color="dark">
                    <PiKeyboardFill size={21} />
                  </ActionIcon>
                </Tooltip>
              </Popover.Target>
              <Popover.Dropdown>
                <Stack gap="xs">
                  <Text fw={600} size="sm">
                    Keyboard shortcuts
                  </Text>
                  {[
                    ["Space", "Play / pause"],
                    ["← / →", "Jump measures"],
                    ["↑ / ↓", "Adjust tempo"],
                    ["Home", "Restart"],
                    ["M", "Toggle parts"],
                    ["+ / –", "Zoom in / out"],
                    ["Esc", "Close parts"],
                  ].map(([key, action]) => (
                    <Group key={key} justify="space-between" gap="lg">
                      <Text size="xs">{action}</Text>
                      <Kbd>{key}</Kbd>
                    </Group>
                  ))}
                </Stack>
              </Popover.Dropdown>
            </Popover>
            <Divider orientation="vertical" mx={4} />
            <Text
              size="xs"
              fw={500}
              truncate
              maw={240}
              className="filename"
              title={record.current?.name}
            >
              {record.current?.name}
            </Text>
            <FileButton onChange={upload} accept=".musicxml,.xml,.mxl">
              {(props) => (
                <Tooltip label="Upload another score">
                  <ActionIcon
                    {...props}
                    aria-label="Upload another score"
                    loading={busy}
                    color="dark"
                  >
                    <PiUploadSimpleFill size={20} />
                  </ActionIcon>
                </Tooltip>
              )}
            </FileButton>
            <Tooltip label="Unload score">
              <ActionIcon
                aria-label="Unload score"
                disabled={busy}
                color="accentRed"
                onClick={() => void remove()}
              >
                <PiXFill size={19} />
              </ActionIcon>
            </Tooltip>
          </Group>
        )}
      </Group>
      {(error || storageError || saving) && (
        <Stack gap={4} px="lg" py={6}>
          {error && <Alert color="accentRed">{error}</Alert>}
          {storageError && <Alert color="yellow">{storageError}</Alert>}
          {saving && (
            <Text size="xs" c="dimmed" role="status">
              Saving local practice state…
            </Text>
          )}
        </Stack>
      )}
      {session && score && settings ? (
        <>
          <Flex className="practice-workspace" flex={1} gap={0}>
            <Box
              className="sheet"
              ref={sheet}
              flex={1}
              bg="white"
              onClick={(event) => {
                const measure = (event.target as Element).closest(".measure");
                if (measure?.id) session.seekMeasure(measure.id);
              }}
            />
            <Transition
              mounted={partsOpen}
              transition="slide-left"
              duration={180}
            >
              {(styles) => (
                <Paper
                  component="aside"
                  className="parts-panel"
                  style={styles}
                  p="lg"
                  bg="white"
                  aria-label="Voice mixer"
                >
                  <Group justify="space-between" mb="lg">
                    <Title order={2}>Parts</Title>
                    <Tooltip label="Close parts">
                      <ActionIcon
                        aria-label="Close parts"
                        color="dark"
                        onClick={() => setPartsOpen(false)}
                      >
                        <PiXFill size={19} />
                      </ActionIcon>
                    </Tooltip>
                  </Group>
                  <Group justify="space-between" mb="xs">
                    <Text size="xs" fw={600} c="dimmed">
                      Voice mixer
                    </Text>
                    <Button
                      size="compact-xs"
                      variant="subtle"
                      disabled={!score.separable || !mixModified}
                      onClick={() =>
                        update({ ...settings, mix: score.defaults().mix })
                      }
                    >
                      Reset mix
                    </Button>
                  </Group>
                  {!score.separable && (
                    <Text size="sm" c="dimmed">
                      Independent voices could not be reliably identified for
                      this score.
                    </Text>
                  )}
                  <Stack gap="md">
                    {score.voices.map((voice) => {
                      const mix = settings.mix[voice.id];
                      if (!mix) return null;
                      const setMix = (patch: Partial<typeof mix>) =>
                        update({
                          ...settings,
                          mix: {
                            ...settings.mix,
                            [voice.id]: { ...mix, ...patch },
                          },
                        });
                      return (
                        <Box key={voice.id}>
                          <Group justify="space-between" mb="xs">
                            <Text fw={600} size="sm">
                              {voice.label}
                            </Text>
                            <Text size="xs" c="dimmed">
                              {mix.volume}%
                            </Text>
                          </Group>
                          <Slider
                            thumbLabel={voice.label + " volume"}
                            value={mix.volume}
                            onChange={(volume) => setMix({ volume })}
                            disabled={!score.separable}
                          />
                          <Group mt="sm" gap="lg">
                            <Checkbox
                              label="Mute"
                              color="accentRed"
                              checked={mix.mute}
                              disabled={!score.separable}
                              onChange={(e) =>
                                setMix({ mute: e.currentTarget.checked })
                              }
                            />
                            <Checkbox
                              label="Solo"
                              checked={mix.solo}
                              disabled={!score.separable}
                              onChange={(e) =>
                                setMix({ solo: e.currentTarget.checked })
                              }
                            />
                            <Tooltip label="Emphasize this voice and hear the other parts softly">
                              <Button
                                size="compact-xs"
                                variant={
                                  mix.volume === 85 &&
                                  !mix.mute &&
                                  !mix.solo &&
                                  score.voices.every(
                                    (other) =>
                                      other.id === voice.id ||
                                      (settings.mix[other.id]?.volume === 60 &&
                                        !settings.mix[other.id]?.mute &&
                                        !settings.mix[other.id]?.solo),
                                  )
                                    ? "filled"
                                    : "light"
                                }
                                aria-label={`Focus ${voice.label}`}
                                disabled={!score.separable}
                                onClick={() => focusVoice(voice.id)}
                              >
                                Focus
                              </Button>
                            </Tooltip>
                          </Group>
                          <Divider mt="md" />
                        </Box>
                      );
                    })}
                    <Select
                      label="Visible notation"
                      description={
                        score.separable && !score.filterable
                          ? "Notation cannot be safely separated in this score."
                          : undefined
                      }
                      data={[
                        { value: "all", label: "Full score" },
                        ...score.voices.map((v) => ({
                          value: v.id,
                          label: v.label,
                        })),
                      ]}
                      value={settings.visible?.[0] || "all"}
                      disabled={!score.filterable}
                      onChange={(id) =>
                        update({
                          ...settings,
                          visible: id && id !== "all" ? [id] : null,
                        })
                      }
                    />
                  </Stack>
                </Paper>
              )}
            </Transition>
          </Flex>
          <Paper
            component="footer"
            className="transport"
            bg="white"
            px="lg"
            py="sm"
          >
            <Group
              className="transport-content"
              justify="space-between"
              gap="md"
              wrap="nowrap"
            >
              <Group className="transport-playback" wrap="nowrap" gap={8}>
                <Button
                  size="lg"
                  loading={starting}
                  leftSection={
                    session.playing ? (
                      <PiPauseFill size={21} />
                    ) : (
                      <PiPlayFill size={21} />
                    )
                  }
                  onClick={togglePlayback}
                >
                  {session.playing ? "Pause" : "Play"}
                </Button>
                <Tooltip label="Restart">
                  <ActionIcon
                    size="lg"
                    color="dark"
                    aria-label="Restart"
                    onClick={() => session.seek(0)}
                  >
                    <PiArrowCounterClockwiseFill size={21} />
                  </ActionIcon>
                </Tooltip>
                <Divider orientation="vertical" mx={2} />
                <Tooltip label={`Back ${jump} measure${jump === 1 ? "" : "s"}`}>
                  <ActionIcon
                    size="lg"
                    color="dark"
                    aria-label="Back"
                    onClick={() => session.jump(-jump)}
                  >
                    <PiSkipBackFill size={24} />
                  </ActionIcon>
                </Tooltip>
                <Tooltip label="Jump measures">
                  <NumberInput
                    aria-label="Jump measures"
                    min={1}
                    max={999}
                    value={jump}
                    onChange={(v) =>
                      setJump(Math.max(1, Math.trunc(Number(v) || 1)))
                    }
                    size="xs"
                    w={55}
                    hideControls
                  />
                </Tooltip>
                <Tooltip
                  label={`Forward ${jump} measure${jump === 1 ? "" : "s"}`}
                >
                  <ActionIcon
                    size="lg"
                    color="dark"
                    aria-label="Forward"
                    onClick={() => session.jump(jump)}
                  >
                    <PiSkipForwardFill size={24} />
                  </ActionIcon>
                </Tooltip>
              </Group>
              <Stack
                className="transport-position"
                gap={0}
                align="center"
                aria-label={`Measure ${occurrence?.label} · ${session.time.toFixed(1)}s`}
              >
                <Text fw={600} size="sm">
                  Measure {occurrence?.label}
                </Text>
                <Text size="xs" c="dimmed" className="playback-time">
                  {session.time.toFixed(1)}s
                </Text>
              </Stack>
              <Group className="transport-settings" gap="sm" wrap="nowrap">
                <Indicator
                  color="amber.6"
                  size={10}
                  offset={8}
                  withBorder
                  disabled={!partsModified}
                >
                  <Button
                    leftSection={<PiSlidersHorizontalFill size={19} />}
                    variant={partsOpen ? "filled" : "default"}
                    onClick={() => setPartsOpen(!partsOpen)}
                    aria-expanded={partsOpen}
                    aria-describedby={
                      partsModified ? "parts-modified" : undefined
                    }
                  >
                    Parts
                  </Button>
                  {partsModified && (
                    <VisuallyHidden id="parts-modified">
                      Parts settings modified
                    </VisuallyHidden>
                  )}
                </Indicator>
                <Divider orientation="vertical" />
                <Group wrap="nowrap" gap={2}>
                  <Tooltip label="Slower">
                    <ActionIcon
                      aria-label="Decrease tempo"
                      color="dark"
                      disabled={settings.tempo <= 0.5}
                      onClick={() => setBpm(bpm - 1)}
                    >
                      <PiMinusFill size={18} />
                    </ActionIcon>
                  </Tooltip>
                  <Stack gap={0} align="center">
                    <NumberInput
                      aria-label="Tempo BPM"
                      value={tempoDraft ?? bpm}
                      min={Math.round(writtenBpm * 0.5)}
                      max={Math.round(writtenBpm * 1.5)}
                      clampBehavior="none"
                      onFocus={() => setTempoDraft(bpm)}
                      onChange={setTempoDraft}
                      onBlur={() => {
                        if (tempoDraft !== null && tempoDraft !== "")
                          setBpm(Number(tempoDraft));
                        setTempoDraft(null);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") event.currentTarget.blur();
                      }}
                      hideControls
                      size="sm"
                      w={70}
                      className="bpm-input"
                    />
                    <Tooltip label="Reset to written tempo">
                      <Button
                        variant="subtle"
                        color="dark"
                        size="compact-xs"
                        onClick={() => setBpm(writtenBpm)}
                        aria-label="Reset tempo"
                      >
                        BPM
                      </Button>
                    </Tooltip>
                  </Stack>
                  <Tooltip label="Faster">
                    <ActionIcon
                      aria-label="Increase tempo"
                      color="dark"
                      disabled={settings.tempo >= 1.5}
                      onClick={() => setBpm(bpm + 1)}
                    >
                      <PiPlusFill size={18} />
                    </ActionIcon>
                  </Tooltip>
                </Group>
              </Group>
            </Group>
          </Paper>
        </>
      ) : (
        <Center flex={1} p={{ base: "md", sm: "xl" }} className="empty-state">
          <Stack w="100%" maw={860} gap="sm" align="center">
            <Paper
              w="100%"
              bg="inkBlue.6"
              c="white"
              p={{ base: 32, sm: 56 }}
              className="upload-card"
            >
              <Stack align="center" gap="lg">
                <PiMusicNotesFill size={48} />
                <Title
                  order={1}
                  ta="center"
                  c="white"
                  style={{ letterSpacing: "-0.055em" }}
                >
                  Sing with your
                  <br />
                  sheet music.
                </Title>
                <Text ta="center" size="sm" maw={340}>
                  Upload a MusicXML or MXL score to begin.
                </Text>
                <FileButton onChange={upload} accept=".musicxml,.xml,.mxl">
                  {(props) => (
                    <Button
                      {...props}
                      size="xl"
                      color="white"
                      variant="white"
                      c="inkBlue.7"
                      w="100%"
                      maw={340}
                      loading={busy}
                      leftSection={<PiUploadSimpleFill size={24} />}
                    >
                      Load sheet music
                    </Button>
                  )}
                </FileButton>
                <Text size="xs" c="white" opacity={0.8}>
                  .musicxml · .xml · .mxl
                </Text>
              </Stack>
            </Paper>
            <Stack w="100%" gap="xs" mt="sm">
              <Text fw={600} size="sm">
                Try a demo score
              </Text>
              <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="xs">
                {demoScores.map((demo) => (
                  <UnstyledButton
                    key={demo.file}
                    aria-label={`Load ${demo.title}`}
                    disabled={busy}
                    onClick={() => void loadDemo(demo.file)}
                    style={{ width: "100%" }}
                  >
                    <Paper withBorder p="sm" h="100%">
                      <Group justify="space-between" wrap="nowrap" gap="xs">
                        <Stack gap={4}>
                          <Text fw={600} size="sm">
                            {demo.title}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {demo.subtitle}
                          </Text>
                        </Stack>
                        <PiCaretRightFill
                          color="var(--mantine-color-inkBlue-6)"
                          size={16}
                        />
                      </Group>
                    </Paper>
                  </UnstyledButton>
                ))}
              </SimpleGrid>
            </Stack>
            {import.meta.env.DEV && (
              <Button
                variant="subtle"
                size="xs"
                color="gray"
                disabled={busy}
                onClick={() => void loadDemo("satb.musicxml", "fixtures")}
              >
                Load test score
              </Button>
            )}
          </Stack>
        </Center>
      )}
    </Flex>
  );
}

createRoot(document.getElementById("root")!).render(
  <Provider>
    <MantineProvider theme={theme} cssVariablesResolver={cssVariablesResolver}>
      <Route path="/">
        <ValidationPage />
      </Route>
    </MantineProvider>
  </Provider>,
);
