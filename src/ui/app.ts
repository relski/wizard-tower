import {
  assignModifier,
  buy,
  finalize,
  getGame,
  nextStage,
  pick,
  reroll,
  restart,
  subscribe,
} from "../state/game";
import type { CastReport, Game } from "../state/game";
import { playCast } from "./animation/cast-playback";
import type { CastPlayback } from "./animation/cast-playback";
import { castTimeline, drainDamage } from "./animation/cast-timeline";
import type { DrainFrame } from "./animation/cast-timeline";
import { handKey } from "./animation/deal";
import {
  musicTrackFor,
  setMusicTrack,
  setMusicVolume,
  toggleMusicMuted,
  unlockMusic,
} from "./audio/music";
import { playSound, toggleMuted } from "./audio/sound";
import { hpLabel } from "./components/enemy-panel";
import { REROLL_LIMIT, startingDecksPopup } from "./components/start-popup";
import { DEFAULT_TAB, isTabName } from "./components/tab-section";
import type { TabName } from "./components/tab-section";
import { enableModifierDrag } from "./drag";
import { pickScreen } from "./screens/pick-screen";
import { DEFAULT_SHOP_TAB, isShopTab, shopScreen } from "./screens/shop-screen";
import type { ShopTab } from "./screens/shop-screen";
import { stageScreen } from "./screens/stage-screen";
import { getTheme, isTheme, setTheme } from "./theme";
import type { CastView, UiState } from "./ui-state";

// Mounts the UI: renders the current screen, and turns clicks into store calls.
// The screens are in ui/screens and their panels in ui/components; this file keeps the
// UI-only state (see ui-state.ts) and the cast animation's playback.

function view(game: Game, ui: UiState): string {
  let screen: string;

  if (game.stage === null) {
    screen = pickScreen(game, ui);
  } else if (game.phase === "shop") {
    screen = shopScreen(game, ui);
  } else {
    screen = stageScreen(game, game.stage, ui);
  }

  // after the element is chosen, a popup shows the starting decks over the first stage
  const popup =
    ui.startingDecksOpen && game.stage !== null
      ? startingDecksPopup(game, ui.rerollsLeft)
      : "";

  return `<main class="game">${screen}${popup}</main>`;
}

