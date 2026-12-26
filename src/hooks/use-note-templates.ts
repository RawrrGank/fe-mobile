import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { errorMessage } from "@/lib/errors";
import { queryKeys } from "@/lib/query-client";
import { useMock } from "@/services/http";
import { noteTemplatesAvailable, watchNoteTemplates, type NoteKind, type NoteTemplate } from "@/services/note-templates";
import { useAuthStore } from "@/store/session-store";

/**
 * Template catatan satu outlet. Data datang lewat langganan (Firestore) sementara layar fokus, jadi
 * hasilnya ditaruh ke cache TanStack Query: kembali ke layar langsung menampilkan data terakhir.
 */
export function useNoteTemplates(outletId: string | undefined, kind: NoteKind) {
  const client = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);
  const key = queryKeys.noteTemplates(outletId, kind);
  const enabled = !!outletId && noteTemplatesAvailable && (useMock || !!userId);
  // `skipToken`: query hanya membaca cache; isinya diisi langganan di bawah.
  const cached = useQuery<NoteTemplate[]>({ queryKey: key, queryFn: skipToken, staleTime: Infinity });
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;
      void attempt; // dibaca agar `reload` memicu langganan ulang
      setError("");
      return watchNoteTemplates(outletId, kind, (list) => {
        client.setQueryData(key, list);
        setError("");
      }, (failure) => setError(errorMessage(failure, "Template belum bisa dimuat.")));
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enabled, outletId, kind, attempt, client]),
  );

  const items = cached.data ?? [];
  const setItems = (update: (list: NoteTemplate[]) => NoteTemplate[]) =>
    client.setQueryData<NoteTemplate[]>(key, (list) => update(list ?? []));
  return { items, setItems, loading: enabled && !cached.data && !error, error, reload: () => setAttempt((n) => n + 1) };
}
