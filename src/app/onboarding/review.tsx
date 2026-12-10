import { router } from "expo-router";
import { useRef, useState, type ReactNode } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { AppText, Button, Checkbox, Screen, ScreenTitle } from "@/components/ui";
import { businessTypeLabel, PHOTO_SLOTS, photoTitle, scaleTitle } from "@/constants/onboarding";
import { CATEGORIES, DUMMY_ACCOUNT } from "@/mocks/fixtures";
import { formatPhone } from "@/lib/format";
import { stepRoute } from "@/lib/routing";
import { useMock } from "@/services/http";
import { onboarding, photoTypes } from "@/services/onboarding";
import { withSession } from "@/store/session-store";
import { useOnboarding } from "@/store/onboarding-store";
import { colors, fonts, radius } from "@/theme";

/** Step 10 — prototype `onb-sum`: "Periksa lagi data kamu". */
export default function ReviewStep() {
  const o = useOnboarding();
  const [agree1, setAgree1] = useState(false);
  const [agree2, setAgree2] = useState(false);

  const info = o.businessInfo;
  const addr = o.address;
  const cat = info?.categoryName ? { name: info.categoryName, mcc: info.categoryMcc } : CATEGORIES.find((c) => c.mcc === info?.categoryMcc);
  const uploaded = PHOTO_SLOTS.filter((s) => o.photos[s.type]).map((s) => photoTitle(s.type));

  // "Ubah" → open that step; after saving it comes back here (see useStepNav)
  const edit = (step: number) => {
    o.set({ returnToReview: true });
    router.push(stepRoute(step));
  };

  const uploadedFiles = useRef<Partial<Record<keyof typeof o.photos, { uri: string; id: string }>>>({});
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (submitting.current || !agree1 || !agree2) return;
    submitting.current = true;
    setBusy(true);
    try {
      const consent = { agreeTerms: agree1, agreeDataPrivacy: agree2 };
      // TODO(BE): petakan dokumen pendukung serta data KYC/KYB yang belum dicakup UI.
      if (!useMock && o.photos.SUPPORTING_DOC) throw new Error("Jenis dokumen pendukung belum dapat dipetakan.");
      if (!useMock && !info?.apiCategoryCode) throw new Error("Pilih kembali kategori usaha dari daftar backend.");
      if (!useMock && addr && !addr.apiCityCode) throw new Error("Pilih kembali kota dari daftar backend.");

      const run = <T,>(request: (token: string) => Promise<T>) =>
        useMock ? request("") : withSession(request);
      const draft = await run((token) => onboarding.save(token, {
        owner: o.ktp ? { name: o.ktp.name, nik: o.ktp.nik } : undefined,
        bankAccount: o.accountNumber
          ? { accountNumber: o.accountNumber, accountHolderName: o.ktp?.name }
          : undefined,
        business: info ? {
          businessName: info.businessName,
          businessType: info.apiCategoryCode,
          city: addr?.apiCityCode,
          address: addr ? [addr.street, addr.village, addr.district, addr.city, addr.province, addr.postalCode].join(", ") : undefined,
        } : undefined,
      }));
      const ktpPhoto = o.ktpPhoto;
      // TODO(BE): sepakati penggantian dokumen dengan tipe sama sebelum mengganti KTP tersimpan.
      if (ktpPhoto && !draft.documents?.some((doc) => doc.type === "KTP")) {
        await run((token) => onboarding.upload(token, "KTP", ktpPhoto));
      }
      for (const { type } of PHOTO_SLOTS) {
        const photo = o.photos[type];
        const apiType = photoTypes[type];
        if (!photo || !apiType) continue;
        const previous = draft.documents?.filter((doc) => doc.type === apiType) ?? [];
        let uploaded = uploadedFiles.current[type];
        if (uploaded?.uri !== photo.uri || !previous.some((doc) => doc.id === uploaded?.id)) {
          const saved = await run((token) => onboarding.upload(token, apiType, photo));
          uploaded = { uri: photo.uri, id: saved.id };
          uploadedFiles.current[type] = uploaded;
        }
        for (const doc of previous) {
          if (doc.id !== uploaded.id) await run((token) => onboarding.remove(token, doc.id));
        }
      }

      const summary = await run(onboarding.summary);
      if (!summary.complete) {
        throw new Error(summary.missing.map((item) => item.message ?? item.field).filter(Boolean).join("\n") || "Data pengajuan belum lengkap.");
      }
      const result = await run((token) => onboarding.submit(token, consent));
      o.set({ status: "submitted", submittedAt: result.submittedAt ?? null, revisionNotes: [] });
      router.replace("/onboarding/status");
    } catch (error) {
      Alert.alert("Gagal mengirim pendaftaran", (error as Error).message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen
      back
      step={10}
      footer={<Button title="Kirim pendaftaran" disabled={busy || !(agree1 && agree2)} onPress={submit} testID="btn-submit-application" />}
    >
      <ScreenTitle title="Periksa lagi data kamu" subtitle="Ketuk Ubah untuk memperbaiki data. Setelah selesai, kamu kembali ke halaman ini." />

      <SumCard title="Rekening & No. HP" onEdit={() => edit(1)}>
        <AppText style={styles.line}>
          BNI ••{o.accountNumber.slice(-4)} · {(useMock ? DUMMY_ACCOUNT.holderName : "—")}
        </AppText>
        <AppText style={styles.line}>
          +62 {formatPhone("0" + o.phone).slice(1)}
          {o.phoneUpdatedDigitally ? (
            <AppText style={[styles.line, { color: colors.success, fontFamily: fonts.semibold }]}> · diperbarui digital</AppText>
          ) : null}
        </AppText>
      </SumCard>
      <SumCard title="Akun login" onEdit={() => edit(2)} lines={[o.email, "Password sudah dibuat"]} />
      <SumCard title="Jenis pengajuan & besaran" onEdit={() => edit(6)} lines={[`${o.submissionType ?? "-"} · ${scaleTitle(o.businessScale)}`]} />
      <SumCard
        title="Informasi usaha"
        onEdit={() => edit(7)}
        lines={[
          `${info?.businessName ?? "-"} · berdiri ${info?.yearEstablished ?? "-"}`,
          businessTypeLabel(info?.businessType),
          cat ? `${cat.name} (${cat.mcc})` : "-",
        ]}
      />
      <SumCard
        title="Alamat usaha"
        onEdit={() => edit(8)}
        lines={addr ? [addr.street, `${[addr.village, addr.district, addr.city, addr.province].join(", ")} ${addr.postalCode}`] : ["-"]}
      />
      <SumCard title="Foto dokumen" onEdit={() => edit(9)} lines={[uploaded.length ? `${uploaded.join(", ")} terunggah` : "-"]} />

      <Checkbox
        checked={agree1}
        onChange={setAgree1}
        label="Saya menyetujui Syarat & Ketentuan merchant wondr dan biaya MDR QRIS sesuai ketentuan Bank Indonesia."
      />
      <Checkbox checked={agree2} onChange={setAgree2} label="Data yang saya isi benar dan saya izinkan BNI memverifikasinya." />
    </Screen>
  );
}

function SumCard({ title, lines, children, onEdit }: { title: string; lines?: string[]; children?: ReactNode; onEdit: () => void }) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{title}</AppText>
        <Button title="Ubah" variant="link" onPress={onEdit} />
      </View>
      {children ??
        lines?.map((l, i) => (
          <AppText key={i} style={styles.line}>
            {l}
          </AppText>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: "#E3EBEA", borderRadius: radius.lg - 2, paddingVertical: 8, paddingHorizontal: 14, gap: 2 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  line: { fontSize: 13, lineHeight: 19, color: colors.muted },
});
