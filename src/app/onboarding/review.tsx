import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { AppText, Button, Checkbox, Screen, ScreenTitle } from "@/components/ui";
import { businessTypeLabel, PHOTO_SLOTS, photoTitle, scaleTitle } from "@/constants/onboarding";
import { CATEGORIES, DUMMY_ACCOUNT } from "@/data/dummy";
import { formatPhone } from "@/lib/format";
import { stepRoute } from "@/lib/routing";
import { useOnboarding } from "@/store/onboarding-store";
import { colors, fonts, radius } from "@/theme";

/** Step 10 — prototype `onb-sum`: "Periksa lagi data kamu". */
export default function ReviewStep() {
  const o = useOnboarding();
  const [agree1, setAgree1] = useState(false);
  const [agree2, setAgree2] = useState(false);

  const info = o.businessInfo;
  const addr = o.address;
  const cat = CATEGORIES.find((c) => c.mcc === info?.categoryMcc);
  const uploaded = PHOTO_SLOTS.filter((s) => o.photos[s.type]).map((s) => photoTitle(s.type));

  // "Ubah" → open that step; after saving it comes back here (see useStepNav)
  const edit = (step: number) => {
    o.set({ returnToReview: true });
    router.push(stepRoute(step));
  };

  const submit = () => {
    // TODO(integrasi): kirim pendaftaran ke backend.
    o.set({ status: "submitted", submittedAt: new Date().toISOString(), revisionNotes: [] });
    router.replace("/onboarding/status");
  };

  return (
    <Screen
      back
      step={10}
      footer={<Button title="Kirim pendaftaran" disabled={!(agree1 && agree2)} onPress={submit} testID="btn-submit-application" />}
    >
      <ScreenTitle title="Periksa lagi data kamu" subtitle="Ketuk Ubah untuk memperbaiki data. Setelah selesai, kamu kembali ke halaman ini." />

      <SumCard title="Rekening & No. HP" onEdit={() => edit(1)}>
        <AppText style={styles.line}>
          BNI ••{o.accountNumber.slice(-4)} · {DUMMY_ACCOUNT.holderName}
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
