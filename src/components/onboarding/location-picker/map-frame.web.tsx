import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";

import { mapDocument, parseMapEvent, type MapFrameHandle, type MapFrameProps } from "./map-document";

/** react-native-webview has no web support, so the browser preview uses an iframe. */
export function MapFrame({ initial, onEvent, ref }: MapFrameProps & { ref?: Ref<MapFrameHandle> }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [html] = useState(() => mapDocument(initial));

  useImperativeHandle(ref, () => ({
    focus: ({ lat, lng }) => frame.current?.contentWindow?.postMessage({ type: "focus", lat, lng }, "*"),
  }), []);

  useEffect(() => {
    const listen = (message: MessageEvent) => {
      if (message.source !== frame.current?.contentWindow) return;
      const event = parseMapEvent(message.data);
      if (event) onEvent(event);
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, [onEvent]);

  return <iframe ref={frame} title="Peta lokasi usaha" srcDoc={html} sandbox="allow-scripts allow-popups" style={{ border: 0, width: "100%", height: "100%" }} />;
}
