/** Lee en el navegador las propiedades que traen los PDF y los Office. */
export interface MetadatosArchivo {
  titulo?: string;
  autor?: string;
  descripcion?: string;
  palabrasClave?: string[];
  fecha?: string;
}

const MAX_BYTES = 30 * 1024 * 1024;

const ENTIDADES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

function limpiar(texto?: string): string | undefined {
  const plano = texto
    ?.replace(/<[^>]+>/g, " ")
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, hex, n) =>
      String.fromCodePoint(parseInt(n, hex ? 16 : 10)),
    )
    .replace(/&(amp|lt|gt|quot|apos);/g, (_, e) => ENTIDADES[e])
    .replace(/\s+/g, " ")
    .trim();
  return plano || undefined;
}

const etiqueta = (xml: string, nombre: string) =>
  limpiar(
    xml.match(new RegExp(`<${nombre}(?:\\s[^>]*)?>([\\s\\S]*?)</${nombre}>`))?.[1],
  );

const separar = (texto?: string) =>
  texto
    ?.split(/[,;]/)
    .map((p) => p.trim())
    .filter(Boolean);

/** Extrae una entrada de un ZIP (docx, xlsx, pptx) sin dependencias. */
async function leerEntradaZip(buffer: ArrayBuffer, nombre: string) {
  const vista = new DataView(buffer);
  const texto = (inicio: number, largo: number) =>
    new TextDecoder().decode(new Uint8Array(buffer, inicio, largo));

  let fin = buffer.byteLength - 22;
  while (fin >= 0 && vista.getUint32(fin, true) !== 0x06054b50) fin--;
  if (fin < 0) return null;

  let pos = vista.getUint32(fin + 16, true);
  for (let i = vista.getUint16(fin + 10, true); i > 0; i--) {
    const largoNombre = vista.getUint16(pos + 28, true);
    if (texto(pos + 46, largoNombre) === nombre) {
      const local = vista.getUint32(pos + 42, true);
      const inicio =
        local +
        30 +
        vista.getUint16(local + 26, true) +
        vista.getUint16(local + 28, true);
      const datos = new Blob([
        new Uint8Array(buffer, inicio, vista.getUint32(pos + 20, true)),
      ]);
      if (vista.getUint16(pos + 10, true) === 0) return datos.text();
      return new Response(
        datos.stream().pipeThrough(new DecompressionStream("deflate-raw")),
      ).text();
    }
    pos +=
      46 +
      largoNombre +
      vista.getUint16(pos + 30, true) +
      vista.getUint16(pos + 32, true);
  }
  return null;
}

/** Cadena del diccionario Info de un PDF: literal `(...)` o hexadecimal `<...>`. */
function cadenaPdf(crudo: string, clave: string): string | undefined {
  const patron = new RegExp(
    `/${clave}\\s*(?:\\(((?:\\\\[\\s\\S]|[^\\\\)])*)\\)|<([0-9A-Fa-f\\s]+)>)`,
    "g",
  );
  const match = [...crudo.matchAll(patron)].at(-1);
  if (!match) return undefined;

  const binario =
    match[2] !== undefined
      ? (match[2].replace(/\s/g, "").match(/../g) ?? [])
          .map((h) => String.fromCharCode(parseInt(h, 16)))
          .join("")
      : match[1].replace(/\\([0-7]{1,3}|[\s\S])/g, (_, e: string) =>
          /^[0-7]/.test(e)
            ? String.fromCharCode(parseInt(e, 8))
            : ({ n: "\n", r: "\r", t: "\t" }[e] ?? e),
        );

  const bytes = Uint8Array.from(binario, (c) => c.charCodeAt(0));
  const utf16 = bytes[0] === 0xfe && bytes[1] === 0xff;
  return limpiar(
    new TextDecoder(utf16 ? "utf-16be" : "windows-1252").decode(bytes),
  );
}

function leerPdf(buffer: ArrayBuffer): MetadatosArchivo {
  const crudo = new TextDecoder("latin1").decode(buffer);
  const inicio = crudo.lastIndexOf("<x:xmpmeta");
  const fin = crudo.indexOf("</x:xmpmeta>", inicio);
  const xmp =
    inicio >= 0 && fin > inicio
      ? new TextDecoder().decode(buffer.slice(inicio, fin))
      : "";
  const fechaInfo = cadenaPdf(crudo, "CreationDate")?.match(
    /(\d{4})(\d{2})(\d{2})/,
  );

  return {
    titulo: etiqueta(xmp, "dc:title") ?? cadenaPdf(crudo, "Title"),
    autor: etiqueta(xmp, "dc:creator") ?? cadenaPdf(crudo, "Author"),
    descripcion:
      etiqueta(xmp, "dc:description") ?? cadenaPdf(crudo, "Subject"),
    palabrasClave: separar(
      etiqueta(xmp, "pdf:Keywords") ?? cadenaPdf(crudo, "Keywords"),
    ),
    fecha:
      etiqueta(xmp, "xmp:CreateDate")?.slice(0, 10) ??
      (fechaInfo ? fechaInfo.slice(1).join("-") : undefined),
  };
}

export async function leerMetadatosArchivo(
  file: File,
): Promise<MetadatosArchivo> {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (file.size > MAX_BYTES) return {};

  if (extension === "pdf") return leerPdf(await file.arrayBuffer());

  if (["docx", "xlsx", "pptx"].includes(extension)) {
    const xml = await leerEntradaZip(
      await file.arrayBuffer(),
      "docProps/core.xml",
    );
    if (!xml) return {};
    return {
      titulo: etiqueta(xml, "dc:title"),
      autor: etiqueta(xml, "dc:creator"),
      descripcion:
        etiqueta(xml, "dc:description") ?? etiqueta(xml, "dc:subject"),
      palabrasClave: separar(etiqueta(xml, "cp:keywords")),
      fecha: etiqueta(xml, "dcterms:created")?.slice(0, 10),
    };
  }

  return {};
}
