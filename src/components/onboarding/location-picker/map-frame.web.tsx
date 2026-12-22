import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";

import { mapDocument, parseMapEvent } from "./map-document";
import type { MapFrameHandle, MapFrameProps } from "./map-types";

export function MapFrame({ initial, onEvent, ref }: MapFrameProps & { ref?: Ref<MapFrameHandle> }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [html] = useState(() => mapDocument(initial));

  useImperativeHandle(ref, () => ({
    focus: (camera) => frame.current?.contentWindow?.postMessage({ type: "focus", camera }, "*"),
  }), []);

  useEffect(() => {
    const receive = (message: MessageEvent) => {
      if (message.source !== frame.current?.contentWindow) return;
      const event = parseMapEvent(message.data);
      if (event) onEvent(event);
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [onEvent]);

  return (
    <iframe ref={frame} title="Peta lokasi usaha" srcDoc={html} sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
      style={{ border: 0, width: "100%", height: "100%", display: "block" }} />
  );
}
