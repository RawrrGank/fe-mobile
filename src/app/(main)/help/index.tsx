import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { MenuSection } from "@/components/account";
import { Faq, MerchantCareContacts, TicketRow } from "@/components/help";
import { AppText, FlatRow, PagedFooter, Screen } from "@/components/ui";
import { usePagedList } from "@/hooks/use-paged-list";
import { usePullRefresh } from "@/hooks/use-pull-refresh";
import { paymentSearchEnabled } from "@/services/payments";
import { support, supportTicketsEnabled, type Ticket } from "@/services/support";
import { colors } from "@/theme";

const PREVIEW = 3;

/** Bantuan pemilik: cari transaksi, pengaduan, dan pertanyaan umum. */
export default function Help() {
  const back = () => (router.canGoBack() ? router.back() : router.replace("/account"));
  return supportTicketsEnabled ? <HelpWithTickets back={back} /> : (
    <Screen title="Bantuan" back={back} contentStyle={{ gap: 10 }}>
      <MenuSection band={false}>
        <SearchRow />
      </MenuSection>
      <MenuSection title="Pertanyaan umum"><Faq /></MenuSection>
      <CareSection />
      <AppText variant="small" color={colors.muted}>Salin ringkasan dari Detail Transaksi sebelum menghubungi supaya datanya lengkap.</AppText>
    </Screen>
  );
}

const CareSection = () => (
  <MenuSection title="Merchant Care"><MerchantCareContacts subject="Bantuan wondr Merchant" /></MenuSection>
);

const SearchRow = () => (
  <FlatRow icon="search" title="Cari transaksi" subtitle={`Dengan nominal, ${paymentSearchEnabled ? "nomor referensi" : "ID transaksi"}, atau tanggal`} chevron
    onPress={() => router.push("/transactions")} testID="help-search" />
);

function HelpWithTickets({ back }: { back: () => void }) {
  const [all, setAll] = useState(false);
  const list = usePagedList(["support", "tickets"], (page) => support.list({ page }), (ticket: Ticket) => ticket.id);
  const pull = usePullRefresh(list.refresh);
  const { items, loading, error } = list;
  const shown = all ? items : items.slice(0, PREVIEW);
  const hidden = !all && items.length > PREVIEW;
  return (
    <Screen {...pull} title="Bantuan" back={back} contentStyle={{ gap: 10 }}>
      <MenuSection band={false}>
        <SearchRow />
        <FlatRow icon="edit" title="Buat pengaduan" subtitle="Untuk masalah yang belum terjawab di bawah" chevron
          onPress={() => router.push("/help/new")} testID="help-new-ticket" />
      </MenuSection>
      <MenuSection title="Pengaduan saya">
        {shown.map((ticket) => <TicketRow key={ticket.id} ticket={ticket} />)}
        {hidden ? <FlatRow icon="list" title={`Lihat semua (${list.total ?? items.length})`} chevron onPress={() => setAll(true)} testID="help-all-tickets" /> : null}
        {!items.length && !loading && !error ? (
          <AppText variant="small" color={colors.muted} style={{ paddingVertical: 12 }}>Belum ada pengaduan.</AppText>
        ) : null}
        {(loading && !items.length) || error || all ? (
          <PagedFooter loading={loading} error={error} hasNext={all && list.hasNext} onRetry={list.retry} onMore={list.loadMore} />
        ) : <View />}
      </MenuSection>
      <MenuSection title="Pertanyaan umum"><Faq /></MenuSection>
      <CareSection />
    </Screen>
  );
}
