import { useMemo, useState, type ReactNode } from "react";
import {
  Box,
  Camera,
  ChevronDown,
  Download,
  Eye,
  Footprints,
  Layers,
  Map,
  Rotate3d,
  X,
} from "lucide-react";
import { buildCompound } from "@/lib/compound/build";
import { encodeGlb, loadPbrImages, meshStats } from "@/lib/compound/encodeGlb";
import { GLB_NAME, GODOT_NOTES, MATERIAL_LEGEND } from "@/lib/compound/legend";
import type { MatId } from "@/lib/compound/materials";
import { PRESETS, type CameraPreset } from "./presets";
import type { DamageState, LayerId, ViewMode } from "./Scene";

type Props = {
  mode: ViewMode;
  onMode: (m: ViewMode) => void;
  preset: CameraPreset;
  onPreset: (p: CameraPreset) => void;
  wireframe: boolean;
  onWireframe: (v: boolean) => void;
  refOpacity: number;
  onRefOpacity: (v: number) => void;
  isolate: MatId | "all";
  onIsolate: (v: MatId | "all") => void;
  damage: DamageState;
  onDamage: (v: DamageState) => void;
  doorOpen: number;
  onDoorOpen: (v: number) => void;
  layers: Record<LayerId, boolean>;
  onLayer: (id: LayerId, on: boolean) => void;
};

