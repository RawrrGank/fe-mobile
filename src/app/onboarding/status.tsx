import { setStringAsync } from "expo-clipboard";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ApplicationDocuments, ApplicationTimeline, sceneField, StorefrontScene, type SceneTone } from "@/components/onboarding";
import { AppText, BottomSheet, Button, Icon, Notice } from "@/components/ui";
import { REAPPLY_WAIT_MS } from "@/constants/onboarding";
import { useLogout } from "@/hooks/use-logout";
import { errorMessage } from "@/lib/errors";
import { dateLong, timeWib } from "@/lib/format";
import { DUMMY_ACCOUNT } from "@/mocks/fixtures";
import { mockApprovedApplication } from "@/mocks/notifications";
import { simulateApplicationDecision } from "@/mocks/onboarding";
import { ApiError, useMock } from "@/services/http";
import { documentTitles, onboarding, revisionNotes, type Application } from "@/services/onboarding";
import { useOnboarding } from "@/store/onboarding-store";
import { useAuthStore, withSession } from "@/store/session-store";
import { colors } from "@/theme";

type StatusView = { tone: SceneTone; sign: string; title: string; text?: string };

function statusView(application: Application | null | undefined, noDraft: boolean, failed: boolean, reapplyAt: number, canReapply: boolean): StatusView {
  const waiting = { tone: "waiting", sign: "Belum buka" } as const;
  if (!application) {
    if (noDraft) return { ...waiting, title: "Pengajuanmu belum dimulai", text: "Isi data usaha dan unggah berkas untuk mulai menerima pembayaran QRIS." };
    return { ...waiting, title: failed ? "Status belum bisa dimuat" : "Memuat status…" };
  }
  switch (application.status) {
    case "DRAFT":
      return { ...waiting, title: "Pengajuanmu belum dikirim",
        text: application.draftExpiresAt ? `Lanjutkan sebelum draft berakhir pada ${dateLong(application.draftExpiresAt, "Asia/Jakarta")}.` : "Lengkapi data dan berkasmu, lalu kirim." };
    case "SUBMITTED":
      return { ...waiting, title: "Pengajuanmu sudah kami terima",
        text: "Tim kami akan meninjau data dan berkasmu, biasanya dalam 1–2 hari kerja. Belum ada yang perlu kamu lakukan." };
    case "IN_REVIEW":
      return { ...waiting, title: "Data dan berkasmu sedang diperiksa",
        text: "Biasanya selesai dalam 1–2 hari kerja. Belum ada yang perlu kamu lakukan." };
    case "NEED_REVISION":
      return { tone: "revision", sign: "Belum buka", title: "Ada yang perlu kamu perbaiki",
        text: application.revisionDeadline
          ? `Kirim perbaikan paling lambat ${dateLong(application.revisionDeadline, "Asia/Jakarta")} · ${timeWib(application.revisionDeadline)} WIB. Lewat dari itu, pengajuan otomatis ditolak.`
          : "Periksa catatan di bawah, lalu kirim perbaikanmu." };
    case "REJECTED":
      return { tone: "rejected", sign: "Tutup", title: "Pengajuanmu belum bisa disetujui",
        text: canReapply ? "Kamu sudah bisa memulai pengajuan baru."
          : Number.isFinite(reapplyAt)
            ? `Kamu bisa mengajukan kembali mulai ${dateLong(reapplyAt, "Asia/Jakarta")} · ${timeWib(new Date(reapplyAt).toISOString())} WIB.`
            : "Pengajuan ulang mengikuti masa tunggu 30 hari sejak keputusan." };
    case "APPROVED":
      return { tone: "waiting", sign: "Buka", title: "Pengajuanmu disetujui" };
  }
}

