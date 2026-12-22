import type { GeoPoint } from "@/lib/validation";

export type MapCamera = GeoPoint & { zoom: number };
export type MapEvent = ({ type: "move" } & MapCamera) | { type: "ready" | "error" };
export type MapFrameProps = { initial: MapCamera; onEvent: (event: MapEvent) => void };
export type MapFrameHandle = { focus: (camera: MapCamera) => void };
