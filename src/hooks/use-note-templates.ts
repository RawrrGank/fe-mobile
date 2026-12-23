import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { errorMessage } from "@/lib/errors";
import { noteTemplates, noteTemplatesAvailable, type NoteKind, type NoteTemplate } from "@/services/note-templates";

/** Loads the outlet's templates of one kind whenever the screen gains focus (so edits made elsewhere show up). */
export function useNoteTemplates(outletId: string | undefined, kind: NoteKind) {
  const [items, setItems] = useState<NoteTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (!outletId || !noteTemplatesAvailable) return;
      void attempt; // dibaca agar `reload` memicu muat ulang
      let alive = true;
      setLoading(true);
      noteTemplates
        .list(outletId, kind)
        .then((list) => alive && (setItems(list), setError("")))
        .catch((failure: unknown) => alive && setError(errorMessage(failure, "Template belum bisa dimuat.")))
        .finally(() => alive && setLoading(false));
      return () => { alive = false; };
    }, [outletId, kind, attempt]),
  );

  return { items, setItems, loading, error, reload: () => setAttempt((n) => n + 1) };
}
