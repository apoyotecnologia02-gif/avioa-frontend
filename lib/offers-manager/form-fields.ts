// Labels, field keys and options extracted from EXT-00069/00070/00090/00091/00092/00099.
export interface FieldDefinition {key:string;label:string;kind:string;options?:string[][]|null}
export const formFields:Record<string,FieldDefinition[]> = {
  "general": [
    {
      "key": "title",
      "label": "Título interno",
      "kind": "text"
    },
    {
      "key": "commercialTitle",
      "label": "Título comercial",
      "kind": "text"
    },
    {
      "key": "origin",
      "label": "Ciudad de origen",
      "kind": "select",
      "options": [
        [
          "",
          "Por confirmar / varias ciudades"
        ],
        [
          "MDE",
          "Medellín · MDE"
        ],
        [
          "BOG",
          "Bogotá · BOG"
        ],
        [
          "CLO",
          "Cali · CLO"
        ],
        [
          "CTG",
          "Cartagena · CTG"
        ]
      ]
    },
    {
      "key": "dest",
      "label": "Código del destino",
      "kind": "text"
    },
    {
      "key": "destName",
      "label": "Nombre visible del destino",
      "kind": "text"
    },
    {
      "key": "kind",
      "label": "Tipo de producto",
      "kind": "select",
      "options": [
        [
          "VUELO_HOTEL",
          "Vuelo + hotel"
        ],
        [
          "CIRCUITO",
          "Circuito multidestino"
        ],
        [
          "CRUCERO",
          "Crucero"
        ],
        [
          "TERRESTRE",
          "Plan terrestre"
        ],
        [
          "ACTIVIDAD",
          "Actividad / tour"
        ]
      ]
    },
    {
      "key": "sourceFile",
      "label": "Fuente / archivo",
      "kind": "text"
    },
    {
      "key": "description",
      "label": "Descripción para Producto",
      "kind": "textarea"
    },
    {
      "key": "notes",
      "label": "Notas internas",
      "kind": "textarea"
    }
  ],
  "internal": [
    {
      "key": "internalPaymentPlan",
      "label": "Plan separe · abonos y pagos",
      "kind": "textarea"
    },
    {
      "key": "internalAssembly",
      "label": "Cómo se arma el plan",
      "kind": "textarea"
    }
  ],
  "plan": [
    {
      "key": "label",
      "label": "Nombre / descripción",
      "kind": "text"
    },
    {
      "key": "nights",
      "label": "Noches",
      "kind": "number"
    }
  ],
  "variant": [
    {
      "key": "name",
      "label": "Nombre de la opción",
      "kind": "text"
    },
    {
      "key": "hotel",
      "label": "Hotel (si aplica)",
      "kind": "text"
    },
    {
      "key": "kind",
      "label": "Tipo de variante",
      "kind": "select",
      "options": [
        [
          "HOTEL",
          "Hotel"
        ],
        [
          "PAQUETE",
          "Paquete / servicios"
        ],
        [
          "COMBINADO",
          "Combinado"
        ],
        [
          "CIRCUITO",
          "Circuito"
        ]
      ]
    },
    {
      "key": "meal",
      "label": "Régimen / alimentación",
      "kind": "select",
      "options": [
        [
          "POR_CONFIRMAR",
          "Por confirmar"
        ],
        [
          "SEGUN_PLAN",
          "Varía según plan"
        ],
        [
          "ALIMENTACION_COMPLETA",
          "Alimentación completa"
        ],
        [
          "ALIMENTACION_COMPLETA_SNACKS_BAR",
          "Completa + snacks + bar"
        ],
        [
          "TODO_INCLUIDO",
          "Todo incluido"
        ],
        [
          "DESAYUNO",
          "Desayuno"
        ],
        [
          "MEDIA_PENSION",
          "Media pensión"
        ],
        [
          "SOLO_HABITACION",
          "Solo alojamiento"
        ],
        [
          "NO_INDICADO",
          "No indicado"
        ]
      ]
    },
    {
      "key": "price",
      "label": "Precio de referencia",
      "kind": "number"
    },
    {
      "key": "currency",
      "label": "Moneda",
      "kind": "select",
      "options": [
        [
          "COP",
          "COP"
        ],
        [
          "USD",
          "USD"
        ],
        [
          "MXN",
          "MXN"
        ],
        [
          "POR_CONFIRMAR",
          "Por confirmar"
        ]
      ]
    },
    {
      "key": "basis",
      "label": "Unidad de precio",
      "kind": "select",
      "options": [
        [
          "POR_PERSONA",
          "Por persona"
        ],
        [
          "POR_PAREJA",
          "Por pareja"
        ],
        [
          "POR_PAQUETE",
          "Por paquete"
        ]
      ]
    },
    {
      "key": "occupancy",
      "label": "Ocupación de tarifa",
      "kind": "select",
      "options": [
        [
          "DOBLE",
          "Doble"
        ],
        [
          "INDIVIDUAL",
          "Individual"
        ],
        [
          "TRIPLE",
          "Triple"
        ],
        [
          "CUADRUPLE",
          "Cuádruple"
        ],
        [
          "POR_COTIZAR",
          "Por cotizar"
        ]
      ]
    },
    {
      "key": "room",
      "label": "Habitación / cabina",
      "kind": "text"
    },
    {
      "key": "notes",
      "label": "Observaciones de esta opción",
      "kind": "textarea"
    }
  ],
  "charge": [
    {
      "key": "name",
      "label": "Concepto",
      "kind": "text"
    },
    {
      "key": "amount",
      "label": "Importe (vacío si desconocido)",
      "kind": "number"
    },
    {
      "key": "currency",
      "label": "Moneda",
      "kind": "select",
      "options": [
        [
          "COP",
          "COP"
        ],
        [
          "USD",
          "USD"
        ],
        [
          "MXN",
          "MXN"
        ],
        [
          "POR_CONFIRMAR",
          "Por confirmar"
        ]
      ]
    },
    {
      "key": "unit",
      "label": "Periodicidad",
      "kind": "select",
      "options": [
        [
          "POR_PERSONA",
          "Por persona"
        ],
        [
          "PERSONA_NOCHE",
          "Por persona y noche"
        ],
        [
          "POR_NOCHE",
          "Por noche"
        ],
        [
          "POR_ESTANCIA",
          "Por estancia"
        ],
        [
          "NO_ESPECIFICADA",
          "Por confirmar"
        ]
      ]
    },
    {
      "key": "note",
      "label": "Notas / validaciones",
      "kind": "textarea"
    }
  ],
  "promo": [
    {
      "key": "title",
      "label": "Título del beneficio",
      "kind": "text"
    },
    {
      "key": "kind",
      "label": "Tipo",
      "kind": "select",
      "options": [
        [
          "ALOJAMIENTO_GRATIS",
          "Alojamiento gratis"
        ],
        [
          "DESCUENTO",
          "Descuento"
        ],
        [
          "NOCHE_GRATIS",
          "Noche gratis"
        ],
        [
          "OTRO",
          "Otro"
        ]
      ]
    },
    {
      "key": "maxChildren",
      "label": "Número máximo de niños",
      "kind": "number"
    },
    {
      "key": "maxAge",
      "label": "Edad máxima (años)",
      "kind": "number"
    },
    {
      "key": "minAdults",
      "label": "Mínimo de adultos para beneficio (si se conoce)",
      "kind": "number"
    },
    {
      "key": "childFlightFrom",
      "label": "Tiquete infantil desde (si se conoce)",
      "kind": "number"
    },
    {
      "key": "notes",
      "label": "Condiciones comerciales",
      "kind": "textarea"
    }
  ],
  "message": [
    {
      "key": "commercialTitle",
      "label": "Título comercial",
      "kind": "text"
    },
    {
      "key": "description",
      "label": "Descripción comercial",
      "kind": "textarea"
    },
    {
      "key": "messageMode",
      "label": "Formato del mensaje completo",
      "kind": "select",
      "options": [
        [
          "ORIGINAL_EXCEL",
          "Texto comercial del Excel"
        ],
        [
          "ESTRUCTURADO",
          "Construir con planes y tarifas"
        ]
      ]
    },
    {
      "key": "commercialMessage",
      "label": "Mensaje adicional redactado por Producto",
      "kind": "textarea"
    },
    {
      "key": "publicNote",
      "label": "Aviso comercial sobre precios",
      "kind": "textarea"
    }
  ]
};
