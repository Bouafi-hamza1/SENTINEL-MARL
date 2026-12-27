import { useLayoutEffect, useRef, useState } from "react";
import { Row, action } from "./data";
import {
  Radar,
  ShieldAlert,
  ShieldCheck,
  Crosshair,
  LockKeyhole,
  Wrench,
  TriangleAlert,
} from "lucide-react";

export function Rig({ server, state }: { server: boolean; state: string }) {
  const Glyph =
    {
      bad: ShieldAlert,
      ok: ShieldCheck,
      repair: Wrench,
      blocked: LockKeyhole,
      alert: TriangleAlert,
      unknown: Radar,
    }[state] || Radar;
  return (
    <svg viewBox="0 0 144 122" aria-hidden="true" className="rig">
      <g stroke="currentColor" strokeLinejoin="round">
        <path fill="#060f20" d="M5 86 72 56 139 86V94L72 120 5 94Z" />
        <path
          fill="currentColor"
          fillOpacity=".19"
          d="M5 86 72 56 139 86 72 113Z"
        />
        <path fill="none" strokeWidth="3" d="m13 91 25 10m68 0 25-10" />
        <ellipse
          cx="72"
          cy="84"
          rx="46"
          ry="17"
          fill="#081528"
          strokeDasharray="4 4"
        />
        {server ? (
          <g>
            {[2, 1, 0].map((j) => (
              <g key={j} transform={"translate(0 " + j * 21 + ")"}>
                <path fill="#0f2641" d="M35 22 73 7 110 22V42L73 57 35 42Z" />
                <path
                  fill="currentColor"
                  fillOpacity=".35"
                  d="M35 22 73 7 110 22 73 37Z"
                />
                <path fill="#071320" d="M73 37 110 22V42L73 57Z" />
                <path
                  strokeWidth="3"
                  d="m41 33 21 8m18 3 5-2m3-1 5-2m3-1 5-2"
                />
              </g>
            ))}
          </g>
        ) : (
          <>
            <path fill="#10253c" d="M63 62H81V81L95 87 72 96 49 87 63 81Z" />
            <path
              fill="#081121"
              strokeWidth="2"
              d="M21 12 29 7 124 14V69L117 75 21 68Z"
            />
            <path fill="#11273e" d="M21 12 117 19V75L21 68Z" />
            <path fill="#060e1c" d="M27 18 111 24V66L27 60Z" />
            <path
              opacity=".45"
              d="M31 27L49 28M31 32L42 33M31 37L46 38M86 52L107 53M86 57L99 58"
            />
            <Glyph x="52" y="25" height="34" width="34" strokeWidth={1.7} />
          </>
        )}
      </g>
    </svg>
  );
}
export function events(f: Row, p: Row, local: boolean, names: string[]) {
  const hits: { from: number; to: number }[] = [],
    cues: string[] = [],
    targets: number[] = [];
  names.forEach((name, i) => {
    const [bad, off] = f.state[i];
    if (!local && bad && !p?.state[i][0]) {
      const sources = [i - 1, i + 1].filter(
        (j) => p?.state[j]?.[0] && !f.state[j][1] && !off,
      );
      const from = sources.length === 1 ? sources[0] : -1;
      hits.push({ from, to: i });
      cues.push(from >= 0 ? names[from] + " → " + name : "Intrusion · " + name);
    }
    if (f.alerts[i] && !p?.alerts[i]) targets.push(i);
  });
  const orders = [0, 1].flatMap((z) => {
    const a = f.actions?.["zone_" + z];
    if (!a) return [];
    const i = z * 3 + ((a - 1) % 3);
    return [{ i, label: action(a, 3).split(" · ")[0] + " · " + names[i] }];
  });
  const clean = names.filter((_, i) => p?.state[i][2] && !f.state[i][2]);
  const text = [
    ...cues,
    ...orders.map((o) => o.label),
    ...clean.map((n) => "Restauration terminée · " + n),
    ...targets.map((i) => "Alerte · " + names[i]),
  ];
  return {
    hits,
    orders,
    targets,
    text:
      text.join("   /   ") ||
      (f.t ? "Surveillance en cours" : "Initialisation des capteurs"),
  };
}
type Point = { x: number; y: number };
export function Circuit({
  frame,
  event,
}: {
  frame: Row;
  event: ReturnType<typeof events>;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const [points, set] = useState<Point[]>([]);
  useLayoutEffect(() => {
    const root = ref.current!.parentElement!;
    const nodes = Array.from(root.querySelectorAll(".device"));
    function measure() {
      const b = root.getBoundingClientRect();
      set(
        nodes.map((n) => {
          const r = n.getBoundingClientRect();
          return {
            x: r.left - b.left + r.width / 2,
            y: r.top - b.top + r.height * 0.71,
          };
        }),
      );
    }
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    nodes.forEach((n) => observer.observe(n));
    measure();
    return () => observer.disconnect();
  }, []);
  return (
    <svg ref={ref} className="circuit" aria-hidden="true">
      {points.slice(1).map((b, i) => {
        const a = points[i],
          cut = frame.state[i][1] || frame.state[i + 1][1];
        const hit = event.hits.find(
          (h) => h.from >= 0 && Math.min(h.from, h.to) === i,
        );
        const [u, v] = hit?.from === i + 1 ? [b, a] : [a, b];
        const y = (u.y + v.y) / 2;
        const d =
          "M" +
          u.x +
          " " +
          u.y +
          (Math.abs(u.y - v.y) > 50
            ? " V" + y + " H" + v.x + " V" + v.y
            : " L" + v.x + " " + v.y);
        return (
          <g key={i}>
            <path d={d} className={cut ? "cut" : "wire"} />
            {hit && <path pathLength={1} d={d} className="strike" />}
          </g>
        );
      })}
    </svg>
  );
}
export function Signal({
  event,
  t,
}: {
  event: ReturnType<typeof events>;
  t: number;
}) {
  const Icon = event.hits.length ? Crosshair : Radar;
  return (
    <div
      role="status"
      className={
        "signal " +
        (event.hits.length ? "danger" : event.targets.length ? "warning" : "")
      }
    >
      <Icon size={19} />
      <b>TOUR {String(t).padStart(2, "0")}</b>
      <span>{event.text}</span>
    </div>
  );
}
