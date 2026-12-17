"use client";

import { useState, useMemo, useEffect } from "react";
import { useDirectorio } from "@/hooks/useDirectorio";
import { DirectorioLayout } from "./DirectorioLayout";
import type { Attachment, Filters, Lead, ProviderDraft } from "./types";
import { contactsFromMatrix, type ImportContact } from "./import-utils";
import { downloadDirectoryCsv } from "./export-csv";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import { api } from "@/lib/axios";
import { useAuthStore } from "@/store/authStore";
import { hasModuleAction } from "@/lib/permissions";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "../ui/button";

const emptyLead: ProviderDraft = {
  company: "",
  nit: "",
  address: "",
  country: "Por confirmar",
  category: "",
  destinations: "",
  contact: "",
  role: "",
  email: "",
  phone: "",
  whatsapp: "",
  emergencyEmail: "",
  emergencyPhone: "",
  emergencyWhatsapp: "",
  emergencyAdditional: "",
  website: "",
  connectivity: "",
  commercialConditions: "",
  tc: "Por evaluar",
  status: "En proceso",
  stage: "En proceso",
  priority: "Media",
  nextAction: "",
  nextActionDate: "",
  notes: "",
  activityLog: "",
  paymentMethods: "",
  creditAvailable: "Por confirmar",
  creditAmount: "",
};

