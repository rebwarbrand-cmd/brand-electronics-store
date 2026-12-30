// Web-only: desktop mice get real drag-to-scroll on horizontal lists (categories, offers
// rows, flash deals…) instead of the browser's image ghost-drag or text selection.
// Touch scrolling already works natively, and clicks are swallowed only after a real drag.

let installed = false;

export function installDragScroll() {
  if (installed) return;
  installed = true;

  let drag: { el: HTMLElement; x: number; left: number; moved: boolean } | null = null;
  let swallowUntil = 0;

  document.addEventListener(
    "mousedown",
    (e) => {
      if (e.button !== 0) return;
      // Walk up to the nearest horizontally scrollable ancestor.
      let el = e.target as HTMLElement | null;
      while (el && el !== document.body) {
        const s = getComputedStyle(el);
        if (el.scrollWidth > el.clientWidth + 4 && (s.overflowX === "auto" || s.overflowX === "scroll")) break;
        el = el.parentElement;
      }
      if (!el || el === document.body) return;
      drag = { el, x: e.clientX, left: el.scrollLeft, moved: false };
      // Stops the <img> ghost-drag and selection, but the click still lands.
      e.preventDefault();
    },
    true,
  );

  document.addEventListener(
    "mousemove",
    (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 5 && !drag.moved) {
        drag.moved = true;
        document.body.style.userSelect = "none";
        drag.el.style.cursor = "grabbing";
      }
      if (drag.moved) drag.el.scrollLeft = drag.left - dx;
    },
    true,
  );

  document.addEventListener(
    "mouseup",
    () => {
      if (drag?.moved) swallowUntil = Date.now() + 150;
      document.body.style.userSelect = "";
      if (drag) drag.el.style.cursor = "";
      drag = null;
    },
    true,
  );

  // A drag that ended on a card must not trigger its link/button.
  document.addEventListener(
    "click",
    (e) => {
      if (Date.now() < swallowUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );
}
