"use client";
import { useState, useEffect, useRef } from "react";
import {
  FileText,
  Plus,
  Copy,
  Check,
  Send,
  Users,
  MessageSquare,
  ShieldCheck,
  ClipboardCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from "@/components/ui/empty";
import { cn } from "@/lib/utils";
import type {
  ClientChoices,
  ClientChoice,
  ClientResult,
  OrderPresentation,
} from "@/types/avi-click.types";
type Mode = "oc" | "clientes";
import { OrderResult } from "./FormatResult";
import { useFormatOrder } from "@/hooks/useFormatOrder";
import { useFormatClients } from "@/hooks/useFormatClient";
import { examples } from "@/lib/avi-click/avi-click-examples";
type Message = {
  presentation?: OrderPresentation;
  role: "user" | "assistant";
  text: string;
  warnings?: string[];
  kind?: "question" | "result";
};
export default function FormatConversation({
  mode,
  onBusy,
}: {
  mode: Mode;
  onBusy: (busy: boolean) => void;
}) {
  const lock = useRef(false);
  const formatOrder = useFormatOrder();
  const formatClients = useFormatClients();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Record<Mode, Message[]>>({
    oc: [],
    clientes: [],
  });
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState("");
  const [help, setHelp] = useState(false);
  const [busy, setLocalBusy] = useState(false);
  const setBusy = (value: boolean) => {
    setLocalBusy(value);
    onBusy(value);
  };
  useEffect(() => {
    setInput("");
    setNotice("");
  }, [mode]);
  const [clientsSource, setClientsSource] = useState("");
  const [clientSelections, setClientSelections] = useState<ClientChoices>({});
  const [clientClarification, setClientClarification] = useState(false);
  const [clientOptions, setClientOptions] = useState<ClientChoice[]>([]);
  const [source, setSource] = useState("");
  const current = messages[mode];
  const latest =
    mode === "clientes" && clientClarification
      ? undefined
      : [...current]
          .reverse()
          .find((m) => m.role === "assistant" && m.kind !== "question");
  const name =
    mode === "oc"
      ? "Plantilla correos / OC"
      : "Plantilla datos clientes extensión";
  function showClientResult(text: string, result: ClientResult) {
    setClientClarification(result.clarification);
    setClientOptions(result.options);
    setMessages((previous) => ({
      ...previous,
      clientes: [
        ...previous.clientes,
        { role: "user", text },
        {
          role: "assistant",
          text: result.text,
          warnings: result.warnings,
          kind: result.clarification ? "question" : "result",
        },
      ],
    }));
    setNotice(
      result.clarification
        ? "Confirma el dato indicado para evitar un registro incorrecto."
        : "",
    );
  }

  async function send() {
    const text = input.trim();
    if (!text || lock.current) return;

    if (mode === "oc") {
      const combined = source ? source + "\n\n" + text : text;
      lock.current = true;
      setBusy(true);
      try {
        const { data: result } = await formatOrder(combined);
        setSource(combined);
        setMessages((previous) => ({
          ...previous,
          oc: [
            ...previous.oc,
            { role: "user", text },
            {
              role: "assistant",
              text: result.presentation.plainText,
              presentation: result.presentation,
              warnings: result.warnings,
              kind: "result",
            },
          ],
        }));
        setNotice("");
        setInput("");
      } catch (error) {
        setNotice(
          error instanceof Error
            ? error.message
            : "No se pudo organizar la información.",
        );
      } finally {
        lock.current = false;
        setBusy(false);
      }
      return;
    }

    if (clientClarification && clientOptions.length) {
      const normalize = (value: string) =>
        value
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .trim();
      const matching = clientOptions.filter((option) =>
        normalize(option.label).includes(normalize(text)),
      );
      if (matching.length === 1) {
        await chooseClient(matching[0]);
        return;
      }
      if (!/\b(?:CC|TI|RC|FN|pasaporte|nombre|documento)\b/i.test(text)) {
        setNotice(
          "Selecciona una de las opciones del panel para confirmar el dato.",
        );
        return;
      }
    }

    lock.current = true;
    setBusy(true);
    try {
      const result = await formatClients(text);
      setClientsSource(text);
      setClientSelections({});
      showClientResult(text, result);
      setInput("");
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "No se pudo organizar la información.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function chooseClient(option: ClientChoice) {
    if (lock.current) return;
    const selections = { ...clientSelections, [option.key]: option.value };
    lock.current = true;
    setBusy(true);
    try {
      const result = await formatClients(clientsSource, selections);
      setClientSelections(selections);
      showClientResult(option.label, result);
      setInput("");
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "No se pudo confirmar el dato.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function copy(text: string, presentation?: OrderPresentation) {
    try {
      if (
        presentation &&
        typeof ClipboardItem !== "undefined" &&
        navigator.clipboard.write
      ) {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({
              "text/plain": new Blob([presentation.plainText], {
                type: "text/plain",
              }),
              "text/html": new Blob([presentation.html], { type: "text/html" }),
            }),
          ]);
        } catch {
          await navigator.clipboard.writeText(presentation.plainText);
        }
      } else
        await navigator.clipboard.writeText(presentation?.plainText ?? text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setNotice(
        "No se pudo copiar. Selecciona el texto del resultado y cópialo.",
      );
    }
  }
  function reset() {
    setMessages((p) => ({ ...p, [mode]: [] }));
    setInput("");
    setNotice("");
    if (mode === "clientes") {
      setClientsSource("");
      setClientSelections({});
      setClientClarification(false);
      setClientOptions([]);
    }
    if (mode === "oc") setSource("");
  }
  return (
    <div className="min-w-0">
      <section className="min-w-0 space-y-4 p-4 sm:p-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground [&_b]:font-medium [&_b]:text-foreground">
            Asistente de formatos <span>/</span>
            <b>{name}</b>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={busy} onClick={reset}>
              <Plus size={18} /> Nueva solicitud
            </Button>
            <Button
              variant="outline"
              aria-expanded={help}
              onClick={() => setHelp(!help)}
            >
              Guía de uso
            </Button>
          </div>
        </header>
        <div className="flex flex-wrap items-center gap-2 rounded-md bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
          <Badge variant="secondary">FORMATO BASE</Badge>
          <span>
            {mode === "oc"
              ? "Plantilla oficial · extracción de texto."
              : "Formato de pasajeros · base oficial de asesores."}
          </span>
        </div>
        <div className="grid min-w-0 grid-cols-1 items-start gap-4 @[54rem]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <section className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="text-xs font-medium tracking-wide text-muted-foreground">
                  TU SOLICITUD
                </span>
                <h1 className="mt-1 text-xl font-semibold tracking-tight">
                  {mode === "oc"
                    ? "De la reserva al correo."
                    : "Los datos, en orden."}
                </h1>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <MessageSquare size={16} />
                Sesión actual
              </span>
            </div>
            {help && (
              <Alert className="relative pr-12">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="absolute top-2 right-2"
                  aria-label="Cerrar guía"
                  onClick={() => setHelp(false)}
                >
                  <X size={17} />
                </Button>
                <AlertTitle className="line-clamp-none whitespace-normal">
                  Cómo preparar tu información
                </AlertTitle>
                <AlertDescription className="space-y-2">
                  <p>
                    {mode === "oc"
                      ? "Pega la información tal como la recibes. Se reconocen relaciones explícitas como hotel, operador, asesor, fechas, pagos y pasajeros. Desde el primer mensaje recibirás únicamente la plantilla oficial con los datos que enviaste, sin preguntas, notas ni contenido adicional. Los datos no suministrados quedan vacíos, sin deducirlos. Los campos faltantes quedan vacíos; el asesor debe completarlos y revisar los pasajeros, documentos, fechas y valores antes de enviar la solicitud al auxiliar o a Reservas. La oficina y el nombre del asesor son opcionales y se incorporan cuando aparecen en el texto o correo que pegas. La extracción local es limitada y aún no interpreta imágenes ni todos los textos libres."
                      : "Pega uno o varios pasajeros, aunque estén en una sola línea o separados por comas, barras o saltos de línea. Se normalizan documentos y fechas; se conserva el tipo de documento indicado. Si se reciben cédula y pasaporte, se prioriza el pasaporte. Si hay una ambigüedad, se pedirá aclaración antes de generar."}
                  </p>
                  <p>
                    {mode === "oc"
                      ? "Se utiliza EJEMPLO PLANTILLA ORDEN. La plantilla diligenciada aún no se ha recibido. El chat no se guarda al salir."
                      : "El correo y celular se toman exclusivamente del archivo CORREO Y CELULAR ASESORES. Si no indicas asesor, se usan gerenciaviajes@avioa.co y 3114264291. El chat no se guarda al salir."}
                  </p>
                </AlertDescription>
              </Alert>
            )}
            <div
              className="min-h-64 max-h-[55vh] space-y-3 overflow-y-auto rounded-lg border bg-muted/20 p-3"
              role="log"
              aria-label="Conversación"
            >
              {current.length === 0 ? (
                <Empty className="border-0 p-4 md:p-6">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      {mode === "oc" ? (
                        <FileText size={26} />
                      ) : (
                        <Users size={26} />
                      )}
                    </EmptyMedia>
                    <EmptyTitle>¿Qué necesitas organizar?</EmptyTitle>
                    <EmptyDescription>
                      {mode === "oc"
                        ? "Pega la reserva tal como la recibes. Recibirás directamente la plantilla con los datos disponibles. Completa los campos vacíos y revísala antes de enviarla al auxiliar o a Reservas."
                        : "Pega los datos de los pasajeros y, si corresponde, el nombre del asesor. Recibirás un único bloque listo para copiar."}
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      className="h-auto w-full justify-start whitespace-normal px-3 py-3 text-left"
                      onClick={() => setInput(examples[mode])}
                    >
                      <ClipboardCheck size={18} />
                      <span className="min-w-0 flex-1">
                        Probar con un ejemplo
                        <small className="block text-xs text-muted-foreground">
                          Datos ficticios · puedes modificarlos
                        </small>
                      </span>
                      <Plus size={16} />
                    </Button>
                    <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                      <ShieldCheck size={16} />
                      Solo se utiliza la información que ingresas.
                    </div>
                  </EmptyContent>
                </Empty>
              ) : (
                current.map((m, i) => (
                  <article
                    className={cn(
                      "min-w-0 rounded-lg border p-3 text-sm",
                      m.role === "user"
                        ? "ml-4 bg-accent text-accent-foreground"
                        : "mr-2 bg-card text-card-foreground",
                    )}
                    key={i}
                  >
                    <div className="mb-2 text-xs font-medium tracking-wide text-muted-foreground">
                      {m.role === "user"
                        ? "TU INFORMACIÓN"
                        : m.kind === "question"
                          ? "DATOS POR CONFIRMAR"
                          : mode === "clientes"
                            ? "DATOS DE PASAJEROS"
                            : "BORRADOR DE FORMATO BASE"}
                    </div>
                    {m.presentation ? (
                      <OrderResult presentation={m.presentation} />
                    ) : (
                      <pre
                        className={cn(
                          "whitespace-pre-wrap [overflow-wrap:anywhere] leading-relaxed",
                          mode === "clientes" && m.kind === "result"
                            ? "font-mono text-xs"
                            : "font-sans text-sm",
                        )}
                      >
                        {mode === "clientes" && m.kind === "result" ? (
                          <code>{m.text}</code>
                        ) : (
                          m.text
                        )}
                      </pre>
                    )}
                    {m.role === "assistant" && m.kind !== "question" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="mt-2 h-auto px-0"
                        onClick={() => copy(m.text, m.presentation)}
                      >
                        <Copy size={15} />
                        Copiar borrador
                      </Button>
                    )}
                  </article>
                ))
              )}
            </div>
            <Card className="gap-3 p-4">
              <Label htmlFor="request">
                Información para {name.toLowerCase()}
              </Label>
              <Textarea
                id="request"
                className="min-h-28 max-h-72 resize-y"
                disabled={busy}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  mode === "oc"
                    ? "Pega aquí la reserva, aunque venga desordenada…\nEjemplo: viajan del 20 al 22 septiembre a Cartagena desde Rionegro, hotel Dreams Karibana, operador Perfect, asesor Doris…"
                    : examples.clientes
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault();
                    send();
                  }
                }}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>Ctrl + Enter para organizar</span>
                <Button onClick={send} disabled={!input.trim() || busy}>
                  {busy ? "Organizando…" : "Organizar"}
                  <Send size={16} />
                </Button>
              </div>
            </Card>
            <div
              className="min-h-5 text-sm text-muted-foreground"
              role="status"
            >
              {notice ||
                (mode === "clientes"
                  ? "Revisa documentos, fechas y valores antes de utilizar el borrador."
                  : "")}
            </div>
          </section>
          <Card
            role="complementary"
            aria-label="Resultado"
            className="min-w-0 gap-0 py-0"
          >
            <CardHeader className="flex flex-row items-center gap-3 border-b px-4 py-4">
              <div className="grid size-10 shrink-0 place-items-center rounded-md bg-muted text-primary">
                <ClipboardCheck size={19} />
              </div>
              <div>
                <CardTitle>Resultado</CardTitle>
                <CardDescription>Listo para revisar y copiar</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="min-w-0 space-y-4 p-4">
              {mode === "clientes" && clientClarification ? (
                <div className="space-y-3 text-sm [&_p]:whitespace-pre-wrap [&_p]:break-words">
                  <h3 className="font-semibold">Confirma este dato</h3>
                  <p>{current.at(-1)?.text}</p>
                  {clientOptions.map((o) => (
                    <Button
                      className="h-auto w-full justify-start whitespace-normal [overflow-wrap:anywhere] text-left"
                      disabled={busy}
                      key={o.key + o.value}
                      onClick={() => chooseClient(o)}
                    >
                      {o.label}
                    </Button>
                  ))}
                  {!clientOptions.length && (
                    <p>
                      Corrige el dato indicado y reenvía la información por el
                      chat.
                    </p>
                  )}
                </div>
              ) : latest ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
                    {name}
                    <Badge variant="outline">Borrador</Badge>
                  </div>
                  {latest.presentation ? (
                    <OrderResult
                      presentation={latest.presentation}
                      className="max-h-[55vh] overflow-auto rounded-md border bg-muted/30 p-3"
                    />
                  ) : (
                    <pre
                      className={cn(
                        "max-h-[55vh] overflow-auto whitespace-pre-wrap [overflow-wrap:anywhere] rounded-md border bg-muted/30 p-3 leading-relaxed",
                        mode === "clientes"
                          ? "font-mono text-xs"
                          : "font-sans text-sm",
                      )}
                    >
                      {mode === "clientes" ? (
                        <code>{latest.text}</code>
                      ) : (
                        latest.text
                      )}
                    </pre>
                  )}
                  <Button
                    className="h-auto w-full justify-start whitespace-normal [overflow-wrap:anywhere] text-left"
                    onClick={() => copy(latest.text, latest.presentation)}
                  >
                    {copied ? <Check size={17} /> : <Copy size={17} />}{" "}
                    {copied ? "Copiado" : "Copiar resultado"}
                  </Button>
                </>
              ) : (
                <Empty className="border-0 p-4 md:p-8">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <FileText />
                    </EmptyMedia>
                    <EmptyTitle>Tu borrador aparecerá aquí</EmptyTitle>
                    <EmptyDescription>
                      Envía la información desde el chat para organizarla en el
                      formato seleccionado.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              )}
            </CardContent>
            <CardFooter className="flex flex-col items-start gap-2 border-t bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
              <span>FORMATO DE REFERENCIA</span>

              <p>
                {mode === "oc"
                  ? "Plantilla oficial importada · instrucciones recibidas."
                  : "Base oficial de asesores importada."}
              </p>
            </CardFooter>
          </Card>
        </div>
      </section>
    </div>
  );
}
