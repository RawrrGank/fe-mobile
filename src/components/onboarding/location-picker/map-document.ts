import type { GeoPoint } from "@/lib/validation";
import { colors } from "@/theme";

export type MapCamera = GeoPoint & { zoom: number };
export type MapEvent = ({ type: "move" } & MapCamera) | { type: "ready" } | { type: "error" };

export type MapFrameProps = {
  /** Camera used when the map first loads. Later changes are ignored; use `MapFrameHandle.focus`. */
  initial: MapCamera;
  onEvent: (event: MapEvent) => void;
};
export type MapFrameHandle = {
  /** Moves the camera to the device position and marks it with a blue dot. */
  focus: (point: GeoPoint) => void;
};

const LEAFLET = "https://unpkg.com/leaflet@1.9.4/dist/leaflet";
const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

/**
 * Leaflet page shown in the WebView (native) or iframe (web). The pin is drawn by the app above the
 * map, so this page only reports its centre. Leaflet is pinned and checked with SRI.
 */
export function mapDocument({ lat, lng, zoom }: MapCamera) {
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link rel="stylesheet" href="${LEAFLET}.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="">
<style>
html,body,#map{height:100%;margin:0;background:${colors.surface}}
.leaflet-touch .leaflet-bar,.leaflet-bar{border:1px solid ${colors.border};border-radius:12px;overflow:hidden}
.leaflet-touch .leaflet-bar a,.leaflet-bar a{width:44px;height:44px;line-height:44px;color:${colors.ink}}
.leaflet-right.leaflet-bottom .leaflet-control-zoom{margin:0 12px 74px 0}
</style>
</head>
<body>
<div id="map"></div>
<script>
function send(event) {
  var text = JSON.stringify(event);
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(text);
  else window.parent.postMessage(text, "*");
}
</script>
<script src="${LEAFLET}.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin="" onerror="send({type:'error'})"></script>
<script>
if (window.L) {
  var map = L.map("map", { zoomControl: false, attributionControl: false }).setView([${lat}, ${lng}], ${zoom});
  L.control.zoom({ position: "bottomright", zoomInTitle: "Perbesar peta", zoomOutTitle: "Perkecil peta" }).addTo(map);
  L.control.attribution({ position: "bottomleft", prefix: false }).addTo(map);
  var loaded = false, failures = 0, dot, last = 0;
  L.tileLayer("${TILES}", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap contributors</a>'
  }).on("tileload", function () {
    if (!loaded) { loaded = true; send({ type: "ready" }); }
  }).on("tileerror", function () {
    failures += 1;
    if (!loaded && failures === 4) send({ type: "error" });
  }).addTo(map);
  var report = function () {
    var c = map.getCenter().wrap();
    last = Date.now();
    send({ type: "move", lat: c.lat, lng: c.lng, zoom: map.getZoom() });
  };
  map.on("move", function () { if (Date.now() - last > 80) report(); });
  map.on("moveend", report);
  window.focusPoint = function (lat, lng) {
    if (dot) dot.setLatLng([lat, lng]);
    else dot = L.circleMarker([lat, lng], { radius: 8, color: "#fff", weight: 3, fillColor: "#2F7DE1", fillOpacity: 1, interactive: false }).addTo(map);
    map.setView([lat, lng], Math.max(map.getZoom(), 17));
  };
  window.addEventListener("message", function (event) {
    if (event.source !== window.parent || !event.data || event.data.type !== "focus") return;
    window.focusPoint(event.data.lat, event.data.lng);
  });
}
</script>
</body>
</html>`;
}

export function parseMapEvent(data: unknown): MapEvent | undefined {
  if (typeof data !== "string") return;
  try {
    const event = JSON.parse(data);
    if (event?.type === "ready" || event?.type === "error") return { type: event.type };
    if (event?.type === "move" && [event.lat, event.lng, event.zoom].every(Number.isFinite)) {
      return { type: "move", lat: event.lat, lng: event.lng, zoom: event.zoom };
    }
  } catch {
    // Not one of our messages.
  }
}
