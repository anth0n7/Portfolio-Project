import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import Cassette, { type LabelArt, type LabelName } from './Cassette';
import { TALL_QUERY, activeScene, at as atIn, type Box } from './scene';
import { cueTrack, fadeInTrack, isMusicOn, playMusic, sfx, stopMusic, stopTrack } from './sound';
import type { Track } from '../../data/music';

export type Tape = {
  slug: string;
  title: string;
  kind: string;
  label: LabelName;
  art: LabelArt;
  summary: string;
  highlights: string[];
  links: { label: string; href: string }[];
  tags: { label: string; items: string[] };
  sections: { heading: string; lines: string[] }[];
  shots: { src: string; alt: string; caption: string; placeholder: boolean }[];
  caseStudy?: string;
  track?: Track;
};

// idle: tapes tucked in the shelf. picking: tapes lined up under the Projects sign.
// loading/ejecting: a tape is flying. open: a tape is in the player and its panel is showing.
type Phase = 'idle' | 'picking' | 'loading' | 'open' | 'ejecting';

// Positions come from whichever picture of the room is showing (the wide or the tall one).
const scene = () => activeScene();
const at = (b: Box) => atIn(b, scene());
const topOf = (y: number) => `${(y / scene().H) * 100}%`;
/** Where tape i lines up when the shelf is opened. The picture covers the screen, so on a screen wider than the
 *  picture for its height (a tablet held upright) its bottom is cut off: then the row moves up to stay on screen,
 *  above the hint bar. */
function pickerSlot(i: number, count: number): Box {
  const s = scene();
  const slot = s.pickerSlot(i);
  const room = document.querySelector('.room-scene')?.getBoundingClientRect();
  if (!room?.height) return slot;
  const bar = document.querySelector('footer.room-ui')?.getBoundingClientRect().top ?? innerHeight;
  const lowest = s.pickerSlot(count - 1);
  const limit = ((Math.min(bar, innerHeight) - 8 - room.top) / room.height) * s.H;
  return { ...slot, y: slot.y + Math.min(0, limit - (lowest.y + lowest.h)) };
}
/** The room object with this id in the picture that's showing. */
const hotspot = (id: string) =>
  [...document.querySelectorAll<HTMLElement>(`[data-hotspot="${id}"]`)].find((e) => e.offsetParent !== null);
const announce = (name: string, detail: unknown) => document.dispatchEvent(new CustomEvent(name, { detail }));

function setTapeParam(slug: string | null) {
  const url = new URL(location.href);
  if (slug) url.searchParams.set('tape', slug);
  else url.searchParams.delete('tape');
  history.replaceState(null, '', url);
}

/** Stops the tape's music, or plays it again. */
function MusicButton({ track }: { track: Track }) {
  const [on, setOn] = useState(isMusicOn);
  useEffect(() => {
    const changed = (e: Event) => setOn((e as CustomEvent<boolean>).detail);
    document.addEventListener('room:music', changed);
    return () => document.removeEventListener('room:music', changed);
  }, []);
  return (
    <button type="button" className="room-btn" onClick={() => (on ? stopMusic() : playMusic(track.file))}>
      <svg viewBox="0 0 16 16" className="size-3" aria-hidden="true">
        <path d={on ? 'M3.5 3.5h9v9h-9Z' : 'M4.5 2.5 13 8l-8.5 5.5Z'} fill="currentColor" />
      </svg>
      {on ? 'Stop music' : 'Play music'}
    </button>
  );
}

/** The music's credit, which Uppbeat requires. Kept small and quiet. */
const Credit = ({ track, className }: { track: Track; className: string }) => (
  <p className={`text-[11px] leading-snug text-lilac/45 ${className}`}>
    <span aria-hidden="true">♪ </span>
    {track.title} by {track.artist}, from{' '}
    <a href={track.page} target="_blank" rel="noopener noreferrer" className="underline decoration-lilac/25 underline-offset-2 hover:text-lilac">
      Uppbeat
    </a>
  </p>
);

