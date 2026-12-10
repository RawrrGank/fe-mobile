import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { StoreIllustration } from "@/components/illustrations";
import { AppText, Button, Icon, Screen, ScreenTitle } from "@/components/ui";
import { DUMMY_ACCOUNT } from "@/mocks/fixtures";
import { simulateApplicationDecision } from "@/mocks/onboarding";
import { dateLong, timeHM } from "@/lib/format";
import { useOnboarding } from "@/store/onboarding-store";
import { ApiError, useMock } from "@/services/http";
import { onboarding, revisionNotes, type Application } from "@/services/onboarding";
import { useSession, withSession } from "@/store/session-store";
import { colors } from "@/theme";

/** Prototype `onb-status`: "Pendaftaran lagi diproses BNI". */
export default function StatusScreen() {
  const o = useOnboarding();
  const login = useSession((s) => s.login);
  const [application, setApplication] = useState<Application>();
  const [message, setMessage] = useState("Memuat status pendaftaran…");
  useFocusEffect(useCallback(() => {
    if (useMock) return;
    let active = true;
    let loading = false;
    const load = async () => {
      if (loading) return;
      loading = true;
      try {
        const result = await withSession(onboarding.get);
        if (!active) return;
        setApplication(result);
        if (result.status === "DRAFT") router.replace("/onboarding/submission-type");
        if (result.status === "APPROVED") router.replace("/home");
        if (result.status === "NEED_REVISION") {
          const notes = revisionNotes(result);
          const unsupported = result.documents?.some((doc) =>
            doc.reviewStatus === "INVALID" && doc.type !== "STORE_FRONT" && doc.type !== "PRODUCT_PHOTO",
          );
          // TODO(BE): UI revisi hanya mendukung foto usaha, belum mendukung revisi field.
          if (notes.length && !unsupported && !result.revisionFields?.length) {
            useOnboarding.getState().set({ revisionNotes: notes, status: "revision" });
            router.replace("/onboarding/revision");
          }
        }
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiError && error.status === 404 && (error.code === "APPLICATION_NOT_FOUND" || error.code === "NOT_FOUND")) {
          router.replace("/onboarding/submission-type");
          return;
        }
        setApplication(undefined);
        setMessage((error as Error).message);
      } finally {
        loading = false;
      }
    };
    void load();
    const interval = setInterval(() => void load(), 30_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []));
  const at = useMock ? (o.submittedAt ?? new Date().toISOString()) : application?.submittedAt;
  const title = useMock ? "Pendaftaran lagi diproses BNI" : ({
    DRAFT: "Pengajuan masih berupa draft",
    SUBMITTED: "Pendaftaran lagi diproses BNI",
    IN_REVIEW: "Pendaftaran lagi diproses BNI",
    APPROVED: "Pendaftaran disetujui",
    NEED_REVISION: "Ada data atau dokumen yang perlu diperbaiki. Hubungi Merchant Care.",
    REJECTED: "Pendaftaran tidak disetujui",
  }[application?.status ?? "SUBMITTED"]);


  // Simulation buttons, like the prototype's side panel ("Verifikasi disetujui" / "Minta perbaikan berkas").
  // Status real dibaca saat layar kembali aktif.
  const approve = () => {
    simulateApplicationDecision("APPROVED");
    o.set({ status: "approved" });
    login({ fullName: DUMMY_ACCOUNT.holderName.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()), email: o.email });
    router.replace("/home");
  };
  const askRevision = () => {
    const result = simulateApplicationDecision("NEED_REVISION");
    o.set({
      status: "revision",
      revisionNotes: revisionNotes(result),
    });
    router.replace("/onboarding/revision");
  };

  return (
    <Screen
      footer={
        <Button
          title="Hubungi Merchant Care"
          variant="outline"
          icon="help"
          // TODO(konten): nomor/email Merchant Care dari PO.
          onPress={() => Alert.alert("Merchant Care", "Kontak Merchant Care menunggu data dari PO.")}
        />
      }
    >
      <View style={{ paddingTop: 24, alignItems: "center" }}>
        <StoreIllustration width={300} />
      </View>
      <ScreenTitle title="Status pendaftaran" subtitle={`Email pendaftaran: ${o.email || "-"}`} />

      <View style={styles.item}>
        <View style={styles.icon}>
          <Icon name="clock" size={14} color={colors.tealDark} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          {at ? <AppText variant="small" color={colors.muted}>{dateLong(at)} · {timeHM(at)} WIB</AppText> : null}
          <AppText variant="bodyStrong" weight="bold">
            {useMock || application ? title : message}
          </AppText>
          {useMock || application?.status === "SUBMITTED" || application?.status === "IN_REVIEW" ? (
            <AppText variant="small">Cek lagi progresnya di sini atau lewat email dalam rentang waktu 1 hari kerja.</AppText>
          ) : null}
          {application?.status === "DRAFT" ? <Button title="Lanjutkan pendaftaran" variant="link" onPress={() => router.push("/onboarding/submission-type")} /> : null}
        </View>
      </View>

      {useMock && o.status === "submitted" ? <View style={styles.sim}>
        <AppText variant="caption" weight="bold" color={colors.link}>
          Simulasi (hanya untuk demo slicing)
        </AppText>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Button title="Verifikasi disetujui" size="sm" variant="outline" style={{ flex: 1, paddingHorizontal: 8 }} onPress={approve} />
          <Button title="Minta perbaikan" size="sm" variant="outline" style={{ flex: 1, paddingHorizontal: 8 }} onPress={askRevision} />
        </View>
      </View> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: "row", gap: 10 },
  icon: { width: 24, height: 24, borderRadius: 12, backgroundColor: "#E6F6F5", alignItems: "center", justifyContent: "center" },
  sim: {
    marginTop: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.promoBorder,
    backgroundColor: colors.promoBg,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
});
