import type { ElementType } from "react";
import {
  Home,
  User,
  Clock,
  Gift,
  FileText,
  Shield,
  UserPlus,
  Users,
  Key,
  KeyRound,
  Calculator,
  CalendarDays,
  Book,
  DollarSign,
  CircleDollarSign,
  Coins,
  ClipboardList,
  Wrench,
  Compass,
  BookOpen,
  PackageSearch,
  UserPen,
} from "lucide-react";
import { isAdminRole, isLeaderOrManagerOrAdminRole } from "@/lib/roles";
import { AppModuleKey } from "./modules";
import { hasModuleAccess, UserWithModules } from "./permissions";

/**
 * Quien puede ver un item o grupo:
 * - "all": todos los empleados
 * - "leader": solo LEADER, MANAGER, ADMIN
 * - "admin": solo ADMIN
 */

export type NavVisibility = "all" | "leader" | "admin";

export interface NavLeaf {
  href: string;
  label: string;
  icon?: ElementType;
  visibility?: NavVisibility;

  /** Si no se define, el item es público para cualquier usuario autenticado. */
  module?: AppModuleKey;
  /** Additional permissions required together with module. */
  requiredModules?: AppModuleKey[];
  /** true = coincide solo con la ruta exacta */
  exact?: boolean;

  // si es un link externo para solo redirigir
  external?: boolean;
}

export interface NavGroup {
  /** clave unica, usada para persistir el estado abierto/cerrado */
  key: string;
  label: string;
  icon: ElementType;
  visibility?: NavVisibility;

  /** Si no se define, el grupo es público. Solo se oculta si tiene `module` y el usuario no tiene acceso. */
  module?: AppModuleKey;
  href?: string;
  items?: NavLeaf[];
}

export interface NavSection {
  /** Etiqueta de seccion (ej: "GESTIóN"). null = sin etiqueta */
  label: string | null;
  visibility?: NavVisibility;
  groups: NavGroup[];
}

function matchesVisibility(
  user: UserWithModules | null | undefined,
  visibility: NavVisibility,
): boolean {
  if (!visibility || visibility === "all") return true;
  if (isAdminRole(user?.role)) return true;
  if (visibility === "admin") return false;
  if (visibility === "leader") {
    return isLeaderOrManagerOrAdminRole(user);
  }
  return true;
}

function filterLeaf(user: UserWithModules | null | undefined, leaf: NavLeaf) {
  if (leaf.module && !hasModuleAccess(user, leaf.module)) return null;
  if (leaf.requiredModules?.some((module) => !hasModuleAccess(user, module)))
    return null;
  if (!matchesVisibility(user, leaf.visibility as NavVisibility)) return null;
  return leaf;
}

export function getVisibleNavSections(
  user: UserWithModules | null | undefined,
): NavSection[] {
  return NAV_SECTIONS.map((section) => {
    if (!matchesVisibility(user, section.visibility as NavVisibility))
      return null;

    const groups = section.groups
      .map((group) => {
        if (group.module && !hasModuleAccess(user, group.module)) return null;
        if (!matchesVisibility(user, group.visibility as NavVisibility))
          return null;

        if (group.items) {
          const items = group.items
            .map((leaf) => filterLeaf(user, leaf))
            .filter((l): l is NavLeaf => l !== null);

          if (items.length === 0) return null;
          return { ...group, items };
        }

        return group;
      })
      .filter((g): g is NavGroup => g !== null);

    if (groups.length === 0) return null;
    return { ...section, groups };
  }).filter((s): s is NavSection => s !== null);
}

/**
 * ESTRUCTURA DE NAVEGACIÓN DEL PORTAL
 *
 * Para agregar un módulo nuevo (ej: Vacaciones), solo agrega el NavLeaf
 * en el grupo correspondiente. No hay qye toocar el componente Sidebar.
 *
 * Los items marcados con "// PROXIMAMENTE" estan comentados: se descomentan
 * a medida que se implementen los modulos correspondientes.
 */

