import { useEffect } from "react";
import { Alert, type AlertButton, type AlertOptions } from "react-native";
import { StyleSheet, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { create } from "zustand";

import { colors } from "@/theme";

import { AppText } from "../molecules/app-text";
import { Button } from "../molecules/button";
import { BottomSheet } from "./sheet";

type Dialog = { title: string; message?: string; buttons: AlertButton[]; options?: AlertOptions };

const useDialog = create<{ current?: Dialog; hosts: number }>(() => ({ current: undefined, hosts: 0 }));

/**
 * Confirmation in the design's modal style. Same arguments as `Alert.alert`, and it falls back to the
 * native alert when no `DialogHost` is mounted. Only call it from a screen, not from inside another modal.
 */
export function confirmDialog(title: string, message?: string, buttons: AlertButton[] = [{ text: "OK" }], options?: AlertOptions) {
  if (!useDialog.getState().hosts) {
    if (options) Alert.alert(title, message, buttons, options);
    else Alert.alert(title, message, buttons);
    return;
  }
  useDialog.setState({ current: { title, message, buttons, options } });
}

const ART = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" fill="none"><circle cx="100" cy="100" r="86" fill="#dcf3f0"/><path d="M24 150c26-14 52 6 78-6s52 8 74-4c-8 26-32 44-76 44s-66-14-76-34z" fill="#74d4cb" opacity=".7"/><path d="M46 56a16 16 0 0 1 16-16h76a16 16 0 0 1 16 16v48a16 16 0 0 1-16 16H92l-24 20v-20h-6a16 16 0 0 1-16-16z" fill="#fff" stroke="#12302d" stroke-width="4" stroke-linejoin="round"/><path d="M88 68a12 12 0 1 1 17 11c-3.3 1.5-5 3.5-5 7" stroke="#3FD8D5" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="100" cy="100" r="4.5" fill="#3FD8D5"/><circle cx="150" cy="138" r="18" fill="#3FD8D5" stroke="#12302d" stroke-width="4"/><path d="M142 138l6 6 10-11" stroke="#12302d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** Mount once at the root. */
export function DialogHost() {
  const current = useDialog((state) => state.current);
  useEffect(() => {
    useDialog.setState((state) => ({ hosts: state.hosts + 1 }));
    return () => useDialog.setState((state) => ({ hosts: state.hosts - 1, current: undefined }));
  }, []);
  if (!current) return null;

  const close = (action?: () => void) => {
    useDialog.setState({ current: undefined });
    action?.();
  };
  const dismissable = current.options?.cancelable !== false;
  const cancel = current.buttons.find((button) => button.style === "cancel");

  return (
    <BottomSheet
      visible
      title={current.title}
      dismissable={dismissable}
      onClose={() => close(() => (cancel?.onPress ? cancel.onPress() : current.options?.onDismiss?.()))}
      footer={current.buttons.map((button, index) => (
        <View key={button.text ?? index} style={styles.action}>
          <Button title={button.text ?? "OK"} variant={button.style === "cancel" ? "outline" : "primary"}
            onPress={() => close(() => button.onPress?.())} />
        </View>
      ))}
    >
      <SvgXml xml={ART} width={176} height={176} style={styles.art} />
      {current.message ? <AppText style={styles.message} color={colors.ink}>{current.message}</AppText> : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  action: { flex: 1 },
  art: { alignSelf: "center" },
  message: { fontSize: 14, lineHeight: 21 },
});
