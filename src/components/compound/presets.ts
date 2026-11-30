export const PRESETS = {
  aerial: {
    label: "Aerial",
    hint: "Match the source photo",
    position: [240, 340, 500] as [number, number, number],
    target: [4, 2, 8] as [number, number, number],
  },
  top: {
    label: "Plan",
    hint: "Straight down",
    position: [2, 95, 2.4] as [number, number, number],
    target: [2, 0, 2] as [number, number, number],
  },
  gate: {
    label: "South gate",
    hint: "Street approach",
    position: [1.6, 2.5, 44] as [number, number, number],
    target: [1.6, 1.5, 27] as [number, number, number],
  },
  court: {
    label: "Courtyard",
    hint: "Open maze house",
    position: [7, 16, 24] as [number, number, number],
    target: [6, 1.2, 6] as [number, number, number],
  },
  street: {
    label: "West path",
    hint: "Between houses",
    position: [-10, 2.3, 34] as [number, number, number],
    target: [-12, 1.6, 12] as [number, number, number],
  },
  north: {
    label: "North gate",
    hint: "Wooden doors",
    position: [4, 3.2, -42] as [number, number, number],
    target: [4, 1.4, -22] as [number, number, number],
  },
  vehicles: {
    label: "Vehicles",
    hint: "South road motor pool",
    position: [4, 8, 48] as [number, number, number],
    target: [2, 0.8, 34] as [number, number, number],
  },
  dock: {
    label: "Dock",
    hint: "South pier",
    position: [24, 18, 168] as [number, number, number],
    target: [0, 0.6, 230] as [number, number, number],
  },
  shore: {
    label: "Shore",
    hint: "Sunset over the water",
    position: [230, 3.2, 8] as [number, number, number],
    target: [520, 8, -30] as [number, number, number],
  },
} as const;

export type CameraPreset = keyof typeof PRESETS;
