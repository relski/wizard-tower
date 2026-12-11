import { describeRule } from "../../core/rules";
import type { StageState } from "../../core/types";
import { STAGES_PER_ROUND } from "../../data/stages/rounds";
import type { Game } from "../../state/game";
import { enemyArt } from "../enemy-art";
import { escapeHtml } from "../html";
import { icon } from "../icons";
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

// The stage rule, at the left of the row under the HP bar. It always shows the row, with "No stage
// rule" when the stage has none, so the card does not change height between fights.
function ruleStrip(stage: StageState): string {
  if (stage.rule === null) {
    return `
        <div class="enemy-rule enemy-rule-none">No stage rule</div>`;
  }

  return `
        <div class="enemy-rule">${icon("sparkle")}<span>Rule: ${escapeHtml(describeRule(stage.rule))}</span></div>`;
}

// The enemy tab: one card with the name and the round/stage along its top, the picture under them,
// and the HP bar, the stage rule and the HP numbers along the bottom. The picture takes the spare
// height and shrinks first on a short screen, so the header and the HP stay their size.
export function enemyPanel(game: Game, stage: StageState, cast: CastView | null): string {
  const remainingHp = Math.max(0, stage.targetHp - stage.totalDamage);

  return `
    <section class="panel enemy-view">
      <div class="enemy-image${cast?.hit ? " hit" : ""}">
        <div class="enemy-art" role="img" aria-label="${escapeHtml(stage.name)}">${enemyArt(stage.name)}</div>
      </div>
      <div class="enemy-head">
        <span class="enemy-name">${escapeHtml(stage.name)}</span>
        <span class="enemy-stage">R${game.roundNumber} · Stage ${game.stageIndex + 1}/${STAGES_PER_ROUND}</span>
      </div>
      <div class="enemy-cast-area">${cast !== null ? castReadout(cast) : ""}</div>
      <div class="enemy-status">
        <div class="damage-meter">
          <meter id="stage-hp" min="0" max="${stage.targetHp}" value="${remainingHp}">
            ${remainingHp} of ${stage.targetHp}
          </meter>
        </div>
        <div class="enemy-foot">
          ${ruleStrip(stage)}
          <label class="enemy-hp" for="stage-hp">${hpLabel(remainingHp, stage.targetHp)}</label>
        </div>
      </div>
    </section>`;
}
