"use client";
import { useEffect, useRef, useState } from "react";
import {
  Mail,
  Copy,
  Check,
  Sparkles,
  ArrowLeft,
  LoaderCircle,
} from "lucide-react";
import type {
  Draft,
  DraftAction as Action,
  RedactorOptions,
} from "@/types/avi-click.types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useEmailRedactor } from "@/hooks/useEmailRedactor";
import {
  getRedactorOptions,
  getRedactorStatus,
} from "@/lib/avi-click/avi-click-api";

export default function EmailRedactor({
  onBusy,
}: {
  onBusy: (busy: boolean) => void;
}) {
  const [recipient, setRecipient] = useState("");
  const [purpose, setPurpose] = useState("");
  const [idea, setIdea] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [clarification, setClarification] = useState("");
  const [busy, setLocalBusy] = useState<Action | null>(null);
  const setBusy = (value: Action | null) => {
    setLocalBusy(value);
    onBusy(!!value);
  };
  const generateDraft = useEmailRedactor();
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [pendingAction, setPendingAction] = useState<Action>("create");
  const [editing, setEditing] = useState(false);
  const [instruction, setInstruction] = useState("");
  const [options, setOptions] = useState<RedactorOptions>({
    recipients: [],
    purposes: [],
  });
  const { recipients, purposes } = options;
  const resultRef = useRef<HTMLDivElement>(null);
  const lock = useRef(false);
  useEffect(() => {
    let active = true;
    Promise.all([getRedactorStatus(), getRedactorOptions()])
      .then(([status, values]) => {
        if (active) {
          setConfigured(status.configured);
          setOptions(values);
        }
      })
      .catch(() => {
        if (active)
          setError("No se pudo verificar la disponibilidad del redactor.");
      });
    return () => {
      active = false;
    };
  }, []);
  async function generate(action: Action = "create") {
    if (lock.current) return;
    if (!recipient || !purpose || !idea.trim()) {
      setError(
        "Selecciona a quién escribes, qué necesitas y cuéntanos tu idea.",
      );
      return;
    }
    if (question && !answer.trim()) {
      setError("Responde la pregunta para completar el correo.");
      return;
    }
    if (action === "rewrite" && !instruction.trim()) {
      setError("Escribe cómo quieres cambiar la redacción.");
      return;
    }
    const resolved = answer.trim()
      ? [clarification, question + " " + answer.trim()]
          .filter(Boolean)
          .join("\n")
      : clarification;
    lock.current = true;
    setBusy(action);
    setError("");
    setCopied(false);
    try {
      const data = await generateDraft({
        recipients: recipient,
        purpose,
        idea,
        action,
        draft: draft ?? undefined,
        instruction,
        clarification: resolved,
      });
      setClarification(resolved);
      setAnswer("");
      if (data.question) {
        setQuestion(data.question);
        setPendingAction(action);
      } else {
        setDraft(data);
        setQuestion("");
        setEditing(false);
        setInstruction("");
        setTimeout(() => resultRef.current?.focus(), 0);
      }
    } catch (e) {
      setError(
        e instanceof Error && e.name === "TimeoutError"
          ? "La generación tardó más de lo esperado. Intenta nuevamente."
          : e instanceof Error
            ? e.message
            : "No pudimos conectar con el servicio. Intenta nuevamente.",
      );
    } finally {
      lock.current = false;
      setBusy(null);
    }
  }
  async function copy() {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(
        (draft.subject.trim() ? "Asunto: " + draft.subject + "\n\n" : "") +
          draft.body,
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(
        "No pudimos copiar. Selecciona el texto y cópialo directamente.",
      );
    }
  }
  function reset() {
    setRecipient("");
    setPurpose("");
    setIdea("");
    setDraft(null);
    setQuestion("");
    setAnswer("");
    setClarification("");
    setError("");
    setEditing(false);
    setInstruction("");
    setCopied(false);
  }
  return (
    <div className="min-w-0">
      <section className="min-w-0 space-y-4 p-4 sm:p-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground [&_b]:font-medium [&_b]:text-foreground">
            AVI-CLICK <span>/</span>
            <b>Redactor de correos</b>
          </div>
          <Badge variant="secondary">Reservas · Emisiones · Pagos</Badge>
        </header>
        <Card className="mx-auto w-full max-w-3xl gap-4">
          <CardHeader className="gap-2 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-lg bg-primary/10 text-primary">
              <Mail size={25} />
            </div>
            <CardTitle className="text-xl">Redactor de Correos aVioa</CardTitle>
            <CardDescription>
              Escribe lo que necesitas y nosotros te ayudamos a redactarlo.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {configured === false && (
              <Alert role="status">
                <AlertDescription>
                  La redacción con IA está pendiente de activación. El
                  formulario ya está disponible; la generación se habilitará al
                  conectar el servicio.
                </AlertDescription>
              </Alert>
            )}
            {!draft ? (
              <form
                className="space-y-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  void generate(question ? pendingAction : "create");
                }}
              >
                <fieldset
                  className="min-w-0 space-y-3 disabled:opacity-60"
                  disabled={!!busy || !!question}
                >
                  <legend className="mb-2 flex items-center gap-2 text-sm font-semibold">
                    <Badge variant="secondary">1</Badge>¿A quién va dirigido?
                  </legend>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {recipients.map((r) => (
                      <Button
                        key={r}
                        type="button"
                        aria-pressed={recipient === r}
                        variant={recipient === r ? "default" : "outline"}
                        disabled={!!busy || !!question}
                        className="h-auto min-h-10 min-w-0 justify-between whitespace-normal text-left [overflow-wrap:anywhere]"
                        onClick={() => setRecipient(r)}
                      >
                        {r}
                        {recipient === r && <Check size={17} />}
                      </Button>
                    ))}
                  </div>
                </fieldset>
                <fieldset
                  className="min-w-0 space-y-3 disabled:opacity-60"
                  disabled={!!busy || !!question}
                >
                  <legend className="mb-2 flex items-center gap-2 text-sm font-semibold">
                    <Badge variant="secondary">2</Badge>¿Qué necesitas?
                  </legend>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {purposes.map((p) => (
                      <Button
                        key={p}
                        type="button"
                        aria-pressed={purpose === p}
                        variant={purpose === p ? "default" : "outline"}
                        disabled={!!busy || !!question}
                        className="h-auto min-h-10 min-w-0 justify-between whitespace-normal text-left [overflow-wrap:anywhere]"
                        onClick={() => setPurpose(p)}
                      >
                        {p}
                        {purpose === p && <Check size={17} />}
                      </Button>
                    ))}
                  </div>
                </fieldset>
                <fieldset
                  className="min-w-0 space-y-3 disabled:opacity-60"
                  disabled={!!busy || !!question}
                >
                  <legend className="mb-2 flex items-center gap-2 text-sm font-semibold">
                    <Badge variant="secondary">3</Badge>
                    <Label htmlFor="mail-idea">
                      Cuéntame qué necesitas decir
                    </Label>
                  </legend>
                  <p className="text-sm text-muted-foreground">
                    Escríbelo como te salga. Nosotros lo organizamos.
                  </p>
                  <Textarea
                    id="mail-idea"
                    value={idea}
                    maxLength={10000}
                    onChange={(e) => setIdea(e.target.value)}
                    placeholder="Juan revisar reserva PI1234, el nombre está mal"
                    rows={6}
                    required
                  />
                </fieldset>
                {question && (
                  <div className="space-y-3 rounded-md border bg-muted/30 p-3">
                    <Label htmlFor="mail-answer" className="leading-relaxed">
                      {question}
                    </Label>
                    <Input
                      id="mail-answer"
                      value={answer}
                      maxLength={2000}
                      onChange={(e) => setAnswer(e.target.value)}
                      disabled={!!busy}
                      autoFocus
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-auto whitespace-normal"
                      disabled={!!busy}
                      onClick={() => {
                        setQuestion("");
                        setAnswer("");
                      }}
                    >
                      Volver a mi idea
                    </Button>
                  </div>
                )}
                <Button
                  className="h-auto whitespace-normal"
                  type="submit"
                  disabled={
                    !!busy ||
                    configured !== true ||
                    !recipients.length ||
                    !purposes.length
                  }
                >
                  {busy ? (
                    <LoaderCircle
                      className="motion-safe:animate-spin"
                      size={19}
                    />
                  ) : (
                    <Sparkles size={19} />
                  )}{" "}
                  {busy
                    ? "Creando tu correo…"
                    : question
                      ? "Completar mi correo"
                      : "Crear mi correo"}
                </Button>
              </form>
            ) : (
              <div
                className="space-y-4 outline-none"
                ref={resultRef}
                tabIndex={-1}
              >
                <div className="flex items-center gap-2">
                  <span className="grid size-8 place-items-center rounded-full bg-primary/10 text-primary">
                    <Check size={19} />
                  </span>
                  <h2 className="text-lg font-semibold">
                    Tu correo está listo
                  </h2>
                </div>
                <p className="text-sm text-muted-foreground">
                  Puedes editarlo aquí antes de copiarlo.
                </p>
                <Label htmlFor="mail-subject">
                  Asunto{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    (cuando corresponda)
                  </span>
                </Label>
                <Input
                  id="mail-subject"
                  value={draft.subject}
                  maxLength={500}
                  disabled={!!busy}
                  onChange={(e) => {
                    setDraft({ ...draft, subject: e.target.value });
                    setCopied(false);
                  }}
                  placeholder="Sin asunto nuevo"
                />
                <Label htmlFor="mail-body">Mensaje</Label>
                <Textarea
                  id="mail-body"
                  value={draft.body}
                  maxLength={12000}
                  rows={10}
                  disabled={!!busy}
                  onChange={(e) => {
                    setDraft({ ...draft, body: e.target.value });
                    setCopied(false);
                  }}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    className="h-auto whitespace-normal"
                    disabled={!!busy || !draft.body.trim()}
                    onClick={copy}
                  >
                    {copied ? <Check size={18} /> : <Copy size={18} />}{" "}
                    {copied ? "Copiado" : "Copiar correo"}
                  </Button>
                  <Button
                    variant="outline"
                    className="h-auto whitespace-normal"
                    disabled={!!busy || !draft.body.trim()}
                    onClick={() => generate("shorten")}
                  >
                    {busy === "shorten" ? (
                      <LoaderCircle
                        className="motion-safe:animate-spin"
                        size={18}
                      />
                    ) : null}
                    Hacerlo más corto
                  </Button>
                  <Button
                    variant="outline"
                    className="h-auto whitespace-normal"
                    disabled={!!busy || !draft.body.trim()}
                    onClick={() => {
                      setEditing(!editing);
                      setError("");
                    }}
                  >
                    Cambiar redacción
                  </Button>
                </div>
                {editing && (
                  <form
                    className="space-y-3 rounded-md border bg-muted/30 p-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void generate("rewrite");
                    }}
                  >
                    <Label htmlFor="mail-instruction">
                      ¿Cómo quieres cambiarlo?
                    </Label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Input
                        id="mail-instruction"
                        maxLength={500}
                        value={instruction}
                        onChange={(e) => setInstruction(e.target.value)}
                        disabled={!!busy}
                        placeholder="Más amable, más formal o más directo"
                        autoFocus
                      />
                      <Button
                        variant="outline"
                        className="h-auto whitespace-normal"
                        disabled={!!busy || !instruction.trim()}
                      >
                        {busy === "rewrite" ? "Cambiando…" : "Aplicar cambio"}
                      </Button>
                    </div>
                  </form>
                )}
                {question && (
                  <div className="space-y-3 rounded-md border bg-muted/30 p-3">
                    <Label htmlFor="mail-answer" className="leading-relaxed">
                      {question}
                    </Label>
                    <Input
                      id="mail-answer"
                      value={answer}
                      maxLength={2000}
                      onChange={(e) => setAnswer(e.target.value)}
                      disabled={!!busy}
                    />
                    <Button
                      variant="outline"
                      className="h-auto whitespace-normal"
                      disabled={!!busy || !answer.trim()}
                      onClick={() => generate(pendingAction)}
                    >
                      Completar cambio
                    </Button>
                  </div>
                )}
                <Button
                  variant="ghost"
                  className="h-auto whitespace-normal"
                  disabled={!!busy}
                  onClick={reset}
                >
                  <ArrowLeft size={17} />
                  Crear otro correo
                </Button>
              </div>
            )}
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <p className="text-center text-xs text-muted-foreground">
              Revisa el borrador antes de utilizarlo. Los correos no se envían
              automáticamente.
            </p>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
