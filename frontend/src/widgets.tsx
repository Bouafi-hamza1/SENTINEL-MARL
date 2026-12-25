import { useEffect, useRef, useState } from "react";
import {
  ReactFlow,
  Controls,
  Background,
  MiniMap,
  Handle,
  Position,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Monitor,
  Server,
  ShieldCheck,
  Download,
  Maximize2,
  X,
} from "lucide-react";
import * as echarts from "echarts";
import { Row, names, action, label } from "./data";

export function Chart({
  title,
  values,
  bars = false,
  labels,
  color = "#22d3ee",
  series,
}: {
  title: string;
  values: number[];
  bars?: boolean;
  labels?: string[];
  color?: string;
  series?: Row[];
}) {
  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.ECharts | null>(null);
  useEffect(() => {
    const c = echarts.init(el.current!);
    chart.current = c;
    const ro = new ResizeObserver(() => c.resize());
    ro.observe(el.current!);
    return () => {
      ro.disconnect();
      c.dispose();
    };
  }, []);
  useEffect(() => {
    chart.current?.setOption(
      {
        animation: false,
        textStyle: { fontFamily: "Inter Variable", color: "#94a3b8" },
        grid: { left: 51, right: 19, top: 22, bottom: 35 },
        tooltip: { trigger: "axis", confine: true },
        xAxis: {
          type: "category",
          data: labels || values.map((_, i) => i + 1),
          axisLabel: { fontSize: 10, hideOverlap: true },
        },
        yAxis: {
          type: "value",
          scale: true,
          splitLine: { lineStyle: { color: "#7188a329" } },
          axisLabel: { formatter: (v: number) => Number(v.toPrecision(3)) },
        },
        series: series || [
          {
            type: bars ? "bar" : "line",
            itemStyle: { color, borderRadius: 4 },
            showSymbol: values.length < 12,
            barMaxWidth: 36,
            data: values,
            areaStyle: bars
              ? undefined
              : {
                  color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                    { offset: 0, color: color + "45" },
                    { offset: 1, color: color + "00" },
                  ]),
                },
          },
        ],
      },
      true,
    );
  }, [values, labels, series]);
  return (
    <section>
      <h3>
        {title}
        <button
          aria-label={"Exporter " + title}
          onClick={() => {
            const a = document.createElement("a");
            a.download = title + ".png";
            a.href = chart.current!.getDataURL({
              pixelRatio: 2,
              backgroundColor: "#111b2b",
            });
            a.click();
          }}
        >
          <Download size={14} />
        </button>
      </h3>
      <div
        className="chart"
        ref={el}
        role="img"
        aria-label={title + " · " + values.length + " mesures"}
      />
      {!values.length && <p>Aucune mesure disponible</p>}
    </section>
  );
}
export function Field({
  title,
  value,
  onChange,
  options,
  min,
  max,
  step = 1,
}: {
  title: string;
  value: any;
  onChange: (x: any) => void;
  options?: any[];
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <label>
      {title}
      {options ? (
        <select
          value={value}
          onChange={(e) =>
            onChange(
              typeof value === "number"
                ? Number(e.target.value)
                : e.target.value,
            )
          }
        >
          {options.map((x) => (
            <option key={x} value={x}>
              {label[x] || x}
            </option>
          ))}
        </select>
      ) : (
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(+e.target.value)}
        />
      )}
    </label>
  );
}
export function fields(data: Row, set: (d: any) => void) {
  return (
    key: string,
    title: string,
    options?: any[],
    step = 1,
    min = 0,
    max?: number,
  ) => (
    <Field
      key={key}
      title={title}
      value={data[key]}
      options={options}
      min={min}
      max={max}
      step={step}
      onChange={(v) => set({ ...data, [key]: v })}
    />
  );
}

