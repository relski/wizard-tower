// Drag and drop for the modifier cards: pick a modifier card up, move it over another column of
// the hand and let go to swap the two modifiers. A tap on a card still selects it and a tap on
// another card swaps, so dragging is an addition (and the way to play with a keyboard or a screen
// reader stays the buttons).
//
// The screen is drawn again from scratch whenever the game changes, so nothing here changes the
// game until the card is dropped. While a card is held, only its own style and the style of the
// column under it are changed, directly on the elements. When the card is let go, the visuals are
// cleaned up first and the drop is reported, which draws the new screen.

export type DragHandlers = {
  // false while something else owns the screen, for example during the cast animation
  canDrag: () => boolean,
  // the card was let go over another column: move this modifier to that slot
  onDrop: (modifierIndex: number, slot: number) => void,
};

// how far the pointer must move (in pixels) before a press counts as a drag and not a tap
const DRAG_THRESHOLD = 8;

// how long after a drag the click that the browser sends for it is ignored (in milliseconds)
const CLICK_GUARD_MS = 120;

type Drag = {
  card: HTMLElement,
  column: HTMLElement,
  hand: HTMLElement | null,
  modifierIndex: number,
  pointerId: number,
  startX: number,
  startY: number,
  dragging: boolean,
  target: HTMLElement | null,
};

export function enableModifierDrag(root: HTMLElement, handlers: DragHandlers): void {
  let drag: Drag | null = null;
  let swallowClick = false;

  // a drag ends with a click on the card, which must not select or swap it as a tap would
  root.addEventListener(
    "click",
    (event) => {
      if (swallowClick) {
        swallowClick = false;
        event.stopPropagation();
        event.preventDefault();
      }
    },
    true,
  );

  const clearTarget = (current: Drag): void => {
    current.target?.classList.remove("is-drop-target");
    current.target = null;
  };

  const move = (event: PointerEvent): void => {
    const current = drag;

    if (current === null || event.pointerId !== current.pointerId) {
      return;
    }

    const dx = event.clientX - current.startX;
    const dy = event.clientY - current.startY;

    if (!current.dragging) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) {
        return;
      }

      current.dragging = true;
      current.card.classList.add("dragging");
      current.hand?.classList.add("is-dragging");
    }

    event.preventDefault();
    current.card.style.transform = `translate(${dx}px, ${dy}px) scale(1.08) rotate(3deg)`;

    // the card ignores the pointer while it is held (see .dragging), so this finds what is under it
    const under = document.elementFromPoint(event.clientX, event.clientY);
    const column = under?.closest<HTMLElement>(".slot-column") ?? null;
    const target = column !== null && column !== current.column && root.contains(column) ? column : null;

    if (target !== current.target) {
      clearTarget(current);
      current.target = target;
      target?.classList.add("is-drop-target");
    }
  };

  const finish = (event: PointerEvent, cancelled: boolean): void => {
    const current = drag;

    if (current === null || event.pointerId !== current.pointerId) {
      return;
    }

    drag = null;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);

    if (!current.dragging) {
      return;
    }

    const slot = Number(current.target?.dataset.slot);
    const dropped = !cancelled && current.target !== null && Number.isInteger(slot);

    clearTarget(current);
    current.card.classList.remove("dragging");
    current.card.style.transform = "";
    current.hand?.classList.remove("is-dragging");

    swallowClick = true;
    window.setTimeout(() => {
      swallowClick = false;
    }, CLICK_GUARD_MS);

    if (dropped) {
      handlers.onDrop(current.modifierIndex, slot);
    }
  };

  const up = (event: PointerEvent): void => finish(event, false);
  const cancel = (event: PointerEvent): void => finish(event, true);

  root.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !event.isPrimary || drag !== null || !handlers.canDrag()) {
      return;
    }

    const target = event.target instanceof Element ? event.target : null;
    const card = target?.closest<HTMLButtonElement>(".modifier-card[data-modifier]") ?? null;
    const column = card?.closest<HTMLElement>(".slot-column") ?? null;

    if (card === null || column === null || card.disabled) {
      return;
    }

    const modifierIndex = Number(card.dataset.modifier);

    if (!Number.isInteger(modifierIndex)) {
      return;
    }

    drag = {
      card,
      column,
      hand: card.closest<HTMLElement>(".hand"),
      modifierIndex,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      dragging: false,
      target: null,
    };

    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
  });
}
