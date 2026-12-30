import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { lyrics, type SyncMode } from "@/models";

/** Puts the lyrics in this page's mode, and goes home when there are none to sync (after a reload, say). */
export function useSyncPage(mode: SyncMode) {
  const navigate = useNavigate();
  const isEmpty = lyrics.use((l) => l.lines.length === 0);

  useEffect(() => lyrics.setMode(mode), [mode]);

  useEffect(() => {
    if (isEmpty) navigate("/");
  }, [isEmpty, navigate]);
}
