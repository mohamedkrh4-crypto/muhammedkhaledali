const launcher = document.querySelector<HTMLButtonElement>('.call-launch');
const dialog = document.querySelector<HTMLDialogElement>('.call-dialog');
const decline = dialog?.querySelector<HTMLButtonElement>('.call-decline');
const answer = dialog?.querySelector<HTMLAnchorElement>('.call-answer');
const note = dialog?.querySelector<HTMLElement>('.call-note');
const actions = dialog?.querySelector<HTMLElement>('.call-actions');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

if (launcher && dialog && decline && answer && note && actions) {
  bind(launcher, dialog, decline, answer, note, actions);
}

function bind(launcher: HTMLButtonElement, dialog: HTMLDialogElement, decline: HTMLButtonElement, answer: HTMLAnchorElement, note: HTMLElement, actions: HTMLElement) {
  let stage = 0, taps = 0, swaps = 0, calm = 0, x = 0, y = 0, until = 0;
  const mobile = [[54,-34],[-52,-30],[48,26],[-46,24]] as const;
  const tell = (text: string) => { note.textContent = text; };
  function move(dx: number, dy: number, ms: number, easing = 'cubic-bezier(.22,.61,.36,1)') {
    const r = decline.getBoundingClientRect();
    const matrix = new DOMMatrixReadOnly(getComputedStyle(decline).transform);
    const left = r.left - matrix.e, top = r.top - matrix.f;
    // The native stable gutter can be inside the root viewport but outside the drawable page.
    const pageRight = Math.min(document.documentElement.clientWidth, document.body.getBoundingClientRect().right);
    const narrow = innerWidth <= 480;
    const panel = dialog.getBoundingClientRect();
    const minX = (narrow ? panel.left+14 : 8)-left;
    const maxX = (narrow ? Math.min(panel.right-14,pageRight-14) : pageRight-8)-left-r.width;
    const minY = (narrow ? panel.top+12 : 8)-top;
    const maxY = (narrow ? panel.bottom-10 : document.documentElement.clientHeight-8)-top-r.height;
    const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));
    const obstacles = [answer, dialog.querySelector('.call-close button'), launcher, note]
      .filter((el): el is Element => el !== null).map(el => el.getBoundingClientRect());
    const fits = (u: number, v: number) => {
      // Test the bounding box of the whole straight path, not only its end.
      const l = Math.min(r.left, left+u), t = Math.min(r.top, top+v);
      const rr = Math.max(r.right, left+u+r.width), bb = Math.max(r.bottom, top+v+r.height);
      return obstacles.every(o => rr <= o.left || l >= o.right || bb <= o.top || t >= o.bottom);
    };
    const safeY = narrow && dy !== 0 ? Math.abs(dy) : dy;
    const aim = [clamp(dx,minX,maxX),clamp(safeY,minY,maxY)] as const;
    const options = [aim, [clamp(0,minX,maxX),aim[1]], [clamp(0,minX,maxX),clamp(-aim[1],minY,maxY)], [clamp(0,minX,maxX),clamp(0,minY,maxY)]];
    const chosen = options.find(([u,v]) => fits(u,v));
    if (!chosen) return;
    [x,y] = chosen;
    decline.style.transition = `transform ${ms}ms ${easing}`;
    decline.style.transform = `translate(${x}px, ${y}px)`;
  }
  function settle() {
    clearTimeout(calm); calm = 0;
    taps = 0;
    if (!dialog.open || stage !== 0) return;
    stage = 1;
    move(0, 0, 280, 'ease-in-out');
    tell("Calm now. Try again.");
  }
  const contact = launcher.closest('section');
  if (contact && 'IntersectionObserver' in window) {
    const arrival = new IntersectionObserver((entries) => {
      if (!entries.some(e => e.isIntersecting)) return;
      arrival.disconnect();
      launcher.hidden = false;
    }, { rootMargin: '0px 0px -18% 0px' });
    arrival.observe(contact);
  } else launcher.hidden = false;

  launcher.addEventListener('click', () => {
    stage = taps = swaps = until = x = y = 0;
    decline.removeAttribute('style');
    decline.disabled = false;
    actions.classList.remove('is-swapped');
    answer.classList.remove('is-ready');
    tell('');
    dialog.showModal();
  });
  /* Closing folds the card down to the avatar, which stays where it is: nothing about
     this card takes it off the page. Pressing the avatar opens it again from the first
     frame, because the launcher's own handler resets the state before showing it. */
  dialog.addEventListener('close', () => {
    clearTimeout(calm); calm = 0;
    const contactHeading = contact?.querySelector<HTMLElement>('h2');
    contactHeading?.setAttribute('tabindex','-1');
    contactHeading?.focus({preventScroll:true});
    launcher.hidden = false;
    launcher.classList.add('is-collapsed');
    launcher.setAttribute('aria-label', 'Open the call card');
  });
  /* A click on the backdrop used to close this card. He asked for the opposite: it closes
     from its own X, or from Escape on a keyboard, and nothing else takes it away. A native
     modal dialog does not close on a backdrop click by itself, so deleting the handler that
     did it is the whole fix, and the backdrop is simply inert. */
  window.addEventListener('resize', () => { if (dialog.open) move(x, y, 0); });
  dialog.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || reduce.matches || stage !== 0 || decline.matches(':focus-visible')) return;
    const r = decline.getBoundingClientRect();
    const t = new DOMMatrixReadOnly(getComputedStyle(decline).transform);
    const dx = r.left + r.width/2 - t.e - e.clientX;
    const dy = r.top + r.height/2 - t.f - e.clientY;
    const d = Math.hypot(dx,dy);
    if (d >= 205 && calm) { settle(); return; }
    if (d >= 135) return;
    const p = 1-d/135;
    move((dx < 0 ? -1 : 1)*(82+56*p), (dy < 0 ? -1 : 1)*(48+38*p), 180);
    if (!calm) { tell('Not so fast...'); calm = window.setTimeout(settle, 3100); }
  });
  decline.addEventListener('click', (e) => {
    if (reduce.matches || e.detail === 0) { dialog.close(); return; }
    if (performance.now() < until) return;
    if (stage === 0) {
      clearTimeout(calm); calm = 0;
      const [dx,dy] = mobile[taps++];
      move(dx,dy,160); tell(['Not so fast...', 'Other way.', 'Getting closer.', 'One more.'][taps-1]);
      until = performance.now()+180;
      if (taps === 4) { until = performance.now()+600; calm = window.setTimeout(settle, 320); }
    } else if (stage <= 3) {
      const drops = [0, Math.min(96, innerHeight*.13), Math.min(168, innerHeight*.23),0];
      move(0,drops[stage],150); tell(['', 'Try lower.', 'A little more.', 'Back where I started.'][stage++]);
      until = performance.now()+165;
    } else if (swaps < 2) {
      // Swap between two safe slots in a single frame instead of crossing hit areas.
      actions.classList.toggle('is-swapped');
      swaps++; until=performance.now()+140;
      tell(swaps === 1 ? 'Switched sides.' : 'Switched back.');
    } else {
      decline.disabled = true;
      answer.classList.add('is-ready');
      tell('Decline limit reached. Answer!');
    }
  });
  reduce.addEventListener('change', () => { if (dialog.open) dialog.close(); });
}
