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
    x = Math.max(8-left, Math.min(pageRight-8-left-r.width, dx));
    y = Math.max(8-top, Math.min(document.documentElement.clientHeight-8-top-r.height, dy));
    decline.style.transition = `transform ${ms}ms ${easing}`;
    decline.style.transform = `translate(${x}px, ${y}px)`;
  }
  function settle() {
    clearTimeout(calm); calm = 0;
    taps = 0;
    if (!dialog.open || stage !== 0) return;
    stage = 1;
    move(0, 0, 280, 'ease-in-out');
    tell("It's back. Try now.");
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
  dialog.addEventListener('close', () => {
    clearTimeout(calm); calm = 0;
    const contactHeading = contact?.querySelector<HTMLElement>('h2');
    contactHeading?.setAttribute('tabindex','-1');
    contactHeading?.focus({preventScroll:true});
    launcher.hidden = true;
  });
  let backdropDown = false;
  const outside = (e: MouseEvent) => {
    const b = dialog.getBoundingClientRect();
    return e.target === dialog && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom);
  };
  dialog.addEventListener('pointerdown', e => { backdropDown = outside(e); });
  dialog.addEventListener('click', e => { if (backdropDown && outside(e)) dialog.close(); backdropDown = false; });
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
    if (!calm) { tell('You almost had it.'); calm = window.setTimeout(settle, 3100); }
  });
  decline.addEventListener('click', (e) => {
    if (reduce.matches || e.detail === 0) { dialog.close(); return; }
    if (performance.now() < until) return;
    if (stage === 0) {
      clearTimeout(calm); calm = 0;
      const [dx,dy] = mobile[taps++];
      move(dx,dy,160); tell(['Missed me.', 'Other way.', 'Getting closer.', 'One more.'][taps-1]);
      until = performance.now()+180;
      if (taps === 4) { until = performance.now()+600; calm = window.setTimeout(settle, 320); }
    } else if (stage <= 3) {
      const drops = [0, Math.min(96, innerHeight*.13), Math.min(168, innerHeight*.23),0];
      move(0,drops[stage],150); tell(['', 'Try lower.', 'A little more.', 'Back where I started.'][stage++]);
      until = performance.now()+165;
    } else if (swaps < 2) {
      const buttons = [decline,answer];
      const before = buttons.map(el=>el.getBoundingClientRect().left);
      actions.classList.toggle('is-swapped');
      buttons.forEach((el,i)=>el.animate([{ translate: `${before[i]-el.getBoundingClientRect().left}px` },{translate:'0px'}],{ duration:130, easing:'cubic-bezier(.22,.61,.36,1)' }));
      swaps++; until=performance.now()+140;
      tell(swaps === 1 ? 'Switched sides.' : 'Switched back.');
    } else {
      decline.disabled = true;
      answer.classList.add('is-ready');
      tell('That was the last try. Close this or open WhatsApp.');
    }
  });
  reduce.addEventListener('change', () => { if (dialog.open) dialog.close(); });
}
