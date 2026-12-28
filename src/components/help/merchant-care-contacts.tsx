import { useState } from "react";
import { Linking, View } from "react-native";

import { AppText, FlatRow, Notice } from "@/components/ui";
import { useCopy } from "@/hooks/use-copy";
import { MERCHANT_CARE, merchantCareMailto, merchantCareTel } from "@/lib/merchant-care";
import { useMock } from "@/services/http";
import { colors } from "@/theme";

type Channel = "phone" | "email";
const FALLBACK: Record<Channel, string> = {
  phone: `Telepon tidak bisa dibuka di perangkat ini. Hubungi ${MERCHANT_CARE.phone} dari ponsel lain.`,
  email: `Aplikasi email tidak bisa dibuka. Kirim email ke ${MERCHANT_CARE.email}.`,
};

/** Telepon, email, dan salin ringkasan. `summary` mengisi email dan bisa disalin untuk dibacakan saat menelepon. */
export function MerchantCareContacts({ subject, summary }: { subject: string; summary?: string }) {
  const { copied, copy } = useCopy();
  const [failed, setFailed] = useState<Channel>();

  // Langsung dibuka tanpa `canOpenURL`, yang di iOS dan Android perlu deklarasi native (APK baru).
  const open = (channel: Channel, url: string) => {
    setFailed(undefined);
    Linking.openURL(url).catch(() => setFailed(channel));
  };

  return (
    <View>
      <FlatRow icon="phone" title="Telepon Merchant Care" subtitle={MERCHANT_CARE.phone} chevron
        onPress={() => open("phone", merchantCareTel)} testID="care-phone" />
      <FlatRow icon="mail" title="Kirim email" subtitle={MERCHANT_CARE.email} chevron bottomBorder={!!summary}
        onPress={() => open("email", merchantCareMailto(subject, summary && `${summary}\n\nKendala: `))} testID="care-email" />
      {summary ? (
        <FlatRow icon={copied ? "check" : "copy"} title={copied ? "Ringkasan disalin" : "Salin ringkasan"} bottomBorder={false}
          subtitle="Untuk disebutkan saat menelepon" onPress={() => copy("summary", summary)} testID="care-copy" />
      ) : null}
      {failed ? <Notice>{FALLBACK[failed]}</Notice> : null}
      <AppText variant="caption" color={colors.muted} style={{ paddingTop: 8 }}>
        {`Jangan berikan password, PIN, atau kode OTP kepada siapa pun.${useMock ? " Mode demo: kontak ini nyata, tetapi datanya contoh." : ""}`}
      </AppText>
    </View>
  );
}