export default function StatusScreen() {
  const { source } = useLocalSearchParams<{ source?: string }>();
  const fromNotification = source === "notification";
  const o = useOnboarding();
  const login = useAuthStore((s) => s.login);
  const update = useAuthStore((s) => s.update);
  const logout = useLogout();
  const [error, setError] = useState("");
  const [draftError, setDraftError] = useState("");
  const [checkedAt, setCheckedAt] = useState(Date.now);
  const [startingDraft, setStartingDraft] = useState(false);
  const creating = useRef(false);
  const draftAttempt = useRef(0);
  const retry = useRef<(() => void) | undefined>(undefined);
  const [noDraft, setNoDraft] = useState(false);
  const application = o.application ?? (useMock && fromNotification ? mockApprovedApplication : null);
  const insets = useSafeAreaInsets();
  const [leaving, setLeaving] = useState(false);
  const rejectedAt = application?.status === "REJECTED"
    ? application.decidedAt ?? application.statusHistory?.findLast((event) => event.status === "REJECTED")?.at
    : undefined;
  const reapplyAt = Date.parse(rejectedAt ?? "") + REAPPLY_WAIT_MS;
  const canReapply = reapplyAt <= checkedAt;
  const view = statusView(application, noDraft, !!error, reapplyAt, canReapply);
  const decisionNote = application?.statusHistory?.findLast((event) => event.status === application.status)?.note;
  const flagged = application?.documents?.filter((doc) => doc.reviewStatus === "INVALID") ?? [];

  useFocusEffect(useCallback(() => {
    if (useMock) return;
    let active = true;
    let pending = false;
    const load = async () => {
      if (pending || creating.current) return;
      pending = true;
      const attempt = draftAttempt.current;
      try {
        const result = await withSession(onboarding.get);
        if (!active || attempt !== draftAttempt.current) return;
        useOnboarding.getState().set({ application: result, returnToReview: false });
        setCheckedAt(Date.now());
        if (result.status !== "REJECTED") setDraftError("");
        setError("");
        setNoDraft(false);
        if (result.status === "APPROVED") {
          if (useAuthStore.getState().user?.merchantAccess === false) update({ merchantAccess: true });
          if (!fromNotification) router.replace("/home");
        }
      } catch (failure) {
        if (!active || attempt !== draftAttempt.current) return;
        if (failure instanceof ApiError && failure.status === 404 &&
          (failure.code === "APPLICATION_NOT_FOUND" || failure.code === "NOT_FOUND")) {
          setNoDraft(true);
          setError("");
          return;
        }
        setError(errorMessage(failure));
      } finally {
        pending = false;
      }
    };
    retry.current = () => void load();
    void load();
    const timer = setInterval(() => void load(), 30_000);
    return () => { active = false; retry.current = undefined; clearInterval(timer); };
  }, [fromNotification, update]));

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(useAuthStore.getState().user?.merchantAccess === false ? "/onboarding/status" : "/home");
    }
  };

  const approve = async () => {
    const result = simulateApplicationDecision("APPROVED");
    o.set({ application: result, status: "approved" });
    await login({ fullName: DUMMY_ACCOUNT.holderName.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()), email: o.email });
    router.replace("/home");
  };
  const askRevision = () => {
    const result = simulateApplicationDecision("NEED_REVISION");
    o.set({ application: result, status: "revision", revisionNotes: revisionNotes(result) });
    router.push("/onboarding/revision");
  };
  const rejectInDemo = () => {
    const now = Date.now();
    const decidedAt = new Date(now - REAPPLY_WAIT_MS).toISOString();
    setCheckedAt(now);
    o.set({ application: simulateApplicationDecision("REJECTED", decidedAt) });
  };
  const reapply = async () => {
    if (!canReapply || creating.current) return;
    creating.current = true;
    draftAttempt.current += 1;
    const userId = useAuthStore.getState().user?.id;
    setStartingDraft(true);
    setDraftError("");
    try {
      const draft = await (useMock ? onboarding.save("", {}) : withSession((token) => onboarding.save(token, {})));
      if (useAuthStore.getState().user?.id !== userId) return;
      if (draft.status !== "DRAFT") throw new Error("Draft baru belum tersedia. Muat ulang status pengajuan.");
      o.reset(draft);
      if (useMock) o.set({ email: o.email });
      router.replace("/onboarding/application-details");
    } catch (failure) {
      setDraftError(errorMessage(failure));
    } finally {
      creating.current = false;
      setStartingDraft(false);
    }
  };

  const action = noDraft ? { title: "Mulai pengajuan QRIS", route: "/onboarding/application-details" } as const
    : application?.status === "DRAFT" ? { title: "Lanjutkan pengajuan", route: !useMock && !application.bankAccount?.accountNumber
      ? "/onboarding/application-details" : "/onboarding/review" } as const
      : application?.status === "NEED_REVISION" ? { title: "Perbaiki sekarang", route: "/onboarding/revision" } as const
        : undefined;
  const field = { backgroundColor: sceneField[view.tone] };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, field, { paddingTop: insets.top }]}>
        {fromNotification ? (
          <Pressable onPress={goBack} style={styles.back} accessibilityRole="button" accessibilityLabel="Kembali">
            <Icon name="back" size={22} />
          </Pressable>
        ) : null}
        <AppText variant="title" style={styles.headerTitle}>Status pengajuan</AppText>
        <Pressable onPress={() => setLeaving(true)} disabled={startingDraft} style={styles.logout} accessibilityRole="button">
          <AppText weight="semibold">Keluar</AppText>
        </Pressable>
      </View>

      <ScrollView bounces={false} overScrollMode="never" showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: action ? 16 : 16 + insets.bottom }}>
        <View style={field}>
          <View style={styles.status} accessibilityLiveRegion="polite">
            <AppText accessibilityRole="header" weight="extrabold" style={styles.statusTitle}>{view.title}</AppText>
            {view.text ? <AppText style={styles.statusText}>{view.text}</AppText> : null}
          </View>
          <StorefrontScene tone={view.tone} sign={view.sign} />
        </View>

        <View style={styles.content}>
          {error ? <Notice tone="err">
            <AppText>{error}</AppText>
            <Button title="Coba lagi" variant="link" onPress={() => retry.current?.()} />
          </Notice> : null}
          {draftError ? <Notice tone="err" title="Pengajuan baru belum bisa dimulai">{draftError}</Notice> : null}

          {application?.status === "NEED_REVISION" && (decisionNote || flagged.length) ? <View style={styles.notes}>
            <AppText variant="h2" accessibilityRole="header">Yang perlu diperbaiki</AppText>
            {decisionNote ? <AppText>{decisionNote}</AppText> : null}
            {flagged.map((doc) => <View key={doc.id}>
              <AppText weight="bold">{capitalize(documentTitles[doc.type])}</AppText>
              {doc.reviewNote ? <AppText>{doc.reviewNote}</AppText> : null}
            </View>)}
          </View> : null}
          {application?.status === "REJECTED" ? <View style={styles.notes}>
            <AppText variant="h2" accessibilityRole="header">Alasan</AppText>
            <AppText>{decisionNote || "Alasan penolakan belum tersedia."}</AppText>
          </View> : null}

          {application?.applicationNumber ? <ApplicationNumber key={application.applicationNumber} value={application.applicationNumber} /> : null}
          {application ? <ApplicationTimeline application={application} /> : null}
          <ApplicationDocuments collapsible documents={application?.documents ?? []} />

          {useMock && application?.status === "SUBMITTED" ? <View style={styles.notes}>
            <AppText variant="caption" weight="bold" color={colors.link}>Simulasi</AppText>
            <Button title="Verifikasi disetujui" size="sm" variant="outline" onPress={approve} />
            <Button title="Minta perbaikan" size="sm" variant="outline" onPress={askRevision} />
            <Button title="Tolak dan lewati masa tunggu" size="sm" variant="outline" onPress={rejectInDemo} />
          </View> : null}
        </View>
      </ScrollView>

      {action || canReapply ? <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>
        {canReapply ? <Button title="Ajukan ulang" loading={startingDraft} onPress={() => void reapply()} />
          : action ? <Button title={action.title} onPress={() => router.push(action.route)} /> : null}
      </View> : null}

      <BottomSheet visible={leaving} onClose={() => setLeaving(false)} title="Keluar dari akun?">
        <AppText color={colors.muted}>Pengajuanmu tetap tersimpan. Masuk lagi kapan saja untuk melihat statusnya.</AppText>
        <Button title="Tetap di sini" onPress={() => setLeaving(false)} />
        <Button title="Keluar" variant="danger" onPress={() => { setLeaving(false); void logout(); }} />
      </BottomSheet>
    </View>
  );
}

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

