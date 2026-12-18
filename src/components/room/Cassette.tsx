// A cassette from Anthony's cassette designs (made by art/room/tapes.py): the label art, with the tape's name
// lettered where the design's own name was, in the same small-caps hand. The reels spin while `playing` is true.
import labels from './tape-labels.json';

export type LabelName = keyof typeof labels.labels;
/** Image URLs for one label design: the cassette, then its left and right reel hubs. */
export type LabelArt = { src: string; reels: string[] };
type Props = { title: string; label: LabelName; art: LabelArt; playing?: boolean; className?: string };

const { width: W, height: H, font } = labels;
const widths: Record<string, number> = font.widths;
/** How wide a name is at a font size of 1, from the font's own character widths. */
const measure = (s: string) => [...s].reduce((sum, c) => sum + (widths[c] ?? font.average), 0);
// The printed names in the designs have capitals about this tall, in label pixels.
const CAPS = 50;

export default function Cassette({ title, label, art, playing = false, className }: Props) {
  const { name, reels } = labels.labels[label];
  const size = Math.min(CAPS / font.capHeight, (name.w * 0.94) / measure(title));
  const cx = name.x + name.w / 2;
  const baseline = name.y + name.h / 2 + (font.capHeight * size) / 2;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`cassette ${className ?? ''} ${playing ? 'is-playing' : ''}`} aria-hidden="true">
      <image href={art.src} width={W} height={H} />
      {reels.map((r, i) => (
        <image key={i} className="reel" href={art.reels[i]} x={r.x - r.r} y={r.y - r.r} width={2 * r.r} height={2 * r.r} />
      ))}
      <text
        x={cx}
        y={baseline}
        textAnchor="middle"
        fontSize={size}
        fill={name.color}
        fontFamily={`'${font.family}', 'Patrick Hand', cursive`}
        transform={`rotate(-1.5 ${cx} ${baseline})`}
      >
        {title}
      </text>
    </svg>
  );
}
