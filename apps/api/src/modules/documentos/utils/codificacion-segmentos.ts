import type {
  CatEsquemaCodificacion,
  FormatoFecha,
} from '../../catalogos/entities/cat-esquema-codificacion.entity';
import type {
  PreviewCodigoDinamicoResponse,
  SegmentoResueltoItem,
} from '../dto/codificacion.dto';

export function normalizeCodeToken(raw: unknown): string {
  if (raw === undefined || raw === null) return '';
  return String(raw)
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9-]/g, '');
}

/**
 * Fecha del código: la del documento (hoy si no tiene). El metadato "gestion",
 * si se llenó, reemplaza al año.
 */
function resolverFecha(
  valores: Record<string, unknown>,
  formato: FormatoFecha = 'AAAA',
): string {
  const texto =
    typeof valores.fechaDocumento === 'string' ? valores.fechaDocumento : '';
  const hoy = new Date();
  const [, anio, mes, dia] = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto) ?? [
    '',
    String(hoy.getFullYear()),
    String(hoy.getMonth() + 1).padStart(2, '0'),
    String(hoy.getDate()).padStart(2, '0'),
  ];
  const gestion = normalizeCodeToken(valores.gestion) || anio;
  if (formato === 'AA') return gestion.slice(-2);
  if (formato === 'AAMM') return `${gestion.slice(-2)}${mes}`;
  if (formato === 'AAAAMMDD') return `${gestion}${mes}${dia}`;
  return gestion;
}

/**
 * El código no exige datos que la carpeta no pide: un segmento de un campo
 * ausente de sus metadatos deja de ser obligatorio (si llega con valor, se usa).
 */
export function ajustarACamposDeCarpeta(
  esquema: CatEsquemaCodificacion,
  camposVisibles?: string[],
): CatEsquemaCodificacion {
  if (!camposVisibles?.length) return esquema;
  const visibles = new Set(camposVisibles);
  return {
    ...esquema,
    segmentos: esquema.segmentos.map((seg) =>
      seg.tipo === 'METADATO' && !visibles.has(seg.campoClave ?? '')
        ? { ...seg, obligatorio: false }
        : seg,
    ),
  };
}

export function evaluateInputs(
  esquema: CatEsquemaCodificacion,
  valores: Record<string, unknown>,
  folderId?: string,
  claveSitio?: string,
): { claveCorrelativo: string; faltantes: string[] } {
  const sorted = [...esquema.segmentos].sort((a, b) => a.orden - b.orden);
  const keyParts: string[] = [];
  const faltantes: string[] = [];

  if (claveSitio) keyParts.push(claveSitio);

  if (esquema.correlativoPorCarpeta && folderId) {
    keyParts.push(`FOLDER:${folderId.trim()}`);
  }

  for (const seg of sorted) {
    if (seg.tipo === 'GESTION') {
      if (seg.usaEnCorrelativo)
        keyParts.push(resolverFecha(valores, seg.formatoFecha ?? undefined));
    } else if (seg.tipo === 'METADATO') {
      const token = seg.campoClave
        ? normalizeCodeToken(valores[seg.campoClave])
        : '';
      if (!token && seg.obligatorio) {
        faltantes.push(seg.etiqueta);
      }
      if (seg.usaEnCorrelativo) {
        keyParts.push(token || '_');
      }
    }
  }

  return {
    claveCorrelativo: keyParts.length > 0 ? keyParts.join('|') : 'GLOBAL',
    faltantes,
  };
}

export function buildResponse(
  esquema: CatEsquemaCodificacion,
  valores: Record<string, unknown>,
  correlativo: string,
  claveCorrelativo: string,
  faltantes: string[],
): PreviewCodigoDinamicoResponse {
  const sorted = [...esquema.segmentos].sort((a, b) => a.orden - b.orden);
  const revision = `${esquema.prefijoRevision}${'0'.repeat(esquema.digitosRevision)}`;
  const segmentosResueltos: SegmentoResueltoItem[] = [];
  const baseParts: string[] = [];
  const fullParts: string[] = [];

  for (const seg of sorted) {
    if (seg.tipo === 'PREFIJO_FIJO') {
      const val = normalizeCodeToken(seg.valorFijo) || 'PRE';
      segmentosResueltos.push({
        orden: seg.orden,
        tipo: seg.tipo,
        etiqueta: seg.etiqueta,
        campoClave: null,
        valor: val,
        completo: true,
        obligatorio: true,
        usaEnCorrelativo: false,
      });
      baseParts.push(val);
      fullParts.push(val);
    } else if (seg.tipo === 'METADATO') {
      const token = seg.campoClave
        ? normalizeCodeToken(valores[seg.campoClave])
        : '';
      const placeholder = seg.campoClave?.toUpperCase().slice(0, 6) || 'CAMPO';
      segmentosResueltos.push({
        orden: seg.orden,
        tipo: seg.tipo,
        etiqueta: seg.etiqueta,
        campoClave: seg.campoClave ?? null,
        valor: token || placeholder,
        completo: Boolean(token),
        obligatorio: seg.obligatorio,
        usaEnCorrelativo: seg.usaEnCorrelativo,
      });
      if (token || seg.obligatorio) {
        baseParts.push(token || placeholder);
        fullParts.push(token || placeholder);
      }
    } else if (seg.tipo === 'GESTION') {
      const gestion = resolverFecha(valores, seg.formatoFecha ?? undefined);
      segmentosResueltos.push({
        orden: seg.orden,
        tipo: seg.tipo,
        etiqueta: seg.etiqueta,
        campoClave: null,
        valor: gestion,
        completo: true,
        obligatorio: true,
        usaEnCorrelativo: seg.usaEnCorrelativo,
      });
      baseParts.push(gestion);
      fullParts.push(gestion);
    } else if (seg.tipo === 'CORRELATIVO') {
      segmentosResueltos.push({
        orden: seg.orden,
        tipo: seg.tipo,
        etiqueta: seg.etiqueta,
        campoClave: null,
        valor: correlativo,
        completo: faltantes.length === 0,
        obligatorio: true,
        usaEnCorrelativo: false,
      });
      baseParts.push(correlativo);
      fullParts.push(correlativo);
    } else if (seg.tipo === 'REVISION') {
      segmentosResueltos.push({
        orden: seg.orden,
        tipo: seg.tipo,
        etiqueta: seg.etiqueta,
        campoClave: null,
        valor: revision,
        completo: true,
        obligatorio: true,
        usaEnCorrelativo: false,
      });
      fullParts.push(revision);
    }
  }

  return {
    esquemaId: esquema.id,
    esquemaNombre: esquema.nombre,
    correlativoPorCarpeta: Boolean(esquema.correlativoPorCarpeta),
    separador: esquema.separador,
    codigoBase: baseParts.join(esquema.separador),
    revision,
    codigoCompleto: fullParts.join(esquema.separador),
    correlativo,
    claveCorrelativo,
    segmentosResueltos,
    faltantes,
    listoParaGenerar: faltantes.length === 0,
  };
}
