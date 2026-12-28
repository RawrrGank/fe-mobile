import { Redirect, router, useLocalSearchParams, usePreventRemove } from "expo-router";
import { useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText, Button, confirmDialog, Notice, Screen, SelectField, TextField } from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import { useSupportWrites } from "@/hooks/use-mutations";
import { useRequestId } from "@/hooks/use-request-id";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { dateTime, rupiah } from "@/lib/format";
import { payments, statusLabel } from "@/services/payments";
import { DESCRIPTION_MAX, DESCRIPTION_MIN, supportTicketsEnabled, ticketCategoryLabel, type TicketCategory } from "@/services/support";
import { colors, fonts, radius } from "@/theme";

const CATEGORIES = Object.keys(ticketCategoryLabel) as TicketCategory[];
/** Kategori yang masuk akal untuk satu transaksi. */
const PAYMENT_CATEGORIES: TicketCategory[] = ["PAYMENT_MISSING", "AMOUNT_MISMATCH", "DOUBLE_PAYMENT", "REFUND", "SETTLEMENT", "OTHER"];

type Errors = { category?: string; description?: string; form?: string };

export default function NewTicket() {
  return supportTicketsEnabled ? <TicketForm /> : <Redirect href="/help" />;
}

function TicketForm() {
  const params = useLocalSearchParams<{ paymentId?: string; category?: string; description?: string }>();
  const { paymentId } = params;
  const options = paymentId ? PAYMENT_CATEGORIES : CATEGORIES;
  const [initial] = useState({
    category: options.find((value) => value === params.category) ?? "" as const,
    description: (params.description ?? "").slice(0, DESCRIPTION_MAX),
  });
  const [category, setCategory] = useState<TicketCategory | "">(initial.category);
  const [description, setDescription] = useState(initial.description);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const sent = useRef(false);
  const requestId = useRequestId();
  const { create } = useSupportWrites();
  const payment = useApiQuery(["payments", "detail", paymentId], () => payments.detail(paymentId!), { enabled: !!paymentId });

  const dirty = category !== initial.category || description !== initial.description;
  usePreventRemove(dirty, ({ repeat }) => {
    if (sent.current) return repeat();
    confirmDialog("Buang pengaduan?", "Isian yang belum dikirim akan hilang.", [
      { text: "Lanjut mengisi", style: "cancel" },
      { text: "Buang", style: "destructive", onPress: repeat },
    ]);
  });

  const submit = async () => {
    const text = description.trim();
    const next: Errors = {
      category: category ? undefined : "Pilih jenis masalah.",
      description: text.length >= DESCRIPTION_MIN ? undefined : `Ceritakan masalahnya, minimal ${DESCRIPTION_MIN} karakter.`,
    };
    setErrors(next);
    if (!category || next.description || sending.current) return;
    sending.current = true;
    setBusy(true);
    try {
      const input = { category, description: text, ...(paymentId ? { paymentId } : {}) };
      const ticket = await create({ requestId: requestId.idFor(input), ...input });
      sent.current = true;
      router.replace({ pathname: "/help/[id]", params: { id: ticket.id, sent: "1" } });
    } catch (error) {
      const details = fieldErrors(error);
      setErrors({ category: details.category, description: details.description, form: details.category || details.description ? undefined : errorMessage(error) });
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  return (
    <Screen title="Buat pengaduan" back={() => (router.canGoBack() ? router.back() : router.replace("/help"))}
      footer={<Button title="Kirim pengaduan" loading={busy} onPress={() => void submit()} testID="btn-send-ticket" />}>
      {paymentId ? (
        <View style={styles.payment} testID="ticket-payment">
          <AppText variant="caption" color={colors.muted}>Transaksi yang dilaporkan</AppText>
          {payment.value ? <>
            <AppText style={{ fontFamily: fonts.bold, fontSize: 16 }}>{rupiah(payment.value.amount)}</AppText>
            <AppText variant="caption" color={colors.muted}>{`${statusLabel[payment.value.status]} · ${dateTime(payment.value.createdAt)}`}</AppText>
          </> : payment.error ? (
            // Pengaduan tetap bisa dikirim: server mengenali transaksinya dari ID.
            <AppText variant="small" color={colors.muted}>Detail belum bisa dimuat, tetapi transaksi ini tetap ikut terkirim.</AppText>
          ) : <ActivityIndicator color={colors.tealDark} style={{ alignSelf: "flex-start" }} />}
        </View>
      ) : null}
      <SelectField label="Jenis masalah" value={category} error={errors.category} disabled={busy}
        options={options.map((value) => ({ value, label: ticketCategoryLabel[value] }))}
        onChange={(value) => { setCategory(value as TicketCategory); setErrors((current) => ({ ...current, category: undefined })); }} />
      <TextField label="Ceritakan masalahnya" value={description} error={errors.description} disabled={busy} multiline numberOfLines={6} counter
        maxLength={DESCRIPTION_MAX} testID="input-ticket-description"
        placeholder={paymentId ? "Apa yang terjadi?" : "Apa yang terjadi, kapan, dan di outlet mana?"}
        onChangeText={(value) => { setDescription(value); setErrors((current) => ({ ...current, description: undefined })); }} />
      <AppText variant="caption" color={colors.muted}>Jangan tulis password, PIN, kode OTP, atau nomor kartu.</AppText>
      {errors.form ? <Notice>{errors.form}</Notice> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  payment: { gap: 2, padding: 14, borderRadius: radius.lg, backgroundColor: colors.tealSoft },
});
