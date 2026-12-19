// The room's behaviour outside the tapes: the lamp, the bunny, sound and the phone view.
// Tapes.tsx handles the cassettes; the two talk through `room:*` events on the document.
import gsap from 'gsap';
import { TALL_QUERY, activeScene } from './scene';
import { isMuted, setMuted, sfx } from './sound';

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const k = reduced ? 0 : 1;

// ---------- Phone view: the room pans sideways so what's being used is on screen ----------
// (Only on tall screens, which show the tall picture and may be narrower than it. Wide screens never pan.)
const viewport = document.querySelector<HTMLElement>('[data-room-viewport]')!;
const tall = matchMedia(TALL_QUERY);
function look(x: number, smooth = true) {
  if (!tall.matches) return;
  const left = (x / activeScene().W) * viewport.scrollWidth - viewport.clientWidth / 2;
  viewport.scrollTo({ left, behavior: smooth && !reduced ? 'smooth' : 'auto' });
}
look(activeScene().LOOK.anthony, false);
document.addEventListener('room:look', (e) => look((e as CustomEvent<number>).detail));
tall.addEventListener('change', () => (tall.matches ? look(activeScene().LOOK.anthony, false) : viewport.scrollTo({ left: 0 })));
// On wide screens the room never scrolls, even when keyboard focus lands on something half off-screen.
viewport.addEventListener('scroll', () => {
  if (!tall.matches && (viewport.scrollLeft || viewport.scrollTop)) viewport.scrollTo({ left: 0, top: 0 });
}, { passive: true });

// ---------- Only the picture that's showing loads the bunny's images ----------
// (Plain images do this by themselves: they load lazily, and the other picture is hidden.)
function fillImages() {
  document.querySelectorAll<HTMLElement>('.scene-art').forEach((art) => {
    if (art.offsetParent === null) return;
    art.querySelectorAll<SVGElement>('[data-href]').forEach((el) => el.setAttribute('href', el.dataset.href!));
  });
}
fillImages();
tall.addEventListener('change', fillImages);

// ---------- The name in the corner ----------
// It links home, which is this page, so instead of reloading it puts away any open tape and looks back at Anthony.
document.querySelector('[data-home]')?.addEventListener('click', (e) => {
  e.preventDefault();
  document.dispatchEvent(new CustomEvent('room:reset'));
  look(activeScene().LOOK.anthony);
});

// ---------- Clicks on things in the room ----------
/**
 * Runs `act` on a click, but not on the second click of a double-click: a double-click counts as one click.
 * (Otherwise it opens the tapes and puts them straight back, or switches the lamp off and on again.)
 * Clicks from the keyboard have no count, so they always act.
 */
const onClick = (el: Element | null, act: () => void) =>
  el?.addEventListener('click', (e) => {
    if ((e as MouseEvent).detail <= 1) act();
  });

// Touch screens show a small ring on Anthony and the bunny until each has been tapped, on any visit (RoomArt.astro).
const FOUND = 'room-found';
const found = new Set((localStorage.getItem(FOUND) ?? '').split(',').filter(Boolean));
const showFound = () => found.forEach((id) => document.querySelectorAll<HTMLElement>(`[data-hotspot="${id}"]`).forEach((b) => (b.dataset.found = '')));
showFound();

function select(id: string) {
  if ((id === 'anthony' || id === 'bunny') && !found.has(id)) {
    found.add(id);
    showFound();
    try {
      localStorage.setItem(FOUND, [...found].join(','));
    } catch {} // storage may be off (private browsing): they show again next visit
  }
  if (id === 'lamp') toggleLamp();
  else if (id === 'bunny') poke();
  else if (id === 'anthony') void glance();
  else document.dispatchEvent(new CustomEvent('room:select', { detail: id }));
}
document.querySelectorAll<HTMLElement>('[data-hotspot]').forEach((b) => onClick(b, () => select(b.dataset.hotspot!)));