export function mountApp(root: HTMLElement): void {
  // every screen fits the screen height, so the page itself never scrolls (see stage-layout.css)
  root.classList.add("fit-screen");
  const colorScheme = window.matchMedia("(prefers-color-scheme: dark)");
  const applyColorTheme = (): void => {
    document.documentElement.dataset.theme = `${getTheme()}-${colorScheme.matches ? "dark" : "light"}`;
  };
  applyColorTheme();
  colorScheme.addEventListener("change", applyColorTheme);

  // UI-only state (see ui-state.ts), never saved
  let menuOpen = false;
  // The element selected on the pick screen (null shows the first one as selected).
  let pickElement: string | null = null;
  // The starting decks popup, shown over the first stage after the element is chosen.
  let startingDecksOpen = false;
  // How many start-screen re-rolls are left. A new run resets it when the element is picked.
  let rerollsLeft = REROLL_LIMIT;
  // The selected tab of the stage screen. It goes back to the default after every finalize and
  // when a stage starts, but not when a modifier is selected or assigned.
  let activeTab: TabName = DEFAULT_TAB;
  // The selected tab of the shop. It goes back to the default when the shop is left.
  let shopTab: ShopTab = DEFAULT_SHOP_TAB;
  // The modifier card picked for the next slot tap (tap-to-select, then tap-to-assign).
  let selectedModifier: number | null = null;

  // The cast animation. While it plays, the screen shows the game as it was just before the
  // finalize (report.before) and not the new one, so a cast that clears or fails the stage does
  // not jump to the next screen before the animation ends. Any tap skips it.
  let playback: { report: CastReport, runner: CastPlayback | null } | null = null;
  let castView: CastView | null = null;
  let playedCast: CastReport | null = null; // the latest report handled, so each plays only once
  // The key (see animation/deal.ts) of the hand that was dealt last, so each hand is dealt with
  // its animation once, and not again when the screen is only drawn again.
  let dealtHand: string | null = null;

  const reducedMotion = (): boolean =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // while the meter drains, the HP number and the meter are changed in place, not re-rendered
  const showDrain = (report: CastReport, frame: DrainFrame, progress: number): void => {
    const remaining = Math.max(0, Math.round(report.targetHp - drainDamage(frame, progress)));
    const meter = root.querySelector<HTMLMeterElement>("#stage-hp");
    const label = root.querySelector<HTMLElement>('label[for="stage-hp"]');

    if (meter) {
      meter.value = remaining;
    }

    if (label) {
      label.textContent = hpLabel(remaining, report.targetHp);
    }
  };

  // the sound for a cast that ended the stage or the run (nothing when it did neither)
  const playOutcome = (game: Game): void => {
    const status = game.stage?.status;

    if (status === "failed") {
      playSound("lost");
    } else if (status === "cleared") {
      playSound("clear");
    }
  };

  // each trace step re-renders the enemy picture with the new total (which restarts its pop),
  // then the meter drains, then the real game is shown. Each step also sounds a little higher.
  // The columns of the hand glow one after another, left to right, as their slots are added up,
  // and when the damage is totaled (the drain starts) they all fade out at the same time.
  const beginPlayback = (report: CastReport): CastPlayback => {
    let steps = 0;
    const slotCount = report.before.stage?.numbers.length ?? 0;

    return playCast(castTimeline(report.trace, report.damageBefore, report.damageAfter, slotCount), {
      onStep: (frame) => {
        playSound("step", Math.min(2, 1 + steps * 0.08));
        steps += 1;
        castView = {
          total: frame.total,
          text: `${frame.source}: ${frame.description}`,
          hit: false,
          // a slot step lights its column; the element and boss steps come after all of them
          lit: frame.slot === null ? slotCount : frame.slot + 1,
          lighting: frame.slot,
          fade: false,
        };
        render();
      },
      onDrainStart: () => {
        playSound("hit");
        castView = {
          total: report.score,
          text: "Damage dealt",
          hit: true,
          lit: slotCount,
          lighting: null,
          fade: true,
        };
        render();
      },
      onDrain: (frame, progress) => showDrain(report, frame, progress),
      onDone: () => {
        playback = null;
        castView = null;
        playOutcome(getGame());
        render();
      },
    });
  };

  const render = (): void => {
    const current = getGame();
    const report = current.lastCast;
    let started: CastReport | null = null;

    // a cast that was just finalized and has not played yet starts its animation
    // (reduced motion skips the animation and plays the hit and the result right away)
    if (playback === null && report !== null && report !== playedCast) {
      playedCast = report;

      if (!reducedMotion()) {
        playback = { report, runner: null };
        started = report;
      } else {
        playSound("hit");
        playOutcome(current);
      }
    }

    const active = playback;
    const game = active !== null ? active.report.before : current;

    // A new hand is dealt with an animation: the number cards, then the modifier cards. It plays
    // only while the cast panel is on screen (the Enemy tab), only once per hand, not behind the
    // starting decks popup (it waits until the popup is closed) and not with reduced motion.
    let deal = false;

    if (game.stage === null) {
      dealtHand = null;
    } else if (game.stage.status === "ready" && !startingDecksOpen) {
      const key = handKey(game, game.stage);

      if (key !== dealtHand) {
        dealtHand = key;
        deal = activeTab === DEFAULT_TAB && !reducedMotion();
      }
    }

    // the parts of the screen that scroll keep their place when the markup is replaced
    // (but not when they show something else, which their scroll key tells). The stage screen
    // itself scrolls on a very short screen, next to the tab body it holds.
    const previousScrolls = new Map<string, number>();

    for (const element of root.querySelectorAll<HTMLElement>("[data-scroll-key]")) {
      const key = element.dataset.scrollKey;

      if (key !== undefined) {
        previousScrolls.set(key, element.scrollTop);
      }
    }

    // the log scrolls inside itself: remember whether the player had scrolled up from the newest line
    const previousLog = root.querySelector<HTMLElement>(".log");
    const logWasScrolledUp =
      previousLog !== null &&
      previousLog.scrollHeight - previousLog.scrollTop - previousLog.clientHeight > 8;
    const previousLogScroll = previousLog?.scrollTop ?? 0;

    root.innerHTML = view(game, {
      cast: castView,
      menuOpen,
      activeTab,
      shopTab,
      pickElement,
      startingDecksOpen,
      rerollsLeft,
      selectedModifier,
      deal,
    });

    for (const element of root.querySelectorAll<HTMLElement>("[data-scroll-key]")) {
      const key = element.dataset.scrollKey;
      const previous = key !== undefined ? previousScrolls.get(key) : undefined;

      if (previous !== undefined) {
        element.scrollTop = previous;
      }
    }

    // show the newest log lines, unless the player had scrolled up to read older ones
    const log = root.querySelector<HTMLElement>(".log");

    if (log) {
      log.scrollTop = logWasScrolledUp ? previousLogScroll : log.scrollHeight;
    }

    // the animation starts after its first screen is in place (its first frame renders again)
    if (started !== null && active !== null) {
      active.runner = beginPlayback(started);
    }

    // The music follows the screen that is showing. While a cast plays, `game` is the stage as it
    // was before the finalize, so the track changes only once the animation ends.
    setMusicTrack(musicTrackFor(game));
  };

  root.addEventListener("click", (event) => {
    // browsers only start audio after a tap
    unlockMusic();

    // while a cast plays, any tap skips the animation and does nothing else
    if (playback !== null) {
      playback.runner?.skip();
      return;
    }

    const target = event.target instanceof Element ? event.target : null;
    const button = target?.closest<HTMLButtonElement>("button[data-action]");

    if (!button || button.disabled) {
      return;
    }

    // any other button closes the menu (the sound and music switches keep it open, to show
    // their new state)
    const action = button.dataset.action;
    const menuWasOpen = menuOpen;

    if (action !== "menu" && action !== "mute" && action !== "music") {
      menuOpen = false;
    }

    switch (action) {
      case "menu":
        menuOpen = !menuOpen;
        render();
        break;
      case "mute":
        // the tap is heard only when sound has just been turned on
        toggleMuted();
        playSound("tap");
        render();
        break;
      case "music":
        toggleMusicMuted();
        playSound("tap");
        render();
        break;
      case "tab": {
        const tab = button.dataset.tab;

        if (isTabName(tab)) {
          activeTab = tab;
          playSound("tap");
          render();
        }
        break;
      }
      case "shop-tab": {
        const tab = button.dataset.tab;

        if (isShopTab(tab)) {
          shopTab = tab;
          playSound("tap");
          render();
        }
        break;
      }
      case "select-element":
        pickElement = button.dataset.id ?? null;
        playSound("tap");
        render();
        break;
      case "pick":
        activeTab = DEFAULT_TAB;
        startingDecksOpen = true;
        rerollsLeft = REROLL_LIMIT;
        selectedModifier = null;
        playSound("tap");
        pick(button.dataset.id ?? "");
        break;
      case "start-run":
        startingDecksOpen = false;
        playSound("tap");
        render();
        break;
      case "reroll":
        // a new seed with the same element: the starting decks and the first enemy are rolled
        // again, and the popup stays open to show them. The re-roll budget is small so the start
        // screen cannot be used to fish for a much stronger deck.
        if (rerollsLeft <= 0) {
          break;
        }

        rerollsLeft -= 1;
        activeTab = DEFAULT_TAB;
        selectedModifier = null;
        playSound("tap");
        reroll();
        break;
      case "select-modifier": {
        const index = Number(button.dataset.index);
        const hand = getGame().stage?.modifiers ?? [];

        if (Number.isInteger(index) && index >= 0 && index < hand.length) {
          selectedModifier = selectedModifier === index ? null : index;
          playSound("tap");
          render();
        }
        break;
      }
      case "assign-slot": {
        const slot = Number(button.dataset.slot);

        if (selectedModifier !== null && Number.isInteger(slot)) {
          const chosen = selectedModifier;

          selectedModifier = null;
          assignModifier(chosen, slot);
          playSound("place");
        } else {
          playSound("tap");
        }
        break;
      }
      case "finalize":
        activeTab = DEFAULT_TAB;
        selectedModifier = null;
        finalize();
        break;
      case "buy": {
        const goldBefore = getGame().gold;

        buy(Number(button.dataset.index));

        // only a purchase that went through is heard
        if (getGame().gold < goldBefore) {
          playSound("coin");
        }
        break;
      }
      case "next":
        playSound("tap");
        activeTab = DEFAULT_TAB;
        shopTab = DEFAULT_SHOP_TAB;
        nextStage();
        break;
      case "restart":
        activeTab = DEFAULT_TAB;
        shopTab = DEFAULT_SHOP_TAB;
        pickElement = null;
        startingDecksOpen = false;
        rerollsLeft = REROLL_LIMIT;
        selectedModifier = null;
        restart();
        break;
      case "abandon":
        // the run is saved automatically, so abandoning it is the only way to start over
        if (window.confirm("Abandon this run? Your progress will be lost.")) {
          activeTab = DEFAULT_TAB;
          shopTab = DEFAULT_SHOP_TAB;
          pickElement = null;
          startingDecksOpen = false;
          rerollsLeft = REROLL_LIMIT;
          selectedModifier = null;
          restart();
        }
        break;
    }

    // closing the menu is a change even when the action itself changed no game state
    const closedSomething = menuWasOpen && !menuOpen;

    if (closedSomething && action !== "menu") {
      render();
    }
  });

  // Dragging a modifier card over another column and letting go swaps the two modifiers, the
  // same as tapping one card and then the other (see drag.ts). Nothing is dragged while a cast plays.
  enableModifierDrag(root, {
    canDrag: () => playback === null,
    onDrop: (modifierIndex, slot) => {
      unlockMusic();
      selectedModifier = null;
      assignModifier(modifierIndex, slot);
      playSound("place");
    },
  });

  root.addEventListener("change", (event) => {
    const target = event.target;

    if (!(target instanceof HTMLSelectElement) || target.dataset.action !== "theme") {
      return;
    }

    if (isTheme(target.value)) {
      setTheme(target.value);
      applyColorTheme();
      playSound("tap");
      render();
    }
  });

  // the music volume follows the slider while it is dragged, without drawing the menu again
  root.addEventListener("input", (event) => {
    const target = event.target;

    if (!(target instanceof HTMLInputElement) || target.dataset.action !== "music-volume") {
      return;
    }

    setMusicVolume(Number(target.value) / 100);

    const label = root.querySelector<HTMLElement>(".music-volume-value");

    if (label !== null) {
      label.textContent = `${target.value}%`;
    }
  });

  subscribe(render);

  // Escape closes the starting decks popup
  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }

    if (startingDecksOpen) {
      startingDecksOpen = false;
      render();
    }
  });

  render();
}
