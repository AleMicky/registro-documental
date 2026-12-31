import { describe, expect, it } from "bun:test";
import { interpretarBusqueda, type Vocabulario } from "./interpretar-busqueda";

const TIPO = "metadatos.tipoDocumental";
const CONF = "metadatos.confidencialidad";
const FECHA = "metadatos.fechaDocumento";
const ETAPA = "metadatos.etapaCodigo";
const vocabulario: Vocabulario = {
  terminos: [
    { filtro: TIPO, valor: "ACTA", nombres: ["Acta"] },
    { filtro: TIPO, valor: "INFORME", nombres: ["Informe"] },
    { filtro: TIPO, valor: "LAB", nombres: ["Informe de laboratorio"] },
    { filtro: TIPO, valor: "CON", nombres: ["Documento contractual"] },
    { filtro: TIPO, valor: "PLN", nombres: ["Plano"] },
    { filtro: TIPO, valor: "RESOLUCION", nombres: ["Resolución"] },
    { filtro: TIPO, valor: "FIN", nombres: ["Diseño final"] },
    { filtro: ETAPA, valor: "ET04", nombres: ["Diseño final", "ingeniería básica"] },
    { filtro: CONF, valor: "PUBLICO", nombres: ["Público"] },
    { filtro: CONF, valor: "INTERNO", nombres: ["Interno"] },
    { filtro: "extension", valor: "PDF", nombres: ["PDF"] },
    { filtro: "sitio", valor: "obra", nombres: ["Obra Norte"] },
    { filtro: "sitio", valor: "sur", nombres: ["Obra Sur"] },
    { filtro: "extension", valor: "DOCX", nombres: ["DOCX"] },
  ],
  etiquetas: {
    [TIPO]: "Tipo documental",
    [CONF]: "Confidencialidad",
    [ETAPA]: "Etapa del proyecto",
    [FECHA]: "Fecha del documento",
    extension: "Extensión del archivo",
    sitio: "Sitio",
  },
  filtroFecha: FECHA,
  unicos: ["sitio"],
};
const hoy = new Date(2026, 0, 15);
const leer = (texto: string) => {
  const r = interpretarBusqueda(texto, vocabulario, hoy);
  if (!r) return null;
  const filtros = Object.entries(r.filtros).map(([k, v]) => [k, v.join("|")]);
  return { ...Object.fromEntries(filtros), resto: r.resto };
};

describe("interpretarBusqueda", () => {
  it.each([
    [
      "actas públicas pdf 2026",
      { [TIPO]: "ACTA", [CONF]: "PUBLICO", extension: "PDF", [FECHA]: "2026-01-01..2026-12-31", resto: "" },
    ],
    ["RESOLUCIONES de la presa", { [TIPO]: "RESOLUCION", resto: "presa" }],
    ["informes de laboratorio de Corani", { [TIPO]: "LAB", resto: "Corani" }],
    ["todos los documentos internos", { [CONF]: "INTERNO", resto: "" }],
    ["tipo documental: acta golpe de ariete", { [TIPO]: "ACTA", resto: "golpe de ariete" }],
    ["planos .pdf del sitio obra norte", { [TIPO]: "PLN", extension: "PDF", sitio: "obra", resto: "" }],
    ["ingenieria basica", { [ETAPA]: "ET04", resto: "" }],
    ["actas e informes pdf o docx de presa", { [TIPO]: "ACTA|INFORME", extension: "PDF|DOCX", resto: "presa" }],
    ['actas "informe final" presa', { [TIPO]: "ACTA", resto: 'presa "informe final"' }],
    ["et04", { [ETAPA]: "ET04", resto: "" }],
  ])("%s", (texto, esperado) => {
    expect(leer(texto)).toEqual(esperado);
  });

  it.each([
    ["marzo de 2025", "2025-03-01..2025-03-31"],
    ["febrero 2024", "2024-02-01..2024-02-29"],
    ["15/03/2025", "2025-03-15..2025-03-15"],
    ["desde 2024", "2024-01-01.."],
    ["hasta marzo 2025", "..2025-03-31"],
    ["entre 2024 y 2025", "2024-01-01..2025-12-31"],
    ["desde el 01/02/2025 hasta el 10/02/2025", "2025-02-01..2025-02-10"],
    ["2023-2025", "2023-01-01..2025-12-31"],
    ["del mes pasado", "2025-12-01..2025-12-31"],
    ["fecha del documento 2025", "2025-01-01..2025-12-31"],
  ])("fecha: %s", (texto, valor) => {
    expect(leer(texto)).toEqual({ [FECHA]: valor, resto: "" });
  });

  it.each([
    "golpe de ariete",
    '"acta 2025"',
    "EC-INFORME-009-RV00",
    "plan de presa con túnel",
    "marzo",
    "31/02/2025",
    // Dos lecturas posibles, o dos valores donde solo cabe uno.
    "diseño final",
    "obra norte y obra sur",
  ])("deja como texto: %s", (texto) => {
    expect(leer(texto)).toBeNull();
  });

  it("el nombre del filtro resuelve la duda", () => {
    expect(leer("etapa diseño final")).toEqual({ [ETAPA]: "ET04", resto: "" });
  });
});
