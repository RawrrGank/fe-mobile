import { StyleSheet, View } from "react-native";

import { colors, fonts } from "@/theme";

import { AppText } from "../atoms/app-text";
import { Icon } from "../atoms/icon";

/**
 * Stepper satu baris untuk jadwal settlement (template-ui): titik dihubungkan garis.
 * Selesai = titik tosca tua berisi centang, berikutnya = cincin tosca, berikutnya lagi = cincin abu.
 * `times` berformat "HH.mm" (WIB) berurutan; `nextTime` adalah jadwal berikutnya.
 */
export function ScheduleStepper({ times, nextTime, showNextLabel = true }: { times: readonly string[]; nextTime?: string; showNextLabel?: boolean }) {
  const nextIndex = nextTime ? times.indexOf(nextTime) : -1;
  const doneCount = nextIndex >= 0 ? nextIndex : times.length;
  return (
    <View style={styles.row} accessible accessibilityLabel={`Jadwal settlement WIB: ${times.map((t, i) => `${t} ${i < doneCount ? "selesai" : i === nextIndex ? "berikutnya" : "menyusul"}`).join(", ")}`}>
      {times.map((time, index) => {
        const done = index < doneCount;
        const next = index === nextIndex;
        return (
          <View key={time} style={styles.cell}>
            <View style={styles.track}>
              <View style={[styles.line, index === 0 && styles.hidden, index > 0 && index <= doneCount && { backgroundColor: colors.tealDeep }]} />
              {done ? (
                <View style={[styles.dot, styles.done]}><Icon name="check" size={12} color={colors.white} strokeWidth={3} /></View>
              ) : (
                next ? (
                <View style={styles.halo}><View style={[styles.dot, styles.ring, { borderColor: colors.tealDeep, borderWidth: 3 }]} /></View>
              ) : (
                <View style={[styles.dot, styles.ring]} />
              )
              )}
              <View style={[styles.line, index === times.length - 1 && styles.hidden, done && { backgroundColor: colors.tealDeep }]} />
            </View>
            <AppText style={{ fontFamily: done || next ? fonts.bold : fonts.medium, fontSize: 12 }} color={done ? colors.tealDeep : next ? colors.ink : colors.muted}>
              {time}
            </AppText>
            {next && showNextLabel ? <AppText style={{ fontFamily: fonts.semibold, fontSize: 10 }} color={colors.tealDeep} numberOfLines={1}>berikutnya</AppText> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start" },
  cell: { flex: 1, alignItems: "center", gap: 2 },
  track: { flexDirection: "row", alignItems: "center", alignSelf: "stretch", height: 26, marginBottom: 2 },
  line: { flex: 1, height: 2, backgroundColor: colors.borderSoft },
  halo: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.infoBg, alignItems: "center", justifyContent: "center" },
  hidden: { backgroundColor: "transparent" },
  dot: { width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  done: { backgroundColor: colors.tealDeep },
  ring: { borderWidth: 2, borderColor: colors.borderStrong, backgroundColor: colors.white },
});
