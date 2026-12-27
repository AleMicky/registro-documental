export interface ComandoGuia {
  comando: string;
  explicacion: string;
  ejemplo: string;
}

export const GUIA_BUSQUEDA_AFTS: Array<{
  seccion: string;
  comandos: ComandoGuia[];
}> = [
  {
    seccion: "Buscar por nombre o título",
    comandos: [
      {
        comando: "cm:name:*palabra*",
        explicacion: "La palabra está en el nombre del archivo o carpeta.",
        ejemplo: "cm:name:*contrato*",
      },
      {
        comando: "cm:name:palabra*",
        explicacion: "El nombre empieza con esa palabra.",
        ejemplo: "cm:name:informe*",
      },
      {
        comando: "cm:name:*.extensión",
        explicacion: "Todos los archivos de un tipo: pdf, docx, xlsx.",
        ejemplo: "cm:name:*.pdf",
      },
      {
        comando: "cm:title:*palabra*",
        explicacion: "La palabra está en el título del documento.",
        ejemplo: "cm:title:*mantenimiento*",
      },
    ],
  },
  {
    seccion: "Buscar dentro del documento",
    comandos: [
      {
        comando: "TEXT:palabra",
        explicacion: "La palabra aparece en el contenido.",
        ejemplo: "TEXT:transformador",
      },
      {
        comando: 'TEXT:"varias palabras"',
        explicacion: "La frase aparece exactamente así, entre comillas.",
        ejemplo: 'TEXT:"orden de compra"',
      },
    ],
  },
  {
    seccion: "Buscar por fecha o persona",
    comandos: [
      {
        comando: "cm:created:['fecha' TO NOW]",
        explicacion: "Creado desde esa fecha (año-mes-día) hasta hoy.",
        ejemplo: "cm:created:['2026-01-01' TO NOW]",
      },
      {
        comando: "cm:modified:['desde' TO 'hasta']",
        explicacion: "Modificado entre dos fechas.",
        ejemplo: "cm:modified:['2026-01-01' TO '2026-03-31']",
      },
      {
        comando: "cm:creator:usuario",
        explicacion: "Lo creó ese usuario.",
        ejemplo: "cm:creator:admin",
      },
    ],
  },
  {
    seccion: "Combinar condiciones",
    comandos: [
      {
        comando: "A AND B",
        explicacion: "Debe cumplir las dos.",
        ejemplo: "cm:name:*informe* AND TEXT:transformador",
      },
      {
        comando: "A OR B",
        explicacion: "Basta con que cumpla una.",
        ejemplo: "cm:name:*contrato* OR cm:name:*convenio*",
      },
      {
        comando: "A AND NOT B",
        explicacion: "Cumple la primera, pero no la segunda.",
        ejemplo: "cm:name:*informe* AND NOT cm:name:*.docx",
      },
    ],
  },
];
