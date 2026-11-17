"use client";

import { useEffect } from "react";
import { toast } from "sonner";

/**
 * Mostra o resultado de uma Server Action (`ok` ou `error`) num toast. Cada resposta é um objeto novo,
 * então cada salvamento gera exatamente um toast. Erros de campo continuam aparecendo junto do campo.
 */
export function useActionToast(state: { ok?: string; error?: string } | undefined) {
  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success(state.ok);
    else if (state.error) toast.error(state.error);
  }, [state]);
}
