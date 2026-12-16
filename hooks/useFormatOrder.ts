"use client";

import { formatOrder } from "@/lib/avi-click/avi-click-api";
import { useMutation } from "@tanstack/react-query";

export function useFormatOrder() {
  const mutation = useMutation({
    mutationFn: formatOrder,
    retry: false,
    gcTime: 0,
    networkMode: "always",
  });
  return async (input: string) => {
    try {
      return await mutation.mutateAsync(input);
    } finally {
      mutation.reset();
    }
  };
}
