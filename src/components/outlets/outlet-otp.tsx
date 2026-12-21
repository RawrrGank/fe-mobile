import { usePreventRemove } from "expo-router";
import { useRef, useState } from "react";

import { OtpInput } from "@/components/register";
import { AppText, Button, Notice, Screen } from "@/components/ui";
import { mmss, useCountdown } from "@/hooks/use-countdown";
import { errorMessage } from "@/lib/errors";
import { ApiError, useMock } from "@/services/http";
import { outlets, type OutletDetail, type PendingOutletChange } from "@/services/outlets";

export function OutletOtp({ initial, onDone, onCancel, onConflict }: {
  initial: PendingOutletChange;
  onDone: (outlet: OutletDetail) => void;
  onCancel: () => void;
  onConflict: (message: string) => void;
}) {
  const [pending, setPending] = useState(initial);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);
  const [busy, setBusy] = useState(false);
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
      <AppText>{pending.summary}</AppText>
      <AppText>Kode OTP dikirim ke {pending.emailMasked}.</AppText>
      {useMock ? <Notice tone="info">Kode OTP demo 123456</Notice> : null}
      <OtpInput value={otp} onChange={(value) => setOtp(value.replace(/\D/g, ""))} />
      <AppText>{remaining ? `Kode berlaku ${mmss(remaining)}` : "Kode OTP kedaluwarsa."}</AppText>
      {error ? <Notice tone="err">{error}</Notice> : null}
      <Button title="Konfirmasi perubahan" disabled={busy || otp.length !== 6 || remaining === 0}
        onPress={() => void run(async () => {
          const outlet = await outlets.confirm(pending.changeId, otp);
          setCompleted(true);
          allowNavigation();
          onDone(outlet);
        })} />
      <Button title="Kirim ulang OTP" variant="outline" disabled={busy} onPress={() => void run(async () => {
        setPending(await outlets.resend(pending.changeId));
        setOtp("");
      })} />
      <Button title="Batal" variant="outline" disabled={busy} onPress={cancel} />
    </Screen>
  );
}
