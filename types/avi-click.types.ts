export type Mode = "oc" | "clientes" | "redactor";

export type ClientChoices = Record<string, string>;

export type ClientChoice = { key: string; value: string; label: string };

export type ClientResult = {
  text: string;
  warnings: string[];
  clarification: boolean;
  options: ClientChoice[];
};

export type OrderPresentation = {
  lines: {
    level: number;
    parts: { text: string; style: "bold" | "italic" | "normal" }[];
  }[];
  plainText: string;
  html: string;
};

export type OrderResult = {
  presentation: OrderPresentation;
  warnings: string[];
};

export type Draft = { subject: string; body: string; question: string };

export type DraftAction = "create" | "shorten" | "rewrite";

export type DraftInput = {
  recipients: string;
  purpose: string;
  idea: string;
  action: DraftAction;
  draft?: Draft;
  instruction?: string;
  clarification?: string;
};

export type RedactorOptions = { recipients: string[]; purposes: string[] };
