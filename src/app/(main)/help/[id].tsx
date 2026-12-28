import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { CopyRow } from "@/components/account";
import { ticketStatusColor } from "@/components/help";
import { AppText, Button, FlatRow, Notice, Screen, TextField } from "@/components/ui";
import { useApiQuery } from "@/hooks/use-api-query";
import { useSupportWrites } from "@/hooks/use-mutations";
import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { useRequestId } from "@/hooks/use-request-id";
import { errorMessage } from "@/lib/errors";
import { dateTime, rupiah } from "@/lib/format";
import { DESCRIPTION_MAX, support, supportTicketsEnabled, ticketCategoryLabel, ticketStatusLabel, type TicketDetail } from "@/services/support";
import { colors, fonts, radius } from "@/theme";

const back = () => (router.canGoBack() ? router.back() : router.replace("/help"));

export default function TicketScreen() {
  const { id, sent } = useLocalSearchParams<{ id: string; sent?: string }>();
  const enabled = supportTicketsEnabled && !!id;
  const { value, error, retry, refresh } = useApiQuery(["support", "ticket", id], () => support.detail(id), { enabled });
  const pull = usePullRefresh(refresh);
  if (!enabled) return <Redirect href="/help" />;
  if (!value) {
    return (
      <Screen title="Pengaduan" back={back}>
        {error ? <>
          <AppText color={colors.danger}>{error}</AppText>
          <Button title="Coba Lagi" variant="outline" onPress={retry} />
        </> : <ActivityIndicator color={colors.tealDark} />}
      </Screen>
    );
  }
  return (
    <Screen {...pull} title="Pengaduan" back={back}>
      {sent ? <Notice tone="ok" icon="check" title="Pengaduan terkirim">Balasan akan tampil di halaman ini.</Notice> : null}
      {error ? <AppText variant="small" color={colors.danger}>{error}</AppText> : null}
      <View style={{ gap: 2 }}>
        <AppText style={{ fontFamily: fonts.extrabold, fontSize: 20, lineHeight: 26 }}>{ticketCategoryLabel[value.category]}</AppText>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={ticketStatusColor[value.status]} testID="ticket-status">{ticketStatusLabel[value.status]}</AppText>
      </View>
      <View>
        <CopyRow label="Nomor pengaduan" value={value.ticketNumber} testID="row-ticket-number" />
        {value.payment ? (
          <FlatRow title={`Transaksi ${rupiah(value.payment.amount)}`} subtitle={value.payment.referenceNo ?? value.payment.id} chevron testID="row-ticket-payment"
            onPress={() => router.push({ pathname: "/transactions/[id]", params: { id: value.payment!.id } })} />
        ) : null}
      </View>
      <Bubble mine body={value.description} at={value.createdAt} />
      {value.messages.map((message) => (
        <Bubble key={message.id} mine={message.author === "MERCHANT"} body={message.body} at={message.createdAt} />
      ))}
      {value.status === "CLOSED" ? (
        <>
          <AppText variant="small" color={colors.muted}>Pengaduan ini sudah ditutup. Buat pengaduan baru bila masalahnya muncul lagi.</AppText>
          <Button title="Buat pengaduan baru" variant="outline" onPress={() => router.push("/help/new")} />
        </>
      ) : <Reply ticket={value} />}
    </Screen>
  );
}

function Bubble({ mine, body, at }: { mine: boolean; body: string; at: string }) {
  return (
    <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
      <AppText variant="caption" weight="semibold" color={colors.muted}>{mine ? "Kamu" : "Merchant Care"}</AppText>
      <AppText selectable>{body}</AppText>
      <AppText variant="caption" color={colors.muted}>{dateTime(at)}</AppText>
    </View>
  );
}

function Reply({ ticket }: { ticket: TicketDetail }) {
  const { reply } = useSupportWrites();
  const requestId = useRequestId();
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);

  const send = async () => {
    const text = body.trim();
    if (!text) return setError("Tulis balasan terlebih dahulu.");
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      await reply(ticket.id, { requestId: requestId.idFor(text), body: text });
      requestId.reset();
      setBody("");
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: 10 }}>
      <TextField label={ticket.status === "RESOLVED" ? "Masih bermasalah? Tulis di sini" : "Tambah keterangan"} value={body} multiline numberOfLines={3}
        maxLength={DESCRIPTION_MAX} error={error} disabled={busy} onChangeText={(value) => { setBody(value); setError(""); }} testID="input-ticket-reply" />
      <Button title="Kirim balasan" variant="outline" loading={busy} onPress={() => void send()} testID="btn-send-reply" />
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: { maxWidth: "88%", gap: 4, padding: 12, borderRadius: radius.lg },
  mine: { alignSelf: "flex-end", backgroundColor: colors.tealSoft },
  theirs: { alignSelf: "flex-start", backgroundColor: colors.surface },
});