// On touch screens a tap flashes the thing's glow and lets it fade, rather than leaving it lit over what happens.
document.querySelectorAll<HTMLElement>('[data-hotspot]').forEach((b) =>
  b.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse') return;
    b.dataset.tapped = '';
    setTimeout(() => delete b.dataset.tapped, 250);
  }),
);
document.querySelectorAll<HTMLElement>('[data-opens]').forEach((b) => onClick(b, () => select(b.dataset.opens!)));

// ---------- The lamp ----------
const lampButtons = document.querySelectorAll('[data-hotspot="lamp"], [data-lamp-toggle]');
function toggleLamp() {
  const on = root.dataset.lamp === 'off';
  if (on) delete root.dataset.lamp;
  else root.dataset.lamp = 'off';
  lampButtons.forEach((b) => b.setAttribute('aria-pressed', String(on)));
  sfx('switch');
}
onClick(document.querySelector('[data-lamp-toggle]'), toggleLamp);

// ---------- Sound ----------
const soundButton = document.querySelector<HTMLElement>('[data-sound]')!;
const showSound = () => soundButton.setAttribute('aria-pressed', String(!isMuted()));
showSound();
onClick(soundButton, () => {
  setMuted(!isMuted());
  showSound();
  sfx('switch');
});

// ---------- The bunny ----------
// The bunny moves by bending the picture (an SVG displacement filter set up in RoomArt.astro), so no part of it
// is a cut-out. `pose` says how far each part is moved, in picture pixels: the rise and fall of breathing, the
// head lifting, and each ear's tip sliding out along the ear. Poked, it flicks an ear, opens its eyes, lifts
// its head and stretches, then slowly drifts back to sleep. There's a bunny in each picture of the room (only
// one shows at a time); both follow the same pose, and a picture without a map for an ear just skips it.
const pets = [...document.querySelectorAll<HTMLElement>('[data-hotspot="bunny"]')];
const eyes = pets.map((p) => p.querySelector<SVGElement>('.awake')!);
const startles = [...document.querySelectorAll<HTMLElement>('.startle')];
const bends = pets.flatMap((p) => [...p.querySelectorAll<SVGElement>('[data-bend]')]);
const pose = { breath: 0, lift: 0, earR: 0, earL: 0 };
// How much of its breathing shows: none while its video plays, since the video starts and ends on the picture.
const breathing = { k: 1 };
const shown = new Map<SVGElement, string>();
// The filter moves a pixel by half its scale at full strength.
function drawPose() {
  const want: Record<string, number> = { lift: pose.breath * breathing.k + pose.lift, earR: pose.earR, earL: pose.earL };
  for (const b of bends) {
    const v = (2 * want[b.dataset.bend!]).toFixed(2);
    if (v !== shown.get(b)) {
      b.setAttribute('scale', v);
      shown.set(b, v);
    }
  }
}
gsap.ticker.add(drawPose);
if (!reduced) gsap.to(pose, { breath: 2, duration: 2.1, ease: 'sine.inOut', yoyo: true, repeat: -1 });

const SLEEPING = 'The bunny, asleep. Poke it.';
const isAwake = () => 'awake' in pets[0].dataset;
function setAwake(awake: boolean) {
  for (const p of pets) {
    if (awake) p.dataset.awake = '';
    else delete p.dataset.awake;
    p.setAttribute('aria-label', awake ? 'The bunny, awake.' : SLEEPING);
  }
}
let wake: gsap.core.Timeline | null = null;

/** A quick flick of one ear: out, back a little past rest, and settle. */
function flick(ear: 'earR' | 'earL', size = 5) {
  return gsap
    .timeline()
    .to(pose, { [ear]: size, duration: 0.1 * k, ease: 'power2.out' })
    .to(pose, { [ear]: -size * 0.3, duration: 0.14 * k, ease: 'sine.inOut' })
    .to(pose, { [ear]: size * 0.15, duration: 0.14 * k, ease: 'sine.inOut' })
    .to(pose, { [ear]: 0, duration: 0.3 * k, ease: 'sine.out' });
}

