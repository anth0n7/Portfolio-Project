// Where everything in the room sits. There are two pictures of the room: a wide one for wide screens and a tall
// one for phones and other tall screens. Each picture has its own coordinates, in its own pixels; every layer and
// click area in it uses them, so they stay lined up at any screen size. layers.json is written by
// art/room/layers.py; the rest is placed here by hand.
import layers from './layers.json';

export type SceneName = 'wide' | 'tall';
export type Box = { x: number; y: number; w: number; h: number };
export type Layer = Box & { hit?: string };
export type LayerName = keyof typeof layers.wide.layers;

export type Scene = {
  name: SceneName;
  W: number;
  H: number;
  layer: (name: LayerName) => Layer;
  lights: (Box & { off: string })[];
  /** The bunny's movements this picture has bend maps for (see client.ts). */
  bends: string[];
  /** Where a loaded tape sits: around the player's painted cassette window. Room.astro's CSS tilts and clips it. */
  DECK: Box;
  /** Where the tapes line up when the shelf is opened. */
  pickerSlot: (i: number) => Box;
  /** Where the tapes tuck away when they're put back: inside the shelf. */
  SHELF_HOME: Box;
  /** Points a tall screen pans to (it shows only part of the room), so what's being used is on screen. */
  LOOK: { shelf: number; player: number; anthony: number; picker: number };
  /** The "Projects" note, with its arrow down to the shelf. */
  sign: Box;
  glows: { lamp: Box; plus: Box; moon: Box; deck: Box };
  /** On touch screens, where a small ring shows that Anthony and the bunny can be tapped (until they have been). */
  rings: Record<'anthony' | 'bunny', { x: number; y: number }>;
  /** Lamp off: where the bulb goes dark, where the darkness centres, and the moonbeam's shape. */
  night: { bulb: Box; dim: string; beam: string };
};

const make = (name: SceneName, s: Omit<Scene, 'name' | 'W' | 'H' | 'layer' | 'lights' | 'bends'>): Scene => {
  const data = layers[name];
  return {
    name,
    W: data.width,
    H: data.height,
    layer: (n) => data.layers[n],
    lights: data.lights,
    bends: data.bends,
    ...s,
  };
};

export const SCENES: Record<SceneName, Scene> = {
  wide: make('wide', {
    DECK: { x: 332, y: 562, w: 76, h: 60 },
    pickerSlot: (i) => ({ x: 1266, y: 334 + i * 100, w: 150, h: 94 }), // a column under the Projects sign
    SHELF_HOME: { x: 1470, y: 430, w: 150, h: 94 },
    LOOK: { shelf: 1390, player: 330, anthony: 800, picker: 1390 },
    sign: { x: 1236, y: 250, w: 234, h: 178 },
    glows: {
      lamp: { x: 0, y: 120, w: 420, h: 460 },
      plus: { x: 1455, y: 300, w: 140, h: 140 },
      moon: { x: 1062, y: 82, w: 120, h: 120 },
      deck: { x: 300, y: 540, w: 140, h: 95 },
    },
    rings: { anthony: { x: 800, y: 500 }, bunny: { x: 1272, y: 745 } }, // his chest, the bunny's back
    night: { bulb: { x: 120, y: 290, w: 150, h: 120 }, dim: 'ellipse 40% 55% at 12% 42%', beam: 'polygon(47% 52%, 73% 52%, 86% 100%, 38% 100%)' },
  }),
  tall: make('tall', {
    DECK: { x: 166, y: 866, w: 57, h: 60 },
    pickerSlot: (i) => ({ x: 110 + (i % 3) * 245, y: 1335 + Math.floor(i / 3) * 160, w: 220, h: 141 }), // a row on the rug
    SHELF_HOME: { x: 760, y: 900, w: 150, h: 96 },
    LOOK: { shelf: 830, player: 185, anthony: 470, picker: 470 },
    sign: { x: 560, y: 700, w: 210, h: 160 },
    glows: {
      lamp: { x: -41, y: 470, w: 380, h: 420 },
      plus: { x: 745, y: 742, w: 135, h: 135 },
      moon: { x: 580, y: 362, w: 120, h: 120 },
      deck: { x: 140, y: 845, w: 110, h: 105 },
    },
    rings: { anthony: { x: 470, y: 930 }, bunny: { x: 790, y: 1220 } },
    night: { bulb: { x: 70, y: 625, w: 130, h: 110 }, dim: 'ellipse 70% 32% at 14% 41%', beam: 'polygon(46% 50%, 77% 50%, 92% 100%, 32% 100%)' },
  }),
};

/** Tall screens get the tall picture. */
export const TALL_QUERY = '(orientation: portrait)';
export const activeScene = () => SCENES[matchMedia(TALL_QUERY).matches ? 'tall' : 'wide'];

const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;

/** Position of a box in a scene, as CSS percentages. */
export const at = (b: Box, s: Scene) => ({ left: pct(b.x, s.W), top: pct(b.y, s.H), width: pct(b.w, s.W), height: pct(b.h, s.H) });
export const atStyle = (b: Box, s: Scene) => Object.entries(at(b, s)).map(([k, v]) => `${k}:${v}`).join(';');
/** Position of `inner` inside `outer`, as CSS percentages of `outer`. */
export const within = (inner: Box, outer: Box) =>
  `left:${pct(inner.x - outer.x, outer.w)};top:${pct(inner.y - outer.y, outer.h)};width:${pct(inner.w, outer.w)};height:${pct(inner.h, outer.h)}`;
