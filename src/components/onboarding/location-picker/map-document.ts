import { colors } from "@/theme";

import type { MapCamera, MapEvent } from "./map-types";

const LEAFLET = "https://unpkg.com/leaflet@1.9.4/dist/leaflet";
export const OSM_COPYRIGHT = "https://www.openstreetmap.org/copyright";

export function mapDocument(initial: MapCamera, native = false) {
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${native ? '<meta name="referrer" content="no-referrer">' : ""}
<link rel="stylesheet" href="${LEAFLET}.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="anonymous">
<style>
html,body,#map{height:100%;margin:0;background:${colors.surface}}
.leaflet-touch .leaflet-bar,.leaflet-bar{border:1px solid ${colors.border};border-radius:12px;overflow:hidden}
.leaflet-touch .leaflet-bar a,.leaflet-bar a{width:44px;height:44px;line-height:44px;color:${colors.ink}}
</style>
</head>
<body>
<div id="map" aria-label="Peta lokasi usaha"></div>
<script>
function send(event) {
  var message = JSON.stringify(event);
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(message);
  else window.parent.postMessage(message, "*");
}
</script>
<script src="${LEAFLET}.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin="anonymous" onerror="send({type:'error'})"></script>
<script>
if (window.L) {
  var initial = ${JSON.stringify(initial)};
  var map = L.map("map", { zoomControl: false, attributionControl: false })
    .setView([initial.lat, initial.lng], initial.zoom);
  L.control.zoom({ zoomInTitle: "Perbesar peta", zoomOutTitle: "Perkecil peta" }).addTo(map);
  L.control.attribution({ position: "bottomleft", prefix: false }).addTo(map);

  var loaded = false;
  var failures = 0;
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="${OSM_COPYRIGHT}" target="_blank" rel="noopener">OpenStreetMap contributors</a>'
  }).on("tileload", function () {
    if (loaded) return;
    loaded = true;
    send({ type: "ready" });
  }).on("tileerror", function () {
    if (!loaded && ++failures === 4) send({ type: "error" });
  }).addTo(map);

  map.on("moveend", function () {
    var point = map.getCenter().wrap();
    send({ type: "move", lat: point.lat, lng: point.lng, zoom: map.getZoom() });
  });
  map.on("click", function (event) {
    map.setView(event.latlng.wrap(), Math.max(17, map.getZoom()), { animate: false });
  });

  window.focusPoint = function (camera) {
    map.setView([camera.lat, camera.lng], camera.zoom, { animate: false });
  };
  window.addEventListener("message", function (event) {
    if (event.source !== window.parent || event.data?.type !== "focus") return;
    window.focusPoint(event.data.camera);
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
    if (event?.type === "move" && [event.lat, event.lng, event.zoom].every(Number.isFinite) &&
        Math.abs(event.lat) <= 90 && Math.abs(event.lng) <= 180 && event.zoom >= 0 && event.zoom <= 19) {
      return { type: "move", lat: event.lat, lng: event.lng, zoom: event.zoom };
    }
  } catch {
    return undefined;
  }
}