async function downloadGlb() {
  const scene = buildCompound();
  const images = await loadPbrImages();
  const buf = encodeGlb(scene, images);
  const blob = new Blob([buf], { type: "model/gltf-binary" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = GLB_NAME;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const LAYER_LABELS: { id: LayerId; label: string }[] = [
  { id: "ground", label: "Ground" },
  { id: "outer", label: "Outer walls" },
  { id: "inner", label: "Inner walls" },
  { id: "roofs", label: "Roofs" },
  { id: "floors", label: "Floors" },
  { id: "windows", label: "Glass" },
  { id: "doors", label: "Doors" },
  { id: "vehicles", label: "Vehicles" },
  { id: "destructibles", label: "Destructibles" },
  { id: "neighbors", label: "Neighbors" },
];

export function Overlay(props: Props) {
  const [open, setOpen] = useState(true);
  const [mobile, setMobile] = useState(false);
  const stats = useMemo(() => meshStats(buildCompound()), []);

  return (
    <div className="pointer-events-none absolute inset-0 z-10 text-fg">
      <aside className="pointer-events-auto absolute top-4 left-4 max-w-[18.5rem] rounded-xl border border-line bg-ink/88 p-4 shadow-[0_18px_50px_rgba(0,0,0,0.35)] backdrop-blur-md max-sm:top-3 max-sm:left-3 max-sm:max-w-[calc(100%-5.5rem)] max-sm:p-3">
        <p className="font-display text-[0.7rem] font-semibold tracking-[0.22em] text-sand uppercase">
          Godot 4 FPS
        </p>
        <h1 className="font-display mt-1 text-3xl leading-none font-semibold tracking-tight text-fg max-sm:text-2xl">
          Compound Yard
        </h1>
        <p className="mt-2 text-sm leading-snug text-fg-muted max-sm:hidden">
          The same compound, pulled back so the island and river show in this view.
          Stairs in front of the houses are gone. Wall ends overlap so corners stay closed.
        </p>
        <ul className="mt-3 space-y-1 font-mono text-[0.68rem] text-fg-subtle max-sm:hidden">
          <li>CC0 albedo · normal · AO · rough · metal</li>
          <li>Grime, edge wear and unique decals</li>
          <li>6 vehicles · 3 damage states</li>
          <li>Doors and gates stay separate. Fences are gone.</li>
        </ul>
      </aside>

      <div className="pointer-events-auto absolute top-4 right-4 flex items-center gap-2 max-sm:top-3 max-sm:right-3">
        <button
          type="button"
          onClick={downloadGlb}
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-limestone px-4 font-display text-sm font-semibold tracking-wide text-ink uppercase shadow-[0_10px_24px_rgba(0,0,0,0.28)] transition-transform duration-150 ease-out hover:brightness-105 active:scale-[0.98]"
        >
          <Download className="size-4" strokeWidth={2} />
          <span className="max-sm:hidden">Download GLB</span>
          <span className="sm:hidden">GLB</span>
        </button>
        <button
          type="button"
          aria-label={open ? "Hide details" : "Show details"}
          onClick={() => {
            setOpen((v) => !v);
            setMobile((v) => !v);
          }}
          className="inline-flex size-11 items-center justify-center rounded-lg border border-line-strong bg-panel text-fg transition-colors hover:bg-panel-2 lg:hidden"
        >
          {open || mobile ? <X className="size-4" /> : <Layers className="size-4" />}
        </button>
      </div>

      <div className="pointer-events-auto absolute bottom-4 left-4 flex max-w-[min(100%-2rem,42rem)] flex-wrap gap-1.5 max-sm:bottom-20 max-sm:left-3">
        {(Object.keys(PRESETS) as CameraPreset[]).map((key) => {
          const p = PRESETS[key];
          const active = props.preset === key && props.mode === "orbit";
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                props.onMode("orbit");
                props.onPreset(key);
              }}
              className={
                "rounded-md border px-2.5 py-1.5 font-display text-[0.78rem] font-medium tracking-wide uppercase transition-colors " +
                (active
                  ? "border-limestone bg-limestone text-ink"
                  : "border-line bg-ink/80 text-fg-muted hover:text-fg")
              }
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="pointer-events-auto absolute bottom-4 left-1/2 flex -translate-x-1/2 overflow-hidden rounded-lg border border-line bg-ink/88 max-sm:hidden">
        <ModeBtn
          active={props.mode === "orbit"}
          onClick={() => props.onMode("orbit")}
          icon={<Rotate3d className="size-4" />}
          label="Orbit"
        />
        <ModeBtn
          active={props.mode === "walk"}
          onClick={() => props.onMode("walk")}
          icon={<Footprints className="size-4" />}
          label="Walk"
        />
      </div>

      <aside
        className={
          "pointer-events-auto absolute top-20 right-4 flex w-[22.5rem] max-h-[calc(100%-7.5rem)] flex-col overflow-hidden rounded-xl border border-line bg-panel/94 shadow-[0_18px_50px_rgba(0,0,0,0.35)] backdrop-blur-md max-lg:top-auto max-lg:right-3 max-lg:bottom-3 max-lg:left-3 max-lg:w-auto max-lg:max-h-[70vh] " +
          (open ? "flex" : "hidden lg:flex")
        }
      >
        <header className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <p className="font-display text-[0.68rem] font-semibold tracking-[0.18em] text-sand uppercase">
              Godot ready
            </p>
            <p className="text-sm text-fg-muted">
              {stats.triangles.toLocaleString()} tris · {stats.nodes} nodes · {stats.doors} doors
            </p>
          </div>
          <button
            type="button"
            className="hidden size-8 items-center justify-center rounded-md text-fg-muted hover:text-fg lg:inline-flex"
            onClick={() => setOpen(false)}
            aria-label="Collapse panel"
          >
            <ChevronDown className="size-4" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          <section>
            <h2 className="font-display text-sm font-semibold tracking-wide text-fg uppercase">
              View
            </h2>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Toggle
                on={props.mode === "walk"}
                onClick={() => props.onMode(props.mode === "walk" ? "orbit" : "walk")}
                icon={<Camera className="size-3.5" />}
                label={props.mode === "walk" ? "Walking" : "Orbit"}
              />
              <Toggle
                on={props.wireframe}
                onClick={() => props.onWireframe(!props.wireframe)}
                icon={<Box className="size-3.5" />}
                label="Wireframe"
              />
            </div>
            <label className="mt-3 flex items-center justify-between gap-3 text-sm text-fg-muted">
              <span className="inline-flex items-center gap-1.5">
                <Map className="size-3.5" />
                Photo overlay
              </span>
              <input
                type="range"
                min={0}
                max={70}
                value={Math.round(props.refOpacity * 100)}
                onChange={(e) => props.onRefOpacity(Number(e.target.value) / 100)}
                className="h-1.5 w-28 accent-limestone"
              />
            </label>
            <label className="mt-2 flex items-center justify-between gap-3 text-sm text-fg-muted">
              <span>Doors / gates</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(props.doorOpen * 100)}
                onChange={(e) => props.onDoorOpen(Number(e.target.value) / 100)}
                className="h-1.5 w-28 accent-limestone"
              />
            </label>
            <div className="mt-3">
              <p className="text-[0.7rem] tracking-wide text-fg-subtle uppercase">Damage state</p>
              <div className="mt-1.5 flex overflow-hidden rounded-md border border-line">
                {(["normal", "damaged", "destroyed"] as DamageState[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => props.onDamage(d)}
                    className={
                      "h-9 flex-1 font-display text-[0.7rem] font-semibold tracking-wide uppercase " +
                      (props.damage === d ? "bg-limestone text-ink" : "text-fg-muted hover:text-fg")
                    }
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            {props.mode === "walk" ? (
              <p className="mt-2 font-mono text-[0.68rem] text-fg-subtle">
                WASD move · mouse look · Q/E up-down · Shift sprint
              </p>
            ) : (
              <p className="mt-2 font-mono text-[0.68rem] text-fg-subtle">
                Drag orbit · scroll zoom · right-drag pan
              </p>
            )}
          </section>

          <section className="mt-5">
            <h2 className="font-display text-sm font-semibold tracking-wide text-fg uppercase">
              Layers
            </h2>
            <div className="mt-2 grid grid-cols-2 gap-1">
              {LAYER_LABELS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => props.onLayer(l.id, !props.layers[l.id])}
                  className={
                    "rounded-md border px-2 py-1.5 text-left text-[0.75rem] " +
                    (props.layers[l.id]
                      ? "border-line bg-ink-2 text-fg"
                      : "border-line text-fg-subtle line-through")
                  }
                >
                  {l.label}
                </button>
              ))}
            </div>
          </section>

          <section className="mt-5">
            <h2 className="font-display text-sm font-semibold tracking-wide text-fg uppercase">
              Import in Godot
            </h2>
            <ol className="mt-2 space-y-2 text-sm leading-snug text-fg-muted">
              {GODOT_NOTES.map((n) => (
                <li key={n} className="pl-3 -indent-3">
                  <span className="text-sand">· </span>
                  {n}
                </li>
              ))}
            </ol>
          </section>

          <section className="mt-5 pb-2">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold tracking-wide text-fg uppercase">
                Materials
              </h2>
              <button
                type="button"
                onClick={() => props.onIsolate("all")}
                className="inline-flex items-center gap-1 text-[0.7rem] text-fg-subtle hover:text-fg"
              >
                <Eye className="size-3" />
                Show all
              </button>
            </div>
            <ul className="mt-2 divide-y divide-line">
              {MATERIAL_LEGEND.map((m) => {
                const active = props.isolate === m.id;
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => props.onIsolate(active ? "all" : m.id)}
                      className={
                        "flex w-full items-start gap-2.5 py-2 text-left transition-colors " +
                        (active ? "text-fg" : "text-fg-muted hover:text-fg")
                      }
                    >
                      <span
                        className="mt-0.5 size-3.5 shrink-0 rounded-sm border border-line-strong"
                        style={{ background: m.hex }}
                      />
                      <span className="min-w-0">
                        <span className="block font-mono text-[0.72rem] text-sand">{m.name}</span>
                        <span className="block text-sm text-fg">{m.label}</span>
                        <span className="mt-0.5 block text-[0.75rem] leading-snug text-fg-subtle">
                          {m.hint}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </aside>
    </div>
  );
}

function ModeBtn({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "inline-flex h-10 items-center gap-1.5 px-3 font-display text-xs font-semibold tracking-wide uppercase " +
        (active ? "bg-limestone text-ink" : "text-fg-muted hover:text-fg")
      }
    >
      {icon}
      {label}
    </button>
  );
}

function Toggle({
  on,
  onClick,
  icon,
  label,
}: {
  on: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "inline-flex h-10 items-center justify-center gap-1.5 rounded-md border text-xs font-medium " +
        (on
          ? "border-limestone bg-limestone text-ink"
          : "border-line bg-ink-2 text-fg-muted hover:text-fg")
      }
    >
      {icon}
      {label}
    </button>
  );
}