function ApplicationNumber({ value }: { value: string }) {
  const [label, setLabel] = useState("Salin");
  const copy = async () => {
    try {
      await setStringAsync(value);
      setLabel("Tersalin");
    } catch {
      setLabel("Gagal menyalin");
    }
  };
  return (
    <View style={styles.number}>
      <View style={{ flex: 1 }}>
        <AppText variant="small" color={colors.muted}>Nomor pengajuan</AppText>
        <AppText weight="bold" selectable>{value}</AppText>
      </View>
      <Pressable onPress={() => void copy()} style={styles.copy} accessibilityRole="button" accessibilityLabel={`${label} nomor pengajuan`}>
        <AppText weight="bold" color={colors.link} accessibilityLiveRegion="polite">{label}</AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 20, paddingRight: 8 },
  back: { minHeight: 52, minWidth: 44, justifyContent: "center" },
  headerTitle: { flex: 1 },
  logout: { minHeight: 52, paddingHorizontal: 12, justifyContent: "center" },
  status: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 18, gap: 8 },
  statusTitle: { fontSize: 30, lineHeight: 36, letterSpacing: -0.8 },
  statusText: { fontSize: 15, lineHeight: 22 },
  content: { paddingHorizontal: 20, paddingTop: 16, gap: 18 },
  notes: { gap: 8 },
  number: { flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  copy: { minHeight: 44, paddingLeft: 16, justifyContent: "center" },
  footer: { paddingHorizontal: 16, paddingTop: 12, backgroundColor: colors.white },
});
