"use client";

import { formatClients } from "@/lib/avi-click/avi-click-api";
import { ClientChoices } from "@/types/avi-click.types";
import { useMutation } from "@tanstack/react-query";

export function useFormatClients() {
  const mutation = useMutation({
    mutationFn: ({
      input,
      choices,
    }: {
      input: string;
      choices: ClientChoices;
    }) => formatClients(input, choices),
    retry: false,
    gcTime: 0,
    networkMode: "always",
  });
  return async (input: string, choices: ClientChoices = {}) => {
    try {
      return await mutation.mutateAsync({ input, choices });
    } finally {
      mutation.reset();
    }
  };
}
