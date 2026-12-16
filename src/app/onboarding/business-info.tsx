import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText, Notice, Button, Icon, Screen, ScreenTitle, SelectField, TextField } from "@/components/ui";
import { BUSINESS_SCALES, BUSINESS_TYPES, MONTHLY_TURNOVER_OPTIONS } from "@/constants/onboarding";
import { CATEGORIES } from "@/mocks/fixtures";
import { useApplicationDraft } from "@/hooks/use-application-draft";
import { useStepNav } from "@/hooks/use-step-nav";
import { onlyDigits } from "@/lib/format";
import { businessInfoSchema, qrisDisplayNameSchema } from "@/lib/validation";
import { useMock } from "@/services/http";
import { useCategoryPick, useOnboarding } from "@/store/onboarding-store";
import { colors, fonts, radius } from "@/theme";
import type { BusinessType } from "@/types";

type Errors = Partial<Record<"businessName" | "yearEstablished" | "businessType" | "categoryCode" | "displayNameQris" | "monthlyTurnover", string>>;

/** Step 7 — prototype `onb-info`: Isi informasi usaha kamu. */
export default function BusinessInfoStep() {
  const init = useOnboarding((s) => s.businessInfo);
  const application = useOnboarding((s) => s.application);
  const draft = useApplicationDraft();
  const businessScale = useOnboarding((s) => s.businessScale);
  const set = useOnboarding((s) => s.set);
  const { next, fromReview } = useStepNav();

  const [businessName, setBusinessName] = useState(init?.businessName ?? application?.business?.businessName ?? "");
  const [displayNameQris, setDisplayNameQris] = useState(init?.displayNameQris ?? application?.business?.displayNameQris);
  const [monthlyTurnover, setMonthlyTurnover] = useState<string>(init?.monthlyTurnover ?? application?.business?.monthlyTurnover ?? "");
  const [year, setYear] = useState(init?.yearEstablished ?? "");
  const [businessType, setBusinessType] = useState<string>(init?.businessType ?? "");
  const [referralCode, setReferralCode] = useState(init?.referralCode ?? "");
  const [errors, setErrors] = useState<Errors>({});

  // value chosen on /onboarding/category lives in a small store; cleared when this form closes
  const picked = useCategoryPick((s) => s.category);
  const pick = useCategoryPick((s) => s.pick);
  useEffect(() => () => pick(null), [pick]);
  const categoryCode = picked?.mcc ?? init?.categoryMcc ?? "";
  const category = picked ?? (init?.categoryName ? { name: init.categoryName, mcc: categoryCode } : CATEGORIES.find((c) => c.mcc === categoryCode));

  const submit = async () => {
    if (!useMock) {
      const code = picked?.code ?? init?.apiCategoryCode ?? application?.business?.businessType;
      const name = businessName.trim();
      const qris = qrisDisplayNameSchema.safeParse(displayNameQris ?? businessName);
      const turnover = MONTHLY_TURNOVER_OPTIONS.find(({ value }) => value === monthlyTurnover);
      setErrors({
        businessName: name ? undefined : "Isi nama usaha.",
        categoryCode: code ? undefined : "Pilih kategori usaha.",
        displayNameQris: qris.error?.issues[0]?.message,
        monthlyTurnover: turnover ? undefined : "Pilih omzet per bulan.",
      });
      if (!code || !name || !qris.success || !turnover) return;
      if (!(await draft.save({ business: {
        businessName: name, businessType: code, displayNameQris: qris.data, monthlyTurnover: turnover.value,
      } }))) return;
      set({ businessInfo: {
        businessName: name, apiCategoryCode: code, categoryMcc: picked?.mcc ?? init?.categoryMcc ?? "",
        displayNameQris: qris.data, monthlyTurnover: turnover.value,
        categoryName: picked?.name ?? init?.categoryName, yearEstablished: "", businessType: "INDIVIDUAL", referralCode: "",
      } });
      next(8);
      return;
    }
    const r = businessInfoSchema.safeParse({ businessName, yearEstablished: year, businessType, categoryCode, referralCode });
    if (!r.success) {
      const f = r.error.flatten().fieldErrors;
      return setErrors({
        businessName: f.businessName?.[0],
        yearEstablished: f.yearEstablished?.[0],
        businessType: f.businessType?.[0],
        categoryCode: f.categoryCode?.[0],
      });
    }
    setErrors({});
    // Draft dikirim dari ringkasan pengajuan.
    set({
      businessInfo: {
        businessName: businessName.trim(),
        yearEstablished: year,
        businessType: businessType as BusinessType,
        categoryMcc: categoryCode,
        apiCategoryCode: picked?.code ?? init?.apiCategoryCode,
        categoryName: category?.name,
        referralCode: referralCode.trim(),
      },
    });
    next(8);
  };

  return (
    <Screen back step={7} footer={<Button title={fromReview ? "Simpan" : "Lanjut"} loading={draft.busy} onPress={submit} testID="btn-next" />}>
      <ScreenTitle title="Isi informasi usaha kamu" subtitle="Pastiin data yang kamu masukin udah sesuai." />

      <View style={{ gap: 4 }}>
        <TextField
          label="Nama toko/usaha"
          value={businessName}
          onChangeText={(t) => {
            setBusinessName(t);
            setErrors((e) => ({ ...e, businessName: undefined }));
          }}
          error={errors.businessName}
          placeholder={useMock ? "Nama yang tampil di QRIS" : "Nama toko atau usaha"}
          maxLength={useMock ? 25 : undefined}
        />
        <AppText style={styles.cnt} color={colors.muted}>
          {useMock ? `${businessName.length}/25` : null}
        </AppText>
      </View>
      {!useMock ? (
        <TextField
          label="Nama tampilan QRIS"
          value={displayNameQris ?? businessName}
          onChangeText={(value) => {
            setDisplayNameQris(value);
            setErrors((current) => ({ ...current, displayNameQris: undefined }));
          }}
          error={errors.displayNameQris}
          hint="Nama yang terlihat oleh pelanggan saat membayar."
          maxLength={25}
        />
      ) : null}
      {useMock ? <>
      <TextField
        label="Tahun berdiri"
        value={year}
        onChangeText={(t) => {
          setYear(onlyDigits(t));
          setErrors((e) => ({ ...e, yearEstablished: undefined }));
        }}
        error={errors.yearEstablished}
        placeholder="Contoh: 2021"
        keyboardType="number-pad"
        maxLength={4}
      />
      <SelectField
        label="Jenis usaha"
        value={businessType}
        options={BUSINESS_TYPES.map((t) => ({ value: t.code, label: t.label }))}
        onChange={(v) => {
          setBusinessType(v);
          setErrors((e) => ({ ...e, businessType: undefined }));
        }}
        error={errors.businessType}
      />
      <SelectField
        label="Besaran usaha"
        value={businessScale ?? ""}
        options={BUSINESS_SCALES.map((s) => ({ value: s.code, label: s.title }))}
        onChange={() => undefined}
        disabled
      />
      </> : null}
      {!useMock ? (
        <SelectField
          label="Omzet per bulan"
          value={monthlyTurnover}
          options={MONTHLY_TURNOVER_OPTIONS}
          onChange={(value) => {
            setMonthlyTurnover(value);
            setErrors((current) => ({ ...current, monthlyTurnover: undefined }));
          }}
          error={errors.monthlyTurnover}
        />
      ) : null}

      {/* prototype `.ff.fbtn` → full-screen category list */}
      <View style={{ gap: 4 }}>
        <Pressable
          onPress={() => router.push({ pathname: "/onboarding/category", params: { selected: picked?.code ?? init?.apiCategoryCode ?? application?.business?.businessType ?? categoryCode } })}
          style={[styles.fbtn, !!errors.categoryCode && !categoryCode && { borderColor: colors.dangerBorder }]}
          accessibilityRole="button"
          accessibilityLabel="Kategori toko/usaha"
          testID="btn-category"
        >
          <View style={{ flex: 1 }}>
            <AppText style={{ fontSize: 11, lineHeight: 14 }} color={colors.muted}>
              Kategori toko/usaha
            </AppText>
            <AppText style={{ fontFamily: fonts.medium, fontSize: 15, lineHeight: 22 }} numberOfLines={1}>
              {category ? `${category.name} · ${category.mcc}` : "Pilih kategori toko/usaha"}
            </AppText>
          </View>
          <Icon name="down" size={16} />
        </Pressable>
        {errors.categoryCode && !categoryCode ? (
          <AppText variant="caption" color={colors.danger}>
            {errors.categoryCode}
          </AppText>
        ) : null}
      </View>

      {useMock ? <TextField
        label="Kode referral (Opsional)"
        value={referralCode}
        onChangeText={setReferralCode}
        placeholder="Kode dari petugas BNI"
        maxLength={12}
        autoCapitalize="characters"
      /> : null}
      {draft.error ? <Notice tone="err">{draft.error}</Notice> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  cnt: { fontSize: 11, textAlign: "right" },
  fbtn: {
    minHeight: 54,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingTop: 7,
    paddingBottom: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