export const NAV_SECTIONS: NavSection[] = [
  {
    label: null,
    groups: [
      { key: "home", label: "Inicio", icon: Home, href: "/dashboard" },
      {
        key: "mi-espacio",
        label: "Mi espacio",
        icon: User,
        items: [
          { href: "/profile", label: "Mi perfil" },
          // PROXIMAMENTE
          // { href: "/my-documents", label: "Mis documentos" },
          // { href: "/my requests", label: "Mis solicitudes" }
          { href: "/certificados", label: "Certificados" },
        ],
      },
      {
        key: "Organización",
        label: "Organización",
        visibility: "all",
        icon: Users,
        items: [
          { href: "/colaboradores", label: "Colaboradores" },
          {
            href: "/loans",
            label: "Solicitudes de equipos",
            // module: "EQUIPMENT_LOANS",
          },
          {
            href: "/equipment-maintenance",
            label: "Mantenimiento de equipos",
            // module: "MAINTENANCE",
          },
          // { href: "/equipment-requests", label: "Solicitud Equipos" },
          // { href: "/books-files", label: "Biblioteca" }

          {
            href: "/birthday",
            label: "Cumpleaños",
            module: "MANAGE-BIRTHDAY",
          },
        ],
      },
      {
        key: "herramientas",
        label: "Herramientas",
        icon: Wrench,
        items: [
          // {
          //   href: process.env.NEXT_PUBLIC_DIRECTORIO_AVIOA ?? "#",
          //   label: "Directorio aVioa",
          //   module: "AVIOA_DIRECTORY",
          //   external: true,
          // },
          // {
          //   href: process.env.NEXT_PUBLIC_AVIOA_GASTOS ?? "#",
          //   label: "aVioa Gastos",
          //   module: "AVIOA_GASTOS",
          //   external: true,
          // },
          {
            href: "/avi-click",
            label: "Avi Click",
          },
          {
            href: "/vuelos",
            label: "Ver vuelos",
          },
          {
            href: "/citas-medellin",
            label: "Citas Medellín",
          },

          {
            href: "/directorio",
            label: "Directorio",
          },

          {
            href: "/comercial/FlightBlocking",
            label: "Bloqueo de vuelos",
          },

          {
            module: "COMMERCIAL-ADMIN",
            href: "/comercial/FlightBlocking/control",
            label: "Bloqueo/Admin",
          },
          {
            href: "/tutorials",
            label: "Tutoriales",
            icon: BookOpen,
          },
          { href: "/portal-offers", label: "Ofertas y Cazador", exact: true },
        ],
      },
      {
        key: "tiempo",
        label: "Tiempo",
        icon: Clock,
        items: [
          {
            href: "/mallas-turnos",
            label: "Mallas de turnos",
            module: "WORK_SCHEDULES",
          },
          {
            href: "/overtime",
            label: "Horas extra",
            // module: "OVERTIME"
          },
          // PROXIMAMENTE
          {
            href: "/leaves",
            label: "Vacaciones y ausencias",
            // module: "LEAVES",
          },
          {
            href: "/leaves/hr-validation",
            label: "Validar compensadas",
            icon: Coins,
            module: "LEAVES_HR_VALIDATION",
          },
        ],
      },
      // {
      //   key: "beneficios",
      //   label: "Beneficios",
      //   icon: Gift,
      //   items: [
      //     { href: "/points", label: "Mis puntos", icon: Coins, exact: true },
      //     { href: "/points/history", label: "Historial", icon: History },
      //     {
      //       href: "/points/my-requests",
      //       label: "Mis solicitudes",
      //       icon: ClipboardList,
      //     },
      //     // PROXIMAMENTE
      //     // { href: "/benefits", label: "Convenios y descuentos", icon: Store },
      //     // { href: "/celebrations", label: "Celebraciones", icon: CalendarDays }
      //   ],
      // },
      {
        key: "forms",
        label: "Formularios",
        icon: FileText,
        href: "/forms",
        // module: "FORMS",
      },
      {
        key: "cotizador",
        label: "Cotizador",
        icon: Calculator,
        href: "/cotizador",
        // module: "COTIZADOR",
      },
      {
        key: "biblioteca",
        label: "Biblioteca",
        icon: Book,
        href: "/knowledge",
        // module: "KNOWLEDGE",
      },
      {
        key: "contabilidad",
        label: "Contabilidad",
        icon: CircleDollarSign,
        items: [
          {
            href: "/nomina",
            label: "Nomina",
            icon: DollarSign,
            module: "NOMINA",
          },
          {
            href: "/nomina/solicitudes",
            label: "Ver solicitudes",
            icon: ClipboardList,
            module: "NOMINA_SOLICITUDES",
          },
        ],
      },
      // PROXIMAMENTE
      //   {
      //     key: "comunicacion",
      //     label: "Comunicación",
      //     icon: Megaphone,
      //     items: [
      //       { href: "/announcements", label: "Comunicados" },
      //       { href: "/directory", label: "Directorio" },
      //       { href: "/org-chart", label: "Organigrama" },
      //     ],
      //   },
      {
        key: "auxiliares",
        label: "Auxiliares",
        icon: UserPen,
        module: "AUXILIARY",
        items: [
          {
            href: "/auxiliares/pasajeros",
            label: "Transcribir pasajeros",
          },
          {
            href: "/auxiliares/hotel",
            label: "Voucher de hotel",
          },
          {
            href: "/auxiliares/traslados",
            label: "Voucher de traslados",
          },
          {
            href: "/auxiliares/traslados/solicitud",
            label: "Solicitud de traslados",
          },
          {
            href: "/auxiliares/vuelos",
            label: "Itinerarios de vuelos",
          },
          {
            href: "/auxiliares/guardados",
            label: "Vouchers guardados",
          },
          {
            href: "/auxiliares/respuestas",
            label: "Respuestas rápidas",
          },
        ],
      },
      {
        key: "producto",
        label: "Producto",
        icon: PackageSearch,
        items: [
          {
            href: "/portal-offers/ofertas",
            label: "Admin de ofertas",
            module: "OFFERS",
            requiredModules: ["OFFERS_INTERNAL"],
            exact: true,
          },
        ],
      },

      {
        key: "comercial",
        label: "Comercial",
        icon: Compass,
        module: "COMMERCIAL",
        items: [
          // { href: "/comercial", label: "Resumen", exact: true },
          // { href: "/comercial/ofertas", label: "Ofertas del día" },
          { href: "/comercial/cotizaciones", label: "Cotizaciones" },
          { href: "/comercial/videos", label: "Videos de hoteles" },
          // { href: "/comercial/niltze", label: "Catálogo Niltze" },
          { href: "/comercial/protocolo", label: "Protocolo de atención" },
          { href: "/comercial/respuestas", label: "Respuestas rápidas" },
          { href: "/comercial/tarifas", label: "Tarifas y planes" },
          { href: "/comercial/operadores", label: "Links de operadores" },
          {
            href: "/comercial/asistente-correos",
            label: "Asistente de correos",
          },
        ],
      },
    ],
  },
  {
    label: "Gestión",
    visibility: "leader",
    groups: [
      // {
      //   key: "aprobaciones",
      //   label: "Aprobaciones",
      //   icon: ClipboardCheck,
      //   // Hoy apunta a solicitudes de puntos; cuando exista la bandeja
      //   // unificada, toca cambiar el href a "/approvals".
      //   href: "/points-request",
      //   visibility: "leader",
      // },
      // {
      //   key: "Public",
      //   label: "Aprobar Publicaciones",
      //   icon: Users,
      //   href: "/approvePost",
      //   visibility: "admin",
      // },
    ],
  },

  {
    label: "Administración",
    groups: [
      {
        key: "admin",
        label: "Administración",
        icon: Shield,
        // visibility: "admin",
        items: [
          {
            href: "/admin/users",
            label: "Usuarios",
            icon: UserPlus,
            module: "USERS_ADMIN",
          },
          {
            href: "/admin/rewards",
            label: "Recompensas",
            icon: Gift,
            module: "USERS_ADMIN_REWARDS",
          },
          {
            href: "/admin/vacations",
            label: "Saldos de Vacaciones",
            icon: CalendarDays,
            module: "USERS_ADMIN_VACATIONS",
          },
          {
            href: "/admin/external-access",
            label: "Agentes Externos",
            icon: KeyRound,
            visibility: "admin",
          },
        ],
      },
    ],
  },
  {
    label: "Contraseñas",
    visibility: "all",
    groups: [
      {
        key: "contraseñas",
        label: "Gestión de Contraseñas",
        icon: Key,
        // visibility: "all",
        // items: [{ href: "/passwords", label: "Contraseñas", icon: Key }],
        href: "/passwords",
        visibility: "all",
      },
    ],
  },
];
