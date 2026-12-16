import Constants from "expo-constants";
import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { Linking } from "react-native";
import { WebView } from "react-native-webview";

import { mapDocument, parseMapEvent, type MapFrameHandle, type MapFrameProps } from "./map-document";

/** OSM serves a "blocked" tile to pages without a Referer, so the inline page needs an origin. */
const BASE_URL = "https://localhost/";
/** The OSM tile policy requires a User-Agent that names the app. */
const USER_AGENT = `wondrMerchant/${Constants.expoConfig?.version ?? "dev"}`;

export function MapFrame({ initial, onEvent, ref }: MapFrameProps & { ref?: Ref<MapFrameHandle> }) {
  const webview = useRef<WebView<object>>(null);
  const [html] = useState(() => mapDocument(initial));

  useImperativeHandle(ref, () => ({
    focus: ({ lat, lng }) => webview.current?.injectJavaScript(`window.focusPoint && window.focusPoint(${lat}, ${lng}); true;`),
  }), []);

  return (
    <WebView<object>
      ref={webview}
      source={{ html, baseUrl: BASE_URL }}
      applicationNameForUserAgent={USER_AGENT}
      onMessage={({ nativeEvent }) => {
        const event = parseMapEvent(nativeEvent.data);
        if (event) onEvent(event);
      }}
      onError={() => onEvent({ type: "error" })}
      onRenderProcessGone={() => onEvent({ type: "error" })}
      onContentProcessDidTerminate={() => onEvent({ type: "error" })}
      // Keep the map page in place; attribution links open in the browser.
      setSupportMultipleWindows={false}
      onShouldStartLoadWithRequest={({ url }) => {
        if (url === BASE_URL || url.startsWith("about:")) return true;
        void Linking.openURL(url).catch(() => undefined);
        return false;
      }}
      allowFileAccess={false}
      bounces={false}
      scrollEnabled={false}
      style={{ flex: 1 }}
    />
  );
}
