import { Description } from "@radix-ui/react-toast";
import { act } from "react";

export const MODULE_CATEGORIES = {
  RRHH: { label: "Recursos Humanos", order: 1, sensitive: false },
  ACCOUNTING: { label: "Contabilidad", order: 2, sensitive: false },
  HERRAMIENTAS: { label: "Herramientas", order: 3, sensitive: false },
  CONTENIDO: { label: "Contenido y social", order: 4, sensitive: false },
  ADMIN: { label: "Administración", order: 5, sensitive: true },
} as const;

export type ModuleCategory = keyof typeof MODULE_CATEGORIES;

export type ModuleKind = "module" | "capability";

export type AppModuleAction = "create" | "update" | "delete" | "password" | "share";

export const APP_MODULES = [
  { key: "WORK_SCHEDULES", kind: "module", category: "RRHH", label: "Gestionar mallas de turnos", description: "Crear y administrar mallas propias con empleados de cualquier área" },
  {
    key: "PASSWORD_VAULT",
    kind: "module",
    category: "HERRAMIENTAS",
    label: "Gestor de contraseñas",
    description: "Credenciales compartidas y personales",
    action: ["share"],
  },
  {
    key: "NOMINA",
    kind: "module",
    category: "ACCOUNTING",
    label: "Nómina",
    description: "Consolidado de novedades de nómina",
  },
  {
    key: "NOMINA_SOLICITUDES",
    kind: "module",
    category: "ACCOUNTING",
    label: "Solicitudes (Vacaciones, Ausencias, Horas extra)",
    description: "Solicitudes de vacaciones, ausencias y horas extra",
  },
  {
    key: "CESANTIAS",
    kind: "module",
    category: "RRHH",
    label: "Cesantías",
    description: "Solicitudes y gestión de cesantías",
  },
  {
    key: "LEAVES",
    kind: "module",
    category: "RRHH",
    label: "Vacaciones y ausencias",
    description: "Solicitudes de vacaciones y ausencias",
  },
  {
    key: "DELETE_LEAVE",
    kind: "module",
    category: "RRHH",
    label: "Eliminar Vacaciones y ausencias",
    description: "Eliminar vacaciones y ausencias",
  },
  {
    key: "OVERTIME",
    kind: "module",
    category: "RRHH",
    label: "Horas extra",
    description: "Registro y aprobación de horas extra",
  },
  {
    key: "LEAVES_HR_VALIDATION",
    kind: "module",
    category: "RRHH",
    label: "Validación de vacaciones compensadas",
    description: "Validación de vacaciones compensadas",
  },
  {
    key: "LEAVE_MARK_NOT_TAKEN",
    kind: "capability",
    category: "HERRAMIENTAS",
    label: "Marcar y desmarcar ausencias no tomadas",
    description: "Marcar y desmarcar ausencias no tomadas",
  },

  // ── Herramientas ──────────────────────────────────────
  {
    key: "KNOWLEDGE",
    kind: "module",
    category: "HERRAMIENTAS",
    label: "Base de conocimiento",
    description: "Documentación interna y biblioteca",
    action: ["create", "update", "delete"],
  },
  {
    key: "EQUIPMENT_LOANS",
    kind: "module",
    category: "HERRAMIENTAS",
    label: "Préstamo de equipos",
    description: "Solicitudes de equipos",
    action: ["create", "update", "delete"],
  },
  {
    key: "MAINTENANCE",
    kind: "module",
    category: "HERRAMIENTAS",
    label: "Mantenimiento",
    description: "Tickets de mantenimiento",
    action: ["create", "update", "delete"],
  },
  {
    key: "FORMS",
    kind: "module",
    category: "HERRAMIENTAS",
    label: "Formularios",
    description: "Formularios dinámicos",
    action: ["create", "update", "delete"],
  },
  {
    key: "COTIZADOR",
    kind: "module",
    category: "HERRAMIENTAS",
    label: "Cotizador",
    description: "Herramienta de cotización",
  },

  {
    key : "DIRECTORY",
    kind: "module",
    category: "HERRAMIENTAS",
    label: "Directorio Preveedores",
    description: "Directorio de proveedores",
    action: ["password", "create", "update", "delete"],
  },

  {
    key: "POINTS",
    kind: "module",
    category: "CONTENIDO",
    label: "Puntos y recompensas",
    description: "Sistema de puntos",
  },
  {
    key: "FEED",
    kind: "module",
    category: "CONTENIDO",
    label: "Feed",
    description: "Publicaciones y novedades",
    action: ["create", "update", "delete"],
  },
  {
    key: "AVIOA_DIRECTORY",
    kind: "module",
    category: "HERRAMIENTAS",
    label: "Directorio aVioa",
    description: "Acceso al link del directirio de aVioa",
  },
  {
    key: "AVIOA_GASTOS",
    kind: "module",
    category: "HERRAMIENTAS",
    label: "Gastos aVioa",
    description: "Acceso al link para registrar gastos",
  },
  {
    key: "AUXILIARY",
    kind: "module",
    category: "HERRAMIENTAS",
    label: "Modulo de Auxiliares",
    description: "Otorgar acceso al area de auxiliares para acceder al modulo",
  },
  {
    key: "COMMERCIAL",
    kind: "module",
    category: "HERRAMIENTAS",
    label: "Comercial",
    description: "Espacio de trabajo del equipo comercial",
    action: ["create", "update", "delete"],
  },
  {
    key: "BOOK_EDIT_ALLOCATIONS_BLOCKS_COMMERCIAL",
    kind: "module",
    category: "HERRAMIENTAS",
    label: "Editar cupos y reservar bloqueos",
    description:
      "A quien se le va a mostrar los botones de Editar cupos y Reservar",
  },
  {
    key: "FLIGHT_BLOCKING_NOTES",
    kind: "module",
    category: "HERRAMIENTAS",
    label: "Editar observaciones de bloqueos",
    description: "Permite crear, editar y borrar observaciones de bloqueos de vuelos",
    action: ["update"],
  },
  {
    key: "COMMERCIAL-ADMIN",
    kind: "module",
    category: "HERRAMIENTAS",
    label: "Comercial-Admin",
    description: "Espacio de administración para comercial",
    // action: ["create", "update", "delete"],
  },

  {
    key: "MANAGE-BIRTHDAY",
    kind: "module",
    category: "RRHH",
    label: "Gestión Cumpleaños",
    description: "Gestión post de cumpleaños",
  },

  // ── Administración (capacidades) ──────────────────────
  {
    key: "USERS_ADMIN",
    kind: "capability",
    category: "ADMIN",
    label: "Gestionar usuarios",
    description: "Crear, editar y desactivar usuarios del portal",
  },
  {
    key: "USERS_ADMIN_REWARDS",
    kind: "capability",
    category: "ADMIN",
    label: "Gestionar recompensas",
    description: "Administrar catálogo y asignación de recompensas",
  },
  {
    key: "USERS_ADMIN_VACATIONS",
    kind: "capability",
    category: "ADMIN",
    label: "Gestionar saldos de vacaciones",
    description: "Editar y aprobar saldos de vacaciones",
  },
  {
    key: "TRANSFERS_PROVIDERS",
    kind: "capability",
    category: "ADMIN",
    label: "Gestionar proveedores de traslados",
    description: "Crear, editar y activar proveedores de traslados",
    action: ["create", "update"],
  },
  {
    key: "TRANSFERS_CONNECTIONS",
    kind: "capability",
    category: "ADMIN",
    label: "Gestionar conexiones de traslados",
    description: "Administrar conexiones del módulo de traslados",
  },
  {
    key: "OFFERS",
    kind: "module",
    category: "HERRAMIENTAS",
    label: "Ofertas",
    description: "Modulo de gestión de ofertas",
    action: ["create", "update", "delete"],
  },
  {
    key: "OFFERS_INTERNAL",
    kind: "capability",
    category: "HERRAMIENTAS",
    label: "Ofertas internas",
    description: "Modulo de gestión de ofertas internas",
  },
] as const;

export type AppModuleKey = (typeof APP_MODULES)[number]["key"];

export const APP_MODULE_KEYS = new Set<string>(APP_MODULES.map((m) => m.key));

export function getModuleActions(
  key: AppModuleKey,
): readonly AppModuleAction[] {
  const mod = APP_MODULES.find((m) => m.key === key);
  if (!mod || !("action" in mod) || !Array.isArray(mod.action)) return [];
  return mod.action as readonly AppModuleAction[];
}
