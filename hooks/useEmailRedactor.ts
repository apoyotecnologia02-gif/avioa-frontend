"use client";

import { generateDraft } from "@/lib/avi-click/avi-click-api";
import { DraftInput } from "@/types/avi-click.types";
import { useMutation } from "@tanstack/react-query";

export function useEmailRedactor() {
  const mutation = useMutation({
    mutationFn: generateDraft,
    retry: false,
    gcTime: 0,
    networkMode: "always",
  });

  return async (input: DraftInput) => {
    try {
      return await mutation.mutateAsync(input);
    } finally {
      mutation.reset();
    }
  };
}
