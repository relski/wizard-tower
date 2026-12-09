import { describeRule } from "../../core/rules";
import type { StageState } from "../../core/types";
import { STAGES_PER_ROUND } from "../../data/stages/rounds";
import type { Game } from "../../state/game";
import { enemyArt } from "../enemy-art";
import { escapeHtml } from "../html";
import type { CastView } from "../ui-state";

// the text of the HP meter's label; the cast animation rewrites it while the meter drains
export function hpLabel(remainingHp: number, targetHp: number): string {
  return `${remainingHp} / ${targetHp} HP`;
}

// While a cast plays, this covers the picture: the running damage total as a big number, and
// what just changed it. It is decoration: the combat log has the same steps as text.
function castReadout(cast: CastView): string {
  return `
      <div class="cast-readout" aria-hidden="true">
        <div class="cast-total">${cast.total}</div>
        <div class="cast-step">${escapeHtml(cast.text)}</div>
        <div class="cast-skip">Tap to skip</div>
      </div>`;
}

// The enemy tab: one card with the picture on top and, over its corners, the round and stage and
// the stage's rule ("No stage rule" when there is none). Under the picture are the enemy's name,
// its HP as numbers and the HP meter. The picture takes the spare height and shrinks first on a
// short screen, so the name and the HP meter keep their size.
export function enemyPanel(game: Game, stage: StageState, cast: CastView | null): string {
  const remainingHp = Math.max(0, stage.targetHp - stage.totalDamage);
  const rule =
    stage.rule !== null
      ? `<span class="enemy-badge enemy-badge-rule">Rule: ${escapeHtml(describeRule(stage.rule))}</span>`
      : `<span class="enemy-badge">No stage rule</span>`;

  return `
    <section class="panel enemy-view">
      <div class="enemy-image${cast?.hit ? " hit" : ""}">
        <div class="enemy-art" role="img" aria-label="${escapeHtml(stage.name)}">${enemyArt(stage.name)}</div>
        <div class="enemy-badges">
          <span class="enemy-badge enemy-badge-round">Round ${game.roundNumber} · Stage ${game.stageIndex + 1}/${STAGES_PER_ROUND}</span>
          ${rule}
        </div>
        ${cast !== null ? castReadout(cast) : ""}
      </div>
      <div class="enemy-info">
        <div class="enemy-title">
          <span class="enemy-name">${escapeHtml(stage.name)}</span>
          <label class="enemy-hp" for="stage-hp">${hpLabel(remainingHp, stage.targetHp)}</label>
        </div>
        <div class="damage-meter">
          <meter id="stage-hp" min="0" max="${stage.targetHp}" value="${remainingHp}">
            ${remainingHp} of ${stage.targetHp}
          </meter>
        </div>
      </div>
    </section>`;
}
