import { useRef, useState } from "react";

import { errorMessage } from "@/lib/errors";
import { ApiError, useMock } from "@/services/http";
import { applicationFieldErrors, bankAccountError, onboarding, type Application, type Draft } from "@/services/onboarding";
import { useOnboarding } from "@/store/onboarding-store";
import { withSession } from "@/store/session-store";

export function useApplicationDraft() {
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});

  async function save(draft: Draft, update?: (application: Application) => Promise<Application>) {
    if (saving.current) return false;
    saving.current = true;
    setBusy(true);
    setError("");
    setFields({});
    const store = useOnboarding.getState();
    try {
      const result = Object.keys(draft).length || !store.application
        ? await (useMock ? onboarding.save("", draft) : withSession((token) => onboarding.save(token, draft)))
        : store.application;
      store.set({ application: result });
      if (update) store.set({ application: await update(result) });
      return true;
    } catch (failure) {
      setFields(applicationFieldErrors(failure));
      setError((failure instanceof ApiError ? bankAccountError(failure.code) : undefined) ?? errorMessage(failure));
      return false;
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return { save, busy, error, fields, clearField: (key: string) => {
    setFields(({ [key]: _cleared, ...rest }) => rest);
    setError("");
  } };
}