function sleep() {
  gsap
    .timeline()
    .to(eyes, { opacity: 0, duration: 1.6 * k, ease: 'sine.in' })
    .to(pose, { lift: 0, duration: 1.8 * k, ease: 'sine.inOut' }, 0.2 * k)
    .call(() => setAwake(false));
}

function poke() {
  if (busy.has('bunny')) return; // its video is playing
  // Where there's a video of it waking up (art/room/look.py), that plays instead of the bending. Not while Anthony's
  // plays: they overlap (its raised ears go over his knee), so then it bends.
  if (!reduced && visibleLook('bunny') && !videoFailed && !isAwake() && !busy.has('anthony')) void wakeVideo();
  else bend();
}

function bend() {
  if (isAwake()) {
    // Poked again while awake: an annoyed ear flick and a little hop.
    flick('earL', 4);
    gsap.timeline().to(pose, { lift: 20, duration: 0.14 * k, ease: 'power2.out' }).to(pose, { lift: 8, duration: 0.45 * k, ease: 'sine.inOut' });
    return;
  }
  setAwake(true);
  wake?.kill();
  wake = gsap
    .timeline({ onComplete: sleep })
    // Startled: eyes snap open, a hop, both ears flick, and a "!" pops up.
    .to(eyes, { opacity: 1, duration: 0.08 }, 0)
    .to(pose, { lift: 22, duration: 0.13 * k, ease: 'power2.out' }, 0)
    .to(pose, { lift: 8, duration: 0.5 * k, ease: 'bounce.out' }, 0.13 * k)
    .add(flick('earR', 12), 0)
    .add(flick('earL', 12), 0.06 * k)
    .fromTo(startles, { opacity: 0, scale: 0.4, y: '40%' }, { opacity: 1, scale: 1, y: '0%', duration: 0.22 * k, ease: 'back.out(3)' }, 0.02)
    .to(startles, { opacity: 0, y: '-30%', duration: 0.5 * k, ease: 'sine.in' }, 1.1 * k)
    .to(pose, { lift: 16, earR: 20, earL: 20, duration: 0.9 * k, ease: 'sine.inOut' }, '+=0.2') // a long stretch
    .to(pose, { lift: 8, earR: 0, earL: 0, duration: 1 * k, ease: 'sine.inOut' }, '+=0.35')
    .to(eyes, { opacity: 0, duration: 0.07 }, '+=0.8') // blink
    .to(eyes, { opacity: 1, duration: 0.1 }, '+=0.1')
    .to({}, { duration: 2.2 });
}

// ---------- Videos: Anthony looks around, the bunny wakes up ----------
// Each is made from the room picture (art/room/look.py), cropped to whoever moves and masked softly into the
// picture. It starts and ends on the picture, and fades in and out on top. Anthony doesn't blink meanwhile (the
// blink is drawn for the picture's face). The videos load once the page has, so the first click doesn't wait.
type Who = 'anthony' | 'bunny';
const looks = [...document.querySelectorAll<HTMLVideoElement>('.look')];
const visibleLook = (who: Who) => looks.find((l) => l.dataset.look === who && l.offsetParent !== null);
const ready = new Map<HTMLVideoElement, Promise<void>>();
function loadVideo(el: HTMLVideoElement) {
  if (!ready.has(el)) {
    ready.set(el, new Promise<void>((resolve, reject) => {
      el.addEventListener('canplaythrough', () => resolve(), { once: true });
      el.addEventListener('error', () => reject(el.error), { once: true });
      el.preload = 'auto';
      el.src = el.dataset.src!;
      el.load();
    }));
  }
  return ready.get(el)!;
}
addEventListener('load', () =>
  setTimeout(() => (['anthony', 'bunny'] as const).forEach((who) => {
    const el = visibleLook(who);
    if (el) loadVideo(el).catch(() => {});
  }), 1500),
);

/** Whose video is on, from the click until it's over (including any wait for the video): when it will be. */
const busy = new Map<Who, Promise<void>>();

/** Plays `who`'s video in the picture that's showing; resolves once it's playing, with its fade timeline (wrapped:
 * a timeline is awaitable itself, and awaiting it would wait for the end). */
