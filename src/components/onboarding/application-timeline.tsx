import { StyleSheet, View } from "react-native";

import { AppText, Icon } from "@/components/ui";
import { dateLong, timeWib } from "@/lib/format";
import type { Application } from "@/services/onboarding";
import { colors } from "@/theme";

type Status = Application["status"];
type StepState = "done" | "current" | "warning" | "stopped" | "next";
type Step = { key: string; state: StepState; title: string; meta: string; note?: string };

const REVIEW_ESTIMATE = "Biasanya 1–2 hari kerja";

const EVENT_TITLES: Record<Status, string> = {
  DRAFT: "Draft dibuat",
  SUBMITTED: "Pengajuan dikirim",
  IN_REVIEW: "Mulai ditinjau",
  APPROVED: "Pengajuan disetujui",
  NEED_REVISION: "Perlu diperbaiki",
  REJECTED: "Tidak disetujui",
};

const CURRENT_STATE: Record<Status, StepState> = {
  DRAFT: "current",
  SUBMITTED: "done", // the running stage is "Menunggu ditinjau", added after it
  IN_REVIEW: "current",
  APPROVED: "done",
  NEED_REVISION: "warning",
  REJECTED: "stopped",
};

const RESULT: Step = { key: "result", state: "next", title: "Hasil pengajuan", meta: "Kalau disetujui, kamu langsung ke Beranda" };

const UPCOMING: Partial<Record<Status, Step>> = {
  DRAFT: { key: "submit", state: "next", title: "Pengajuan dikirim", meta: "Setelah data dan berkasmu lengkap" },
  SUBMITTED: RESULT,
  IN_REVIEW: RESULT,
  NEED_REVISION: { key: "recheck", state: "next", title: "Ditinjau ulang", meta: "Setelah kamu mengirim perbaikan" },
};

function buildSteps({ status, statusHistory }: Application): Step[] {
  const events = [...(statusHistory ?? [])].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const steps = events.map((event, index): Step => {
    const current = index === events.length - 1 && event.status === status;
    // These notes are already shown elsewhere: at the top of the screen, or on the waiting stage below.
    const shownElsewhere = current && (status === "SUBMITTED" || status === "NEED_REVISION" || status === "REJECTED");
    return {
      key: `${event.at}-${event.status}-${index}`,
      state: current ? CURRENT_STATE[status] : "done",
      title: EVENT_TITLES[event.status],
      meta: `${dateLong(event.at, "Asia/Jakarta")} · ${timeWib(event.at)} WIB`,
      note: shownElsewhere ? undefined : event.note ?? undefined,
    };
  });
  if (status === "SUBMITTED") {
    const last = events.at(-1);
    const note = last?.status === "SUBMITTED" ? last.note : undefined;
    steps.push({ key: "waiting", state: "current", title: "Menunggu ditinjau", meta: note || REVIEW_ESTIMATE });
  }
  const upcoming = UPCOMING[status];
  return upcoming ? [...steps, upcoming] : steps;
}

/** Past events from the API, the running stage, then what happens next (ONB-05). */
export function ApplicationTimeline({ application }: { application: Application }) {
  const steps = buildSteps(application);
  if (!steps.length) return null;
  return (
    <View style={styles.section}>
      <AppText variant="h2" accessibilityRole="header">Perjalanan pengajuan</AppText>
      <View>
        {steps.map((step, index) => {
          const last = index === steps.length - 1;
          return (
            <View key={step.key} style={styles.step}>
              <View style={styles.rail}>
                <Marker state={step.state} />
                {last ? null : <View style={[styles.line, step.state === "done" && { backgroundColor: colors.tealDark }]} />}
              </View>
              <View style={[styles.body, last && { paddingBottom: 0 }]}>
                <AppText weight={step.state === "next" ? "semibold" : "bold"} color={step.state === "next" ? colors.muted : colors.text}>
                  {step.title}
                </AppText>
                <AppText variant="small" color={colors.muted}>{step.meta}</AppText>
                {step.note ? <AppText variant="small">{step.note}</AppText> : null}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function Marker({ state }: { state: StepState }) {
  if (state === "done" || state === "stopped") {
    return (
      <View style={[styles.marker, { backgroundColor: state === "done" ? colors.tealDark : colors.danger }]}>
        <Icon name={state === "done" ? "check" : "x"} size={14} color={colors.white} strokeWidth={3} />
      </View>
    );
  }
  if (state === "next") return <View style={[styles.marker, styles.next]} />;
  const color = state === "warning" ? colors.warning : colors.tealDark;
  return (
    <View style={[styles.marker, { borderWidth: 3, borderColor: color }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  step: { flexDirection: "row", gap: 12 },
  rail: { alignItems: "center" },
  line: { flex: 1, width: 2, minHeight: 14, backgroundColor: colors.border },
  body: { flex: 1, gap: 1, paddingTop: 2, paddingBottom: 14 },
  marker: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  next: { borderWidth: 2, borderStyle: "dashed", borderColor: colors.borderStrong },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