type Sheet = { html: string; title: string };
type HistoryMove = 'push' | 'replace' | 'none';

export default function Tapes({ tapes }: { tapes: Tape[] }) {
  const [phase, setPhaseState] = useState<Phase>('idle');
  const [current, setCurrent] = useState<string | null>(null);
  const phaseRef = useRef<Phase>('idle');
  const currentRef = useRef<string | null>(null);
  const els = useRef(new Map<string, HTMLButtonElement>());
  const panel = useRef<HTMLElement>(null);
  const speed = useRef(1); // 0 when the visitor prefers reduced motion
  // A case study opened over the room, so the tape keeps playing (see openCase).
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const sheetOpen = useRef(false);
  const roomTitle = useRef('');

  const setPhase = (p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
    document.documentElement.dataset.tapes = p;
  };
  const choose = (slug: string | null) => {
    currentRef.current = slug;
    setCurrent(slug);
  };
  const el = (slug: string) => els.current.get(slug)!;
  const all = () => tapes.map((t) => el(t.slug));
  const k = () => speed.current;

  // Start with every tape tucked in the shelf, or with the linked tape already in the player (?tape=slug).
  // A linked tape doesn't play sound: that waits for the visitor's own click.
  useLayoutEffect(() => {
    speed.current = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1;
    gsap.set(all(), { ...at(scene().SHELF_HOME), autoAlpha: 0 });
    const linked = new URLSearchParams(location.search).get('tape');
    if (linked && els.current.has(linked)) {
      gsap.set(el(linked), { ...at(scene().DECK), autoAlpha: 1 });
      choose(linked);
      setPhase('open');
      announce('room:playing', linked);
      announce('room:look', scene().LOOK.player);
    }
  }, []);

  // Turning a phone (or resizing a window) can swap pictures: put each tape where it belongs in the new one.
  useEffect(() => {
    const tall = matchMedia(TALL_QUERY);
    const replace = () => {
      const s = scene();
      gsap.killTweensOf(all());
      tapes.forEach((t, i) => {
        const p = phaseRef.current;
        const here = p === 'picking' ? pickerSlot(i, tapes.length) : currentRef.current === t.slug && p !== 'idle' ? s.DECK : s.SHELF_HOME;
        gsap.set(el(t.slug), { ...at(here), rotation: 0, scale: 1 });
      });
    };
    tall.addEventListener('change', replace);
    return () => tall.removeEventListener('change', replace);
  }, []);

  // Each movement of the tapes first stops any still running, so quick clicks can't leave two fighting over them.
  const openPicker = () => {
    gsap.killTweensOf(all());
    setPhase('picking');
    sfx('pick');
    announce('room:look', scene().LOOK.picker);
    gsap.to(all(), {
      duration: 0.45 * k(),
      stagger: 0.07 * k(),
      ease: 'back.out(1.4)',
      left: (i: number) => at(pickerSlot(i, tapes.length)).left,
      top: (i: number) => at(pickerSlot(i, tapes.length)).top,
      width: at(scene().pickerSlot(0)).width,
      height: at(scene().pickerSlot(0)).height,
      autoAlpha: 1,
      onComplete: () => all()[0]?.focus({ preventScroll: true }),
    });
  };

  const closePicker = () => {
    gsap.killTweensOf(all());
    setPhase('idle');
    gsap.to(all(), { ...at(scene().SHELF_HOME), autoAlpha: 0, duration: 0.3 * k(), stagger: 0.04 * k(), ease: 'power2.in' });
  };

  // Fly a tape along an arc, from wherever it is to `to`.
  const fly = (t: HTMLElement, to: Box, fade: boolean) => {
    const fromY = (t.offsetTop / t.parentElement!.offsetHeight) * scene().H;
    const peak = Math.min(fromY, to.y) - 130;
    const tl = gsap.timeline();
    tl.to(t, { left: at(to).left, width: at(to).width, height: at(to).height, duration: 0.85 * k(), ease: 'power1.inOut' }, 0)
      .to(t, { top: topOf(peak), rotation: -8, duration: 0.42 * k(), ease: 'power2.out' }, 0)
      .to(t, { top: topOf(to.y), rotation: 0, duration: 0.43 * k(), ease: 'power2.in' }, 0.42 * k());
    if (fade) tl.to(t, { autoAlpha: 0, duration: 0.15 * k() }, '>-0.1');
    return tl;
  };

  const load = (slug: string) => {
    gsap.killTweensOf(all());
    setPhase('loading');
    choose(slug);
    cueTrack(tapes.find((t) => t.slug === slug)?.track?.file);
    announce('room:look', scene().LOOK.player);
    const others = tapes.filter((t) => t.slug !== slug).map((t) => el(t.slug));
    gsap.to(others, { ...at(scene().SHELF_HOME), autoAlpha: 0, duration: 0.3 * k(), ease: 'power2.in' });
    fly(el(slug), scene().DECK, false)
      .call(() => sfx('load'))
      .to(el(slug), { scale: 0.9, duration: 0.07 * k(), yoyo: true, repeat: 1 }) // clunk into the deck
      .call(() => {
        setTapeParam(slug);
        setPhase('open');
        announce('room:playing', slug);
        fadeInTrack();
      });
  };

  const eject = () => {
    const slug = currentRef.current;
    if (phaseRef.current !== 'open' || !slug) return;
    setPhase('ejecting');
    sfx('eject');
    stopTrack();
    announce('room:playing', null);
    gsap
      .timeline()
      .to(panel.current, { y: 24, autoAlpha: 0, duration: 0.25 * k(), ease: 'power2.in' })
      .add(fly(el(slug), scene().SHELF_HOME, true))
      .call(() => {
        setTapeParam(null);
        choose(null);
        setPhase('idle');
        hotspot('shelf')?.focus({ preventScroll: true });
      });
  };

  // "Read the full story" opens the case study over the room instead of leaving it, so the music carries on. It
  // shows the case study page's own content, and the address changes to the page's, so it can be shared or
  // reloaded (which opens the page itself). Back, Escape or "Back to the room" close it.
  const openCase = async (href: string, move: HistoryMove) => {
    let main: Element | null = null;
    let title = '';
    try {
      const res = await fetch(href);
      const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
      main = res.ok ? doc.querySelector('main') : null;
      title = doc.title;
    } catch {
      // Offline or failed: go to the page instead.
    }
    if (!main) {
      location.href = href;
      return;
    }
    main.querySelector('a[href^="/?tape="]')?.remove(); // its link back to the room: the sheet has its own
    if (move === 'push') history.pushState({ caseSheet: true }, '', href);
    else if (move === 'replace') history.replaceState({ caseSheet: true }, '', href);
    if (!sheetOpen.current) roomTitle.current = document.title;
    document.title = title;
    sheetOpen.current = true;
    setSheet({ html: main.innerHTML, title });
  };
  const hideCase = () => {
    if (!sheetOpen.current) return;
    sheetOpen.current = false;
    document.title = roomTitle.current;
    setSheet(null);
    requestAnimationFrame(() => document.querySelector<HTMLElement>('.tape-panel .read-more')?.focus({ preventScroll: true }));
  };
  const closeCase = () => (history.state?.caseSheet ? history.back() : hideCase()); // Back closes it (popstate)
  const onSheetClick = (e: React.MouseEvent) => {
    const a = (e.target as Element).closest('a');
    const href = a?.getAttribute('href') ?? '';
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (href.startsWith('/projects/')) {
      e.preventDefault();
      void openCase(href, 'replace'); // "Next project" opens in the sheet too
    } else if (href === '/') {
      e.preventDefault();
      closeCase();
    }
  };
  useEffect(() => {
    const onPop = () => {
      if (history.state?.caseSheet) void openCase(location.pathname, 'none');
      else hideCase();
    };
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, []);
  // While it's open, the room behind it can't be reached with the keyboard or a screen reader.
  useEffect(() => {
    if (!sheet) return;
    const behind = [...document.body.children].filter((e) => e !== sheetRef.current && !e.hasAttribute('inert'));
    behind.forEach((e) => e.setAttribute('inert', ''));
    return () => behind.forEach((e) => e.removeAttribute('inert'));
  }, [!!sheet]);
  useLayoutEffect(() => {
    if (!sheet || !sheetRef.current) return;
    sheetRef.current.scrollTop = 0;
    const h1 = sheetRef.current.querySelector<HTMLElement>('h1');
    h1?.setAttribute('tabindex', '-1');
    h1?.focus({ preventScroll: true });
  }, [sheet]);

  // The room's objects (Room.astro) announce clicks as `room:select` events.
  useEffect(() => {
    const onSelect = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      const p = phaseRef.current;
      if (id !== 'shelf' && id !== 'player') return;
      if (p === 'idle') openPicker();
      else if (p === 'picking' && id === 'shelf') closePicker();
      else if (p === 'open') panel.current?.querySelector<HTMLElement>('h2')?.focus();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (sheetOpen.current) closeCase();
      else if (phaseRef.current === 'open') eject();
      else if (phaseRef.current === 'picking') {
        closePicker();
        hotspot('shelf')?.focus({ preventScroll: true });
      }
    };
    // Clicking anywhere else in the room puts the tapes back. (Not the shelf or player: the same click that
    // opened the tapes reaches here too, and must not close them again.)
    const onClick = (e: MouseEvent) => {
      if (phaseRef.current !== 'picking') return;
      const t = e.target as Element;
      if (!t.closest('.tape, [data-hotspot="shelf"], [data-hotspot="player"], [data-opens="shelf"]')) closePicker();
    };
    // The name in the corner (client.ts) puts everything away.
    const onReset = () => {
      if (phaseRef.current === 'open') eject();
      else if (phaseRef.current === 'picking') closePicker();
    };
    document.addEventListener('room:select', onSelect);
    document.addEventListener('room:reset', onReset);
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('room:select', onSelect);
      document.removeEventListener('room:reset', onReset);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
    };
  });

  // The panel rises in once a tape is playing, and takes focus.
  useLayoutEffect(() => {
    if (phase !== 'open' || !panel.current) return;
    panel.current.scrollTop = 0;
    gsap.fromTo(panel.current, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4 * k(), ease: 'power2.out' });
    panel.current.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }, [phase === 'open', current]);

  const tape = tapes.find((t) => t.slug === current);
  const showPanel = tape && (phase === 'open' || phase === 'ejecting');

  return (
    <>
      <div className="pointer-events-none absolute inset-0" role="group" aria-label="Cassette tapes">
        {tapes.map((t) => {
          const loaded = current === t.slug && phase === 'open';
          return (
            <button
              key={t.slug}
              ref={(n) => {
                if (n) els.current.set(t.slug, n);
              }}
              type="button"
              className={`tape pointer-events-auto absolute ${loaded ? 'in-deck' : ''}`}
              aria-label={loaded ? `Eject ${t.title}` : `Play ${t.title}`}
              onClick={(e) => e.detail <= 1 && (loaded ? eject() : phaseRef.current === 'picking' && load(t.slug))}
            >
              <Cassette title={t.title} label={t.label} art={t.art} playing={loaded} className="size-full" />
            </button>
          );
        })}
      </div>

      {showPanel &&
        createPortal(
          <section ref={panel} role="dialog" aria-labelledby="tape-title" className="tape-panel">
            <header className="flex items-start gap-4">
              <Cassette title={tape.title} label={tape.label} art={tape.art} playing={phase === 'open'} className="w-28 shrink-0 sm:w-32" />
              <div className="min-w-0 flex-1 pt-0.5">
                <p className="font-mono text-[11px] uppercase tracking-[.16em] text-lilac/70">{tape.kind}</p>
                <h2 id="tape-title" tabIndex={-1} className="font-hand text-[2rem] leading-none text-paper outline-none">
                  {tape.title}
                </h2>
                {tape.track && (
                  <div className="mt-2.5">
                    <MusicButton track={tape.track} />
                  </div>
                )}
              </div>
              <button type="button" onClick={eject} className="room-btn shrink-0" aria-label={`Eject ${tape.title}`}>
                <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
                  <path d="M8 3 L13 9 H3 Z M3 11.5 H13 V13.5 H3 Z" fill="currentColor" />
                </svg>
                Eject
              </button>
            </header>

            <p className="mt-5 text-[1.02rem] leading-relaxed text-paper/90">{tape.summary}</p>

            {tape.links.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {tape.links.map((l, i) => {
                  const external = l.href.startsWith('http');
                  return (
                    <a
                      key={l.href}
                      href={l.href}
                      className={i === 0 ? 'room-link room-link-primary' : 'room-link'}
                      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    >
                      {l.label}
                      {external && <span aria-hidden="true"> ↗</span>}
                    </a>
                  );
                })}
              </div>
            )}

            {tape.highlights.length > 0 && (
              <ul className="mt-6 grid gap-2.5">
                {tape.highlights.map((h) => (
                  <li key={h} className="flex gap-2.5 leading-relaxed text-paper/85">
                    <span aria-hidden="true" className="mt-[0.55em] size-1.5 shrink-0 rotate-45 bg-lilac" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            )}

            {tape.sections.map((s) => (
              <div key={s.heading} className="mt-6">
                <h3 className="font-hand text-xl text-lilac">{s.heading}</h3>
                {s.lines.map((line) => (
                  <p key={line} className="mt-1 leading-relaxed text-paper/80">
                    {line}
                  </p>
                ))}
              </div>
            ))}

            {tape.tags.items.length > 0 && (
              <div className="mt-6">
                <h3 className="font-hand text-xl text-lilac">{tape.tags.label}</h3>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {tape.tags.items.map((t) => (
                    <li key={t} className="rounded-md border border-lilac/25 bg-ink/40 px-2 py-0.5 font-mono text-xs text-paper/75">
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {tape.shots.length > 0 && (
              <div className="mt-7 grid gap-5">
                {tape.shots.map((s) => (
                  <figure key={s.src}>
                    <div className="relative">
                      <img src={s.src} alt={s.alt} loading="lazy" className="w-full rounded-lg border-2 border-ink" />
                      {s.placeholder && <span className="placeholder-tag">Placeholder: old screenshot</span>}
                    </div>
                    {s.caption && <figcaption className="mt-2 text-sm leading-relaxed text-paper/65">{s.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            )}

            {tape.caseStudy && (
              <a
                href={tape.caseStudy}
                className="read-more room-link mt-7 w-full justify-center"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab or window: the page itself
                  e.preventDefault();
                  void openCase(tape.caseStudy!, 'push');
                }}
              >
                Read the full story
              </a>
            )}

            {tape.track && <Credit track={tape.track} className="music-credit mt-6" />}
          </section>,
          document.body,
        )}

      {sheet &&
        createPortal(
          <section ref={sheetRef} role="dialog" aria-modal="true" aria-label={sheet.title} className="case-sheet" onClick={onSheetClick}>
            <div className="case-bar">
              <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
                <button type="button" className="room-btn" onClick={closeCase}>
                  ← Back to the room
                </button>
                {tape?.track && (
                  <div className="ml-auto flex items-center gap-3">
                    <Credit track={tape.track} className="hidden sm:block" />
                    <MusicButton track={tape.track} />
                  </div>
                )}
              </div>
              {tape?.track && <Credit track={tape.track} className="px-5 pb-2 sm:hidden" />}
            </div>
            <div className="mx-auto max-w-5xl px-5 pb-24 pt-8" dangerouslySetInnerHTML={{ __html: sheet.html }} />
          </section>,
          document.body,
        )}
    </>
  );
}
