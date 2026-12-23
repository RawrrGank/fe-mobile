import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { errorMessage } from "@/lib/errors";
import { useMock } from "@/services/http";
import { noteTemplatesAvailable, watchNoteTemplates, type NoteKind, type NoteTemplate } from "@/services/note-templates";
import { useSession } from "@/store/session-store";

/** Loads the outlet's templates of one kind whenever the screen gains focus (so edits made elsewhere show up). */
export function useNoteTemplates(outletId: string | undefined, kind: NoteKind) {
  const [items, setItems] = useState<NoteTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const userId = useSession((state) => state.user?.id);

  useFocusEffect(
    useCallback(() => {
      if (!outletId || !noteTemplatesAvailable || (!useMock && !userId)) return;
      void attempt; // dibaca agar `reload` memicu muat ulang
      setLoading(true);
      setItems([]);
      setError("");
      return watchNoteTemplates(outletId, kind, (list) => {
        setItems(list);
        setError("");
        setLoading(false);
      }, (failure) => {
        setError(errorMessage(failure, "Template belum bisa dimuat."));
        setLoading(false);
      });
    }, [outletId, kind, attempt, userId]),
  );

  return { items, setItems, loading, error, reload: () => setAttempt((n) => n + 1) };
}
