import { useEffect, useState } from "react";
import type { MatId } from "@/lib/compound/materials";
import { Overlay } from "./Overlay";
import type { CameraPreset } from "./presets";
import { CompoundCanvas, type DamageState, type LayerId, type ViewMode } from "./Scene";

const ALL_LAYERS: Record<LayerId, boolean> = {
  ground: true,
  outer: true,
  inner: true,
  roofs: true,
  floors: true,
  windows: true,
  doors: true,
  vehicles: true,
  destructibles: true,
  neighbors: true,
  props: true,
  other: true,
};

export function CompoundApp() {
  const [mode, setMode] = useState<ViewMode>("orbit");
  const [preset, setPreset] = useState<CameraPreset>("aerial");
  const [wireframe, setWireframe] = useState(false);
  const [refOpacity, setRefOpacity] = useState(0);
  const [isolate, setIsolate] = useState<MatId | "all">("all");
  const [damage, setDamage] = useState<DamageState>("normal");
  const [doorOpen, setDoorOpen] = useState(0);
  const [layers, setLayers] = useState(ALL_LAYERS);
  const [gl, setGl] = useState(false);

  useEffect(() => setGl(true), []);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-ink">
      <img
        src="/reference.jpg"
        alt=""
        className={
          "pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500 " +
          (gl ? "opacity-0" : "opacity-80")
        }
      />
      {gl ? (
        <CompoundCanvas
          mode={mode}
          preset={preset}
          wireframe={wireframe}
          refOpacity={refOpacity}
          isolate={isolate}
          damage={damage}
          doorOpen={doorOpen}
          layers={layers}
        />
      ) : null}
      <Overlay
        mode={mode}
        onMode={setMode}
        preset={preset}
        onPreset={setPreset}
        wireframe={wireframe}
        onWireframe={setWireframe}
        refOpacity={refOpacity}
        onRefOpacity={setRefOpacity}
        isolate={isolate}
        onIsolate={setIsolate}
        damage={damage}
        onDamage={setDamage}
        doorOpen={doorOpen}
        onDoorOpen={setDoorOpen}
        layers={layers}
        onLayer={(id, on) => setLayers((prev) => ({ ...prev, [id]: on }))}
      />
    </div>
  );
}
