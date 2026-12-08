import { OptionCard, Screen, ScreenTitle } from "@/components/ui";
import { useStepNav } from "@/hooks/use-step-nav";
import { useOnboarding } from "@/store/onboarding-store";

/** Step 5 — prototype `onb-jenis`. Tapping QRIS selects it and goes on; EDC is "Segera Hadir". */
export default function SubmissionTypeStep() {
  const value = useOnboarding((s) => s.submissionType);
  const set = useOnboarding((s) => s.set);
  const { next } = useStepNav();

  return (
    <Screen back step={5}>
      <ScreenTitle title="Jenis pengajuan" subtitle="Pilih metode pembayaran yang mau dipakai untuk transaksi bisnis kamu." />
      <OptionCard
        icon="qr"
        title="QRIS"
        description="Terima pembayaran dari pelanggan secara praktis dengan metode QRIS di perangkat kamu."
        selected={value === "QRIS"}
        chevron
        onPress={() => {
          set({ submissionType: "QRIS" });
          next(6);
        }}
      />
      <OptionCard
        icon="cash"
        title="EDC"
        tag="Segera Hadir"
        description="Terima pembayaran kartu debit/kredit, TapCash, dan QRIS di mesin EDC. Untuk sementara, buatnya di cabang terdekat ya."
        disabled
      />
    </Screen>
  );
}