export default function DirectorioPage() {
  const { leads, loading, createLead, updateLead, removeLead, addActivity } =
    useDirectorio();

  const [filters, setFilters] = useState<Filters>({
    search: "",
    country: "Todos los países",
    category: "Todos los tipos",
    stage: "Activo",
    status: "Todos los estados",
    date: "Todos",
  });

  const user = useAuthStore((s) => s.user);

  const canSeeCredentials = hasModuleAction(user, "DIRECTORY", "password");
  const canCreate = hasModuleAction(user, "DIRECTORY", "create");
  const canUpdate = hasModuleAction(user, "DIRECTORY", "update");
  const canDelete = hasModuleAction(user, "DIRECTORY", "delete");

  const [selected, setSelected] = useState<Lead | null>(null);

  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<"new" | "edit">("new");
  const [draft, setDraft] = useState<ProviderDraft>(emptyLead);
  const [fileToRemove, setFileToRemove] = useState<{
    id: string;
    fileName: string;
  } | null>(null);

  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isEmailOpen, setIsEmailOpen] = useState(false);
  const [isCredentialsOpen, setIsCredentialsOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<Lead | null>(null);

  const [importRows, setImportRows] = useState<ImportContact[]>([]);
  const [importChosen, setImportChosen] = useState<boolean[]>([]);
  const [importBusy, setImportBusy] = useState(false);
  const [importError, setImportError] = useState("");
  const [importFilename, setImportFilename] = useState("");
  const [importSheetNames, setImportSheetNames] = useState<string[]>([]);
  const [importSheetName, setImportSheetName] = useState("");
  const [importResult, setImportResult] = useState<any>(null);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [contactTab, setContactTab] = useState<"commercial" | "emergency">(
    "commercial",
  );

  const [credentialsDraft, setCredentialsDraft] = useState({
    portalUrl: "",
    email: "",
    password: "",
  });

  useEffect(() => {
    if (!selected) {
      setAttachments([]);
      return;
    }
    api
      .get(`/directorio/${selected.id}/attachments`)
      .then(({ data }) => setAttachments(data))
      .catch(() => setAttachments([]));
  }, [selected]);

  useEffect(() => {
    if (!selected || !canSeeCredentials) {
      setSelectedCredentials({ portalUrl: "", email: "", password: "" });
      return;
    }
    api
      .get(`/directorio/${selected.id}/credentials`)
      .then(({ data }) => setSelectedCredentials(data))
      .catch(() =>
        setSelectedCredentials({ portalUrl: "", email: "", password: "" }),
      );
  }, [selected, canSeeCredentials]);

  const [selectedCredentials, setSelectedCredentials] = useState({
    portalUrl: "",
    email: "",
    password: "",
  });

  const openCredentials = async (providerId: string) => {
    try {
      const { data } = await api.get(`/directorio/${providerId}/credentials`);
      setCredentialsDraft(data);
      setIsCredentialsOpen(true);
    } catch {
      toast.error("Error al cargar credenciales");
    }
  };

  const handleUpload = async (files: File[]) => {
    if (!selected) return;
    for (const file of files) {
      const formData = new FormData();
      formData.append("file", file);
      try {
        const { data } = await api.post(
          `/directorio/${selected.id}/attachments`,
          formData,
          {
            headers: { "Content-Type": "multipart/form-data" },
          },
        );
        setAttachments((prev) => [...prev, data]);
        toast.success("Archivo subido");
      } catch {
        toast.error(`Error al subir ${file.name}`);
      }
    }
  };

  const [showPassword, setShowPassword] = useState(false);

const handleReadFile = async (file: File) => {
  setImportBusy(true);
  setImportError("");
  setImportFilename(file.name);

  try {

    if (file.name.endsWith(".json")) {
      const text = await file.text();
      const json = JSON.parse(text);
      const providers = json.proveedores || json; 
      
      if (!Array.isArray(providers)) {
        throw new Error("El JSON debe contener un arreglo de proveedores.");
      }


      const rows = providers.map((p: any) => ({
        id: p.id || undefined,
        company: p.company || "",
        nit: p.nit || "",
        country: p.country || "",
        category: p.category || "Otro",
        contact: p.contact || "",
        role: p.role || "",
        email: p.email || "",
        phone: p.phone || "",
        whatsapp: p.whatsapp || "",
        website: p.website || "",
        connectivity: p.connectivity || "",
        commercialConditions: p.commercialConditions || "",
        tc: p.tc || "Por evaluar",
        status: p.status || "En proceso",
        priority: p.priority || "Media",
        nextAction: p.nextAction || "",
        nextActionDate: p.nextActionDate || "",
        notes: p.notes || "",
        paymentMethods: p.paymentMethods || "",
        creditAvailable: p.creditAvailable || "Por confirmar",
        creditAmount: p.creditAmount || "",
        emergencyEmail: p.emergencyEmail || "",
        emergencyPhone: p.emergencyPhone || "",
        emergencyWhatsapp: p.emergencyWhatsapp || "",
        emergencyAdditional: p.emergencyAdditional || "",
        address: p.address || "",
      }));

      setImportRows(rows);
      setImportChosen(rows.map(() => true));
    } else {
      // Es Excel/CSV, seguimos con XLSX como antes
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: "array" });
      const firstSheet = workbook.SheetNames[0];
      setImportSheetNames(workbook.SheetNames);
      setImportSheetName(firstSheet);
      const worksheet = workbook.Sheets[firstSheet];
      const matrix = XLSX.utils.sheet_to_json(worksheet, { header: 1, blankrows: false, defval: "" }) as unknown[][];
      const rows = contactsFromMatrix(matrix);
      setImportRows(rows);
      setImportChosen(rows.map(() => true));
    }
  } catch (e: any) {
    setImportError(e.message || "Error al leer el archivo");
    setImportRows([]);
  } finally {
    setImportBusy(false);
  }
};

  const handleImportSave = async () => {
    setImportBusy(true);
    const toSave = importRows.filter((_, i) => importChosen[i]);

    let created = 0;
    for (const row of toSave) {
      const ok = await createLead(row as any);
      if (ok) created++;
    }

    setImportResult({
      created: Array(created).fill({ id: "1", company: "Ok" }),
      skipped: Array(toSave.length - created).fill("Error"),
    });
    setImportBusy(false);
  };

  const visible = useMemo(() => {
    return leads.filter((l) => {
      if (l.stage !== filters.stage) return false;
      if (
        filters.category !== "Todos los tipos" &&
        l.category !== filters.category
      )
        return false;
      if (filters.status !== "Todos los estados" && l.status !== filters.status)
        return false;
      if (
        filters.country !== "Todos los países" &&
        l.country !== filters.country
      )
        return false;

      if (filters.search) {
        const s = filters.search.toLowerCase();
        const match =
          l.company.toLowerCase().includes(s) ||
          l.contact.toLowerCase().includes(s) ||
          l.email.toLowerCase().includes(s);
        if (!match) return false;
      }
      return true;
    });
  }, [leads, filters]);

  const handleNew = () => {
    setEditorMode("new");
    setDraft(emptyLead);
    setIsEditorOpen(true);
  };

  const handleEdit = (lead: Lead) => {
    setEditorMode("edit");
    setDraft(lead);
    console.log("Editing lead:", lead.id);
    setIsEditorOpen(true);
  };

  const handleSave = async () => {
    if (!draft.company.trim() || !draft.category) {
      toast.error("Empresa y tipo son obligatorios");
      return;
    }
    let ok;
    if (editorMode === "new") {
      ok = await createLead(draft);
    } else {
      ok = await updateLead(draft.id!, draft);
    }
    if (ok) setIsEditorOpen(false);
  };

  const handleDelete = async () => {
    if (!removeTarget) return;
    const ok = await removeLead(removeTarget.id);
    if (ok) {
      setRemoveTarget(null);
      if (selected?.id === removeTarget.id) setSelected(null);
    }
  };

  if (loading)
    return (
      <div className="p-10 text-center text-foreground">
        Cargando directorio...
      </div>
    );

  return (
    <>
      <DirectorioLayout
        username="Tu Usuario"
        canCreate={canCreate}
        canUpdate={canUpdate}
        canDelete={canDelete}
        error=""
        notice=""
        leads={leads}
        visible={visible}
        selected={selected}
        canSeeCredentials={canSeeCredentials}
        filters={filters}
        countries={Array.from(new Set(leads.map((l) => l.country))).filter(
          Boolean,
        )}
        counts={leads.reduce(
          (acc, lead) => {
            acc[lead.category] = (acc[lead.category] || 0) + 1;
            return acc;
          },
          {} as Record<string, number>,
        )}
        stats={{
          total: leads.length,
          connected: leads.filter((l) => l.status === "Conectado").length,
          pending: leads.filter((l) => l.nextAction).length,
          highPriority: leads.filter((l) => l.priority === "Alta").length,
          overdue: 0,
          dueToday: 0,
        }}
        onFilters={setFilters}
        onStage={(stage) => setFilters((f) => ({ ...f, stage }))}
        onSelect={setSelected}
        onCompose={() => setIsEmailOpen(true)}
        onExport={() => downloadDirectoryCsv(leads)}
        onImport={() => setIsImportOpen(true)}
        onNew={handleNew}
        onSignOut={() => {
          /* Logout */
        }}
        detail={{
          canUpdate,
          canDelete,
          contactTab: contactTab,
          onContactTab: (tab) => setContactTab(tab),
          credentials: selectedCredentials,
          showPassword: showPassword,
          onTogglePassword: () => setShowPassword((v) => !v),
          onEditCredentials: () => {
            if (selected && canSeeCredentials) {
              openCredentials(selected.id);
            }
          },
          files: attachments,
          fileActions: {
            onUpload: handleUpload,
            onDownload: (file) => window.open(file.url, "_blank"),
            onPreview: (file) => window.open(file.url, "_blank"),
            onRemove: (file) => {
              setFileToRemove({ id: file.id, fileName: file.fileName });
            },
          },
          activityText: "",
          onActivityText: () => {},
          onAddActivity: () => {
            if (selected) addActivity(selected.id, "Prueba");
          },
          onEdit: handleEdit,
          onRemove: setRemoveTarget,
          onCompose: () => setIsEmailOpen(true),
        }}
        editor={{
          open: isEditorOpen,
          mode: editorMode,
          draft,
          files: [],
          readOnly: !(editorMode === "new" ? canCreate : canUpdate),
          onChange: setDraft,
          onFiles: () => {},
          onClose: () => setIsEditorOpen(false),
          onSave: handleSave,
        }}
        importer={{
          state: {
            open: isImportOpen,
            rows: importRows,
            chosen: importChosen,
            allFields: false,
            filename: importFilename,
            sheetNames: importSheetNames,
            sheetName: importSheetName,
            busy: importBusy,
            error: importError,
            warnings: [],
            result: importResult,
          },
          onClose: () => setIsImportOpen(false),
          onReadFile: handleReadFile,
          onSheet: () => {},
          onAllFields: () => {},
          onChosen: (i, v) => {
            const newChosen = [...importChosen];
            newChosen[i] = v;
            setImportChosen(newChosen);
          },
          onRow: (i, row) => {
            const newRows = [...importRows];
            newRows[i] = row;
            setImportRows(newRows);
          },
          onSave: handleImportSave,
        }}
        email={{
          open: isEmailOpen,
          templateId: "contactos",
          audience: "Todos",
          providerId: "",
          values: {},
          draft: { to: "", cc: "", subject: "", body: "" },
          notice: "",
          onClose: () => setIsEmailOpen(false),
          onAudience: () => {},
          onTemplate: () => {},
          onProvider: () => {},
          onValue: () => {},
          onDraft: () => {},
          onCopy: () => {},
        }}
        credentialsEditor={{
          open: isCredentialsOpen,
          draft: credentialsDraft,
          readOnly: true,
          showPassword: showPassword,
          onToggle: () => setShowPassword((v) => !v),
          onChange: (newDraft) => setCredentialsDraft(newDraft),
          onClose: () => {
            setIsCredentialsOpen(false);
            setShowPassword(false);
          },
          onSave: async () => {
            if (!selected) return;
            try {
              await api.patch(
                `/directorio/${selected.id}/credentials`,
                credentialsDraft,
              );
              toast.success("Accesos guardados");
              setIsCredentialsOpen(false);

              await openCredentials(selected.id);
            } catch {
              toast.error("Error al guardar accesos");
            }
          },
        }}
      />

      <Dialog
        open={!!fileToRemove}
        onOpenChange={(open) => {
          if (!open) setFileToRemove(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Eliminar archivo</DialogTitle>
            <DialogDescription className="break-all">
              ¿Seguro que quieres eliminar{" "}
              <strong>{fileToRemove?.fileName}</strong>? Esta acción no se puede
              deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFileToRemove(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (!fileToRemove) return;
                try {
                  await api.delete(
                    `/directorio/attachments/${fileToRemove.id}`,
                  );
                  setAttachments((prev) =>
                    prev.filter((a) => a.id !== fileToRemove.id),
                  );
                  toast.success("Archivo eliminado");
                  setFileToRemove(null);
                } catch {
                  toast.error("Error al eliminar el archivo");
                }
              }}
            >
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