function Zone({ data: d }: { data: Row }) {
  return (
    <div className="zone">
      <Handle
        type="target"
        position={d.reverse ? Position.Right : Position.Left}
      />
      <Handle id="top" type="target" position={Position.Top} />
      <Handle id="ring" type="target" position={Position.Left} />
      <div className="zone-title">
        <ShieldCheck size={17} />
        {d.name}
        <b>A{d.i + 1}</b>
      </div>
      <div className="hosts">
        {d.hosts.map((r: Row) => (
          <button
            key={r.id}
            title={r.info}
            className={"nodrag " + r.status}
            onClick={() => d.select(r.id)}
          >
            {r.critical ? <Server size={20} /> : <Monitor size={20} />}H
            {r.local}
          </button>
        ))}
      </div>
      <Handle
        type="source"
        position={d.reverse ? Position.Left : Position.Right}
      />
      <Handle id="down" type="source" position={Position.Bottom} />
    </div>
  );
}
const nodeTypes = { zone: Zone };
const statuses: Row = {
  ok: "Sain",
  risk: "Compromis",
  warn: "Alerte",
  off: "Isolé",
  busy: "Restauration",
  unknown: "Sans alerte",
};
export function Network({
  frame: f,
  env,
  large = false,
}: {
  frame: Row;
  env: Row;
  large?: boolean;
}) {
  const [chosen, select] = useState(-1),
    [view, setView] = useState(-1),
    [filter, setFilter] = useState(""),
    [full, expand] = useState(false);
  const h = env.hosts,
    n = env.subnets,
    cols = n <= 4 ? 2 : 4;
  const rows = f.state.map(
    ([bad, off, busy, critical]: number[], id: number) => {
      const status = busy
        ? "busy"
        : off
          ? "off"
          : view < 0 && bad
            ? "risk"
            : f.alerts[id]
              ? "warn"
              : view < 0
                ? "ok"
                : "unknown";
      return {
        status,
        id,
        critical,
        local: (id % h) + 1,
        info:
          "Zone " +
          (1 + Math.floor(id / h)) +
          " · H" +
          (1 + (id % h)) +
          " · " +
          statuses[status],
      };
    },
  );
  const nodes = Array.from({ length: n }, (_, i) => ({
    id: String(i),
    type: "zone",
    position: {
      x: (Math.floor(i / cols) % 2 ? cols - 1 - (i % cols) : i % cols) * 340,
      y: Math.floor(i / cols) * (h > 5 ? 245 : 185),
    },
    data: {
      name: names[i] || "Zone " + (i + 1),
      hosts: rows
        .slice(i * h, i * h + h)
        .filter((r: Row) => !filter || r.status === filter),
      i,
      reverse: Math.floor(i / cols) % 2 === 1,
      select,
    },
  })).filter((v) => view < 0 || +v.id === view);
  const edges =
    view >= 0
      ? []
      : Array.from(
          { length: n - 1 + Number(env.topology === "ring" && n > 2) },
          (_, i) => ({
            id: "e" + i,
            source: String(i),
            target: String((i + 1) % n),
            sourceHandle:
              (i + 1) % cols === 0 && i < n - 1 ? "down" : undefined,
            targetHandle:
              i === n - 1 ? "ring" : (i + 1) % cols === 0 ? "top" : undefined,
            animated: !!f.messages,
            style: {
              stroke: f.messages ? "#a78bfa" : "#507492",
              strokeWidth: 2,
            },
          }),
        );
  const r = rows[chosen];
  return (
    <section
      className={"network " + (large ? "large " : "") + (full ? "full" : "")}
    >
      <h3>
        Topologie du réseau{" "}
        <span className="line">
          {large && (
            <>
              <select
                aria-label="Point de vue"
                value={view}
                onChange={(e) => {
                  setView(+e.target.value);
                  select(-1);
                }}
              >
                <option value={-1}>Vue globale</option>
                {Array.from({ length: n }, (_, i) => (
                  <option key={i} value={i}>
                    Agent {i + 1}
                  </option>
                ))}
              </select>
              <select
                aria-label="État"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="">Tous les états</option>
                {Object.keys(statuses).map((s) => (
                  <option key={s} value={s}>
                    {statuses[s]}
                  </option>
                ))}
              </select>
            </>
          )}
          <button aria-label="Plein écran" onClick={() => expand(!full)}>
            {full ? <X /> : <Maximize2 />}
          </button>
        </span>
      </h3>
      <div className="map">
        <ReactFlow
          key={[n, h, view, full].join()}
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.13 }}
          minZoom={0.1}
          nodesDraggable={false}
          nodesConnectable={false}
        >
          <Background color="#536580" gap={19} size={1} />
          <Controls showInteractive={false} />
          {large && n > 4 && <MiniMap pannable zoomable />}
        </ReactFlow>
        {r && (view < 0 || Math.floor(chosen / h) === view) && (
          <aside className="detail">
            <button onClick={() => select(-1)}>
              <X size={14} />
            </button>
            <strong>{r.info}</strong>
            <p>
              {r.critical ? "Service critique" : "Poste de travail"} ·{" "}
              {f.alerts[chosen] ? "Signal détecté" : "Aucun signal"}
            </p>
            {view < 0 && (
              <p>
                {f.state[chosen][0] ? "Compromis" : "Sain"} ·{" "}
                {f.state[chosen][1] ? "Hors ligne" : "Disponible"}
              </p>
            )}
          </aside>
        )}
      </div>
      <div className="legend">
        {Object.keys(statuses)
          .filter((s) =>
            view < 0 ? s !== "unknown" : !["ok", "risk"].includes(s),
          )
          .map((s) => (
            <span key={s} className={s}>
              ● {statuses[s]}
            </span>
          ))}
        {f.messages && <span className="busy">┄ Messages</span>}
      </div>
      <div className="mobileList">
        {nodes.map((node) => (
          <div key={node.id}>
            {node.data.name} ·{" "}
            {node.data.hosts.map((r: Row) => statuses[r.status]).join(", ")}
          </div>
        ))}
      </div>
    </section>
  );
}
export function Feed({ frames, h }: { frames: Row[]; h: number }) {
  const events = frames
    .slice(1)
    .flatMap((f) =>
      Object.entries(f.actions).map(([id, x]) => ({
        step: f.t,
        agent: 1 + Number(id.split("_")[1]),
        text: action(Number(x), h),
      })),
    )
    .reverse();
  return (
    <section>
      <h3>
        Décisions récentes <small>{events.length} actions</small>
      </h3>
      <div className="feed">
        {!events.length && (
          <p>Lancez la simulation pour observer les décisions.</p>
        )}
        {events.slice(0, 80).map((r, i) => (
          <div key={i}>
            <code>T{String(r.step).padStart(3, "0")}</code>
            <b>A{r.agent}</b>
            {r.text}
          </div>
        ))}
      </div>
    </section>
  );
}
