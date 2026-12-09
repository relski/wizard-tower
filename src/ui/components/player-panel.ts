import type { Game } from "../../state/game";
import { getMusicVolume, isMusicMuted } from "../audio/music";
import { isMuted } from "../audio/sound";
import { escapeHtml } from "../html";
import { elementIcon, icon } from "../icons";
import { getTheme, THEMES } from "../theme";

// The player panel: one row with the chosen element's icon and the game's title on the left, and
// the menu button at the other end. The menu holds the color theme first, then the seed, the sound
// switch, the music switch and volume, and Abandon run. (Gold is on the shop screen, and the
// element is on the Decks tab.)
export function playerPanel(game: Game, menuOpen: boolean): string {
  const element = game.element;
  const musicPercent = Math.round(getMusicVolume() * 100);
  const emblem =
    element === null
      ? ""
      : `<span class="game-emblem" role="img" aria-label="${escapeHtml(element.name)}">${elementIcon(element.id)}</span>`;

  const abandon =
    game.phase === "lost"
      ? ""
      : `<button class="small" data-action="abandon">Abandon run</button>`;

  const menu = menuOpen
    ? `
      <div class="game-menu" id="game-menu">
        <label class="theme-setting" for="color-theme">Color theme
          <select id="color-theme" data-action="theme">
            ${THEMES.map(({ id, label }) => `<option value="${id}"${getTheme() === id ? " selected" : ""}>${escapeHtml(label)}</option>`).join("")}
          </select>
        </label>
        <p class="muted">Seed ${game.startSeed}</p>
        <button class="small" data-action="mute" aria-pressed="${isMuted()}">Sound: ${isMuted() ? "off" : "on"}</button>
        <div class="music-setting">
          <button class="small" data-action="music" aria-pressed="${isMusicMuted()}">Music: ${isMusicMuted() ? "off" : "on"}</button>
          <label for="music-volume">Volume <span class="music-volume-value">${musicPercent}%</span></label>
          <input id="music-volume" type="range" min="0" max="100" step="1" value="${musicPercent}" data-action="music-volume" aria-label="Music volume">
        </div>
        ${abandon}
      </div>`
    : "";

  return `
    <section class="panel player-panel">
      ${emblem}
      <span class="game-title">Wizard Tower</span>
      <button class="icon-button" data-action="menu" aria-label="Menu" aria-expanded="${menuOpen}"${menuOpen ? ` aria-controls="game-menu"` : ""}>${icon("menu")}</button>
      ${menu}
    </section>`;
}
