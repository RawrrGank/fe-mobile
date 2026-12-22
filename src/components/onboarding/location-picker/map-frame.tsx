import Constants from "expo-constants";
import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { Linking } from "react-native";
import { WebView } from "react-native-webview";

import { mapDocument, OSM_COPYRIGHT, parseMapEvent } from "./map-document";
import type { MapFrameHandle, MapFrameProps } from "./map-types";

const BASE_URL = "https://localhost/";
const USER_AGENT = `wondrMerchant/${Constants.expoConfig?.version ?? "dev"} (+https://github.com/RawrrGank/fe-mobile)`;

export function MapFrame({ initial, onEvent, ref }: MapFrameProps & { ref?: Ref<MapFrameHandle> }) {
  const webview = useRef<WebView<object>>(null);
  const [html] = useState(() => mapDocument(initial, true));
  const reportError = () => onEvent({ type: "error" });

  useImperativeHandle(ref, () => ({
    focus: (camera) => webview.current?.injectJavaScript(`window.focusPoint?.(${JSON.stringify(camera)}); true;`),
  }), []);

  return (
    <WebView<object>
      ref={webview}
      source={{ html, baseUrl: BASE_URL }}
      originWhitelist={["*"]}
      applicationNameForUserAgent={USER_AGENT}
      onMessage={({ nativeEvent }) => {
        const event = parseMapEvent(nativeEvent.data);
        if (event) onEvent(event);
      }}
      onError={reportError}
      onRenderProcessGone={reportError}
      onContentProcessDidTerminate={reportError}
      setSupportMultipleWindows={false}
      onShouldStartLoadWithRequest={({ url }) => {
        if (url === BASE_URL || url === "about:blank") return true;
        if (url === OSM_COPYRIGHT) void Linking.openURL(url).catch(() => undefined);
        return false;
      }}
      allowFileAccess={false}
      bounces={false}
      scrollEnabled={false}
      style={{ flex: 1 }}
    />
  );
}
