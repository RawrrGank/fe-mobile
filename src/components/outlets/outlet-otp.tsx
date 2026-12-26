import { usePreventRemove } from "expo-router";
import { useRef, useState } from "react";

import { useOutletWrites } from "@/hooks/use-mutations";
import { OtpInput } from "@/components/register";
import { AppText, Button, Notice, Screen } from "@/components/ui";
import { mmss, useCountdown } from "@/hooks/use-countdown";
import { errorMessage } from "@/lib/errors";
import { ApiError, useMock } from "@/services/http";
import { outlets, type OutletDetail, type PendingOutletChange } from "@/services/outlets";
import { colors, fonts } from "@/theme";

export function OutletOtp({ initial, onDone, onCancel, onConflict }: {
  initial: PendingOutletChange;
  onDone: (outlet: OutletDetail) => void;
  onCancel: () => void;
  onConflict: (message: string) => void;
}) {
  const writes = useOutletWrites();
  const [pending, setPending] = useState(initial);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const inFlight = useRef(false);
  const remaining = useCountdown(pending.expiresAt);

  async function run(action: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (failure) {
      const message = errorMessage(failure);
      if (failure instanceof ApiError && ["OUTLET_CHANGE_CONFLICT", "OUTLET_CHANGE_NOT_FOUND", "OUTLET_NOT_FOUND"].includes(failure.code ?? "")) {
        onConflict(message);
      } else {
        setError(message);
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  const cancel = () => void run(async () => {
    await outlets.cancel(pending.changeId);
    onCancel();
  });

  const allowNavigation = usePreventRemove(!completed, cancel);

  return (
    <Screen title="Verifikasi perubahan outlet" back={cancel}>
      <AppText variant="small" color={colors.muted}>Yang akan berubah</AppText>
      <AppText style={{ fontFamily: fonts.bold }}>{pending.summary}</AppText>
      <AppText>{`Masukkan 6 digit kode yang dikirim ke ${pending.emailMasked}.`}</AppText>
      {useMock ? <Notice tone="info">Kode OTP demo 123456</Notice> : null}
      <OtpInput value={otp} onChange={(value) => setOtp(value.replace(/\D/g, ""))} />
      <AppText variant="small" color={remaining ? colors.muted : colors.danger}>{remaining ? `Kode berlaku ${mmss(remaining)}` : "Kode OTP kedaluwarsa. Kirim ulang kode."}</AppText>
      {tried && otp.length !== 6 && remaining ? <AppText variant="small" color={colors.danger} accessibilityRole="alert">Masukkan 6 digit kode OTP.</AppText> : null}
      {error ? <Notice tone="err">{error}</Notice> : null}
      <Button title="Konfirmasi perubahan" disabled={busy}
        onPress={() => {
          setTried(true);
          // An expired code already says so above the button.
          if (otp.length !== 6 || remaining === 0) return;
          void run(async () => {
          const outlet = await writes.confirm(pending.changeId, otp);
          setCompleted(true);
          allowNavigation();
          onDone(outlet);
          });
        }} />
      <Button title="Kirim ulang kode" variant="link" disabled={busy} onPress={() => void run(async () => {
        setPending(await outlets.resend(pending.changeId));
        setOtp("");
      })} />
      <Button title="Batalkan perubahan" variant="link" disabled={busy} onPress={cancel} />
    </Screen>
  );
}