async function playLook(who: Who): Promise<{ tl: gsap.core.Timeline } | null> {
  const el = visibleLook(who);
  if (!el || reduced || busy.has(who)) return null;
  // Their hover glow goes meanwhile (CSS): it's drawn around the picture's pose.
  const spot = [...document.querySelectorAll<HTMLElement>(`[data-hotspot="${who}"]`)].find((b) => b.offsetParent !== null);
  let over!: () => void;
  busy.set(who, new Promise<void>((resolve) => (over = resolve)));
  const end = () => {
    busy.delete(who);
    if (spot) delete spot.dataset.video;
    over();
  };
  try {
    await loadVideo(el);
    el.currentTime = 0;
    await el.play();
  } catch {
    end();
    return null;
  }
  if (spot) spot.dataset.video = '';
  const tl = gsap
    .timeline({ onComplete: end })
    .to(el, { opacity: 1, duration: 0.35 })
    .to(el, { opacity: 0, duration: 0.45 }, el.duration - 0.2);
  return { tl };
}

let looking: gsap.core.Timeline | null = null;
async function glance() {
  // His video and the bunny's overlap (its raised ears go over his knee), so he waits for it to settle back down.
  await busy.get('bunny');
  looking = (await playLook('anthony'))?.tl ?? looking;
}

// The bunny's video: startled awake, a grumpy look round, and back to sleep. The "!" pops as its eyes open.
const EYES_OPEN = 0.375; // seconds into either picture's video (frame 9 of 24 a second)
let videoFailed = false;
async function wakeVideo() {
  const tl = (await playLook('bunny'))?.tl;
  if (!tl) {
    // It couldn't load or play: wake it by bending instead, from now on.
    videoFailed = true;
    bend();
    return;
  }
  setAwake(true);
  // Its video goes over its art and starts on the picture, so it stops breathing meanwhile (or its edge would tear).
  gsap.to(breathing, { k: 0, duration: 0.3, overwrite: true });
  // Sitting up, its head is higher than when it only lifts it, so the "!" pops higher: between its raised ears.
  tl.fromTo(startles, { opacity: 0, scale: 0.4, y: '-80%' }, { opacity: 1, scale: 1, y: '-120%', duration: 0.22, ease: 'back.out(3)' }, EYES_OPEN)
    .to(startles, { opacity: 0, y: '-150%', duration: 0.5, ease: 'sine.in' }, EYES_OPEN + 1)
    .call(() => {
      setAwake(false);
      gsap.to(breathing, { k: 1, duration: 1.2, overwrite: true });
    });
}

// ---------- Anthony blinks now and then ----------
const lids = document.querySelectorAll<HTMLElement>('[data-blink]'); // one per picture of the room
const blink = () => !looking?.isActive() && gsap.timeline().to(lids, { opacity: 1, duration: 0.06 }).to(lids, { opacity: 0, duration: 0.1 }, '+=0.08');
function blinkLater() {
  setTimeout(() => {
    if (!document.hidden) {
      blink();
      if (Math.random() < 0.2) setTimeout(blink, 320); // sometimes twice
    }
    blinkLater();
  }, 2500 + Math.random() * 4500);
}
if (!reduced) blinkLater();

// A sleepy ear flick every so often, and one when a tape clicks into the player.
function idleFlick() {
  setTimeout(() => {
    if (!isAwake() && !reduced && !document.hidden) flick(Math.random() < 0.5 ? 'earR' : 'earL', 3.5);
    idleFlick();
  }, 9000 + Math.random() * 14000);
}
idleFlick();

// "Stop music" quiets the room too: the speakers and the deck's glow rest while the music is stopped.
document.addEventListener('room:music', (e) => root.toggleAttribute('data-music-off', !(e as CustomEvent<boolean>).detail));

document.addEventListener('room:playing', (e) => {
  const slug = (e as CustomEvent<string | null>).detail;
  if (slug) {
    root.dataset.playing = slug;
    if (!isAwake()) flick('earL', 4); // the ear nearest the player
  } else delete root.dataset.playing;
});
