// Background music: one bundled loop per part of the game (title/pick, stage, boss, shop).
// The loops live in public/audio and are made by scripts/audio/generate.mjs. Playback goes
// through the same Web Audio context as the sound effects, so the volume slider works on every
// platform (an <audio> element's volume is read-only on iOS) and the loops can crossfade.
//
// Everything here fails quietly: a missing file, a blocked context or a decode error just leaves
// the game without music. Browsers only allow audio after a tap, so `unlockMusic` runs at the
// start of every click, like `unlockAudio`.

import type { Game } from "../../state/game";
import { BOSS_STAGE_INDEX } from "../../data/stages/rounds";
import { getAudioContext, unlockAudio } from "./sound";

export type MusicTrack = "title" | "stage" | "boss" | "shop";

// the player's choices, kept under their own keys so abandoning a run keeps them
export const MUSIC_MUTED_KEY = "wizard-tower:music-muted";
export const MUSIC_VOLUME_KEY = "wizard-tower:music-volume";
export const DEFAULT_MUSIC_VOLUME = 0.4;

const TRACK_URLS: Record<MusicTrack, string> = {
  title: "audio/title.m4a",
  stage: "audio/stage.m4a",
  boss: "audio/boss.m4a",
  shop: "audio/shop.m4a",
};

// how long a track takes to fade in or out when the screen changes
const FADE_SECONDS = 0.6;

type ActiveTrack = {
  track: MusicTrack,
  source: AudioBufferSourceNode,
  gain: GainNode,
};

const buffers = new Map<MusicTrack, Promise<AudioBuffer | null>>();
let active: ActiveTrack | null = null;
let wanted: MusicTrack | null = null;
let unlocked = false;
let switchToken = 0;
let muted = readMuted();
let volume = readVolume();

function readMuted(): boolean {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(MUSIC_MUTED_KEY) === "1";
  } catch {
    return false;
  }
}

function readVolume(): number {
  try {
    if (typeof localStorage === "undefined") {
      return DEFAULT_MUSIC_VOLUME;
    }

    const stored = localStorage.getItem(MUSIC_VOLUME_KEY);

    if (stored === null) {
      return DEFAULT_MUSIC_VOLUME;
    }

    const value = Number(stored);

    return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : DEFAULT_MUSIC_VOLUME;
  } catch {
    return DEFAULT_MUSIC_VOLUME;
  }
}

export function isMusicMuted(): boolean {
  return muted;
}

// switches the music on or off and remembers the choice; returns whether it is now muted
export function toggleMusicMuted(): boolean {
  muted = !muted;

  try {
    localStorage.setItem(MUSIC_MUTED_KEY, muted ? "1" : "0");
  } catch {
    // storage is missing or blocked: the choice only lasts until the page is closed
  }

  if (muted) {
    switchToken += 1;
    stopActive();
  } else {
    apply();
  }

  return muted;
}

// the music volume, from 0 (silent) to 1 (as loud as the loops are mixed)
export function getMusicVolume(): number {
  return volume;
}

export function setMusicVolume(value: number): void {
  if (!Number.isFinite(value)) {
    return;
  }

  volume = Math.min(1, Math.max(0, value));

  try {
    localStorage.setItem(MUSIC_VOLUME_KEY, String(volume));
  } catch {
    // storage is missing or blocked: the volume lasts until the page is closed
  }

  // change a playing track without restarting it
  if (active !== null) {
    const context = getAudioContext();
    const now = context?.currentTime ?? 0;

    active.gain.gain.cancelScheduledValues(now);
    active.gain.gain.setTargetAtTime(muted ? 0 : volume, now, 0.05);
  }
}

// the loop for the screen that is showing. The boss stage gets its own, tenser loop.
export function musicTrackFor(game: Game): MusicTrack {
  if (game.phase === "pick" || game.phase === "lost") {
    return "title";
  }

  if (game.phase === "shop") {
    return "shop";
  }

  return game.stageIndex === BOSS_STAGE_INDEX ? "boss" : "stage";
}

// Call it from a tap, like unlockAudio. It starts the loop that is already wanted, if any.
export function unlockMusic(): void {
  unlocked = true;
  unlockAudio();
  apply();
}

// the screen asks for its loop on every render; a change crossfades to the new one
export function setMusicTrack(track: MusicTrack): void {
  if (wanted === track) {
    return;
  }

  wanted = track;
  apply();
}

function apply(): void {
  if (!unlocked) {
    return;
  }

  const token = ++switchToken;
  const track = muted ? null : wanted;

  if (track === null) {
    stopActive();
    return;
  }

  if (active !== null && active.track === track) {
    return;
  }

  void start(track, token);
}

function loadTrack(track: MusicTrack): Promise<AudioBuffer | null> {
  const cached = buffers.get(track);

  if (cached !== undefined) {
    return cached;
  }

  const context = getAudioContext();
  const pending =
    context === null
      ? Promise.resolve(null)
      : fetch(TRACK_URLS[track])
          .then((response) => (response.ok ? response.arrayBuffer() : null))
          .then((data) => (data === null ? null : context.decodeAudioData(data)))
          .catch(() => null);

  buffers.set(track, pending);

  // a failure is not kept, so a later tap or screen change tries the file again
  void pending.then((buffer) => {
    if (buffer === null) {
      buffers.delete(track);
    }
  });

  return pending;
}

async function start(track: MusicTrack, token: number): Promise<void> {
  const context = getAudioContext();
  const buffer = await loadTrack(track);

  if (
    context === null ||
    buffer === null ||
    token !== switchToken ||
    muted ||
    !unlocked
  ) {
    return;
  }

  if (context.state === "suspended") {
    void context.resume().catch(() => {
      // the browser refused: music stays silent until a later tap works
    });
  }

  // the old loop fades out while the new one fades in
  stopActive();

  const gain = context.createGain();
  const source = context.createBufferSource();
  const now = context.currentTime;

  source.buffer = buffer;
  source.loop = true;
  source.connect(gain);
  gain.connect(context.destination);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + FADE_SECONDS);
  source.start(now);

  active = { track, source, gain };
}

function stopActive(): void {
  if (active === null) {
    return;
  }

  const context = getAudioContext();
  const now = context?.currentTime ?? 0;

  active.gain.gain.cancelScheduledValues(now);
  active.gain.gain.setValueAtTime(active.gain.gain.value, now);
  active.gain.gain.linearRampToValueAtTime(0.0001, now + FADE_SECONDS);

  try {
    active.source.stop(now + FADE_SECONDS + 0.05);
  } catch {
    // the source may already be stopped
  }

  active = null;
}
