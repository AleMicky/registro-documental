import type { CampoSugerible, OpcionCampo, ValorSugerido } from '../types';

/** Los redacta la IA; los demás textos deben estar en el documento. */
const CLAVES_REDACTADAS = ['titulo'];
const LARGO_MAXIMO: Record<string, number> = {
  titulo: 255,
  elaboro: 200,
  codigoOrigen: 120,
};
const LARGO_POR_DEFECTO = 160;
const LARGO_RESUMEN = 2000;

/** Sin tildes, signos ni mayúsculas: el OCR suele perderlos. */
const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

function aparece(valor: string, documento: string): boolean {
  const buscado = normalizar(valor);
  return !!buscado && ` ${documento} `.includes(` ${buscado} `);
}

function fechaValida(valor: string, documento: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00Z`);
  if (Number.isNaN(fecha.getTime())) return false;
  if (fecha.toISOString().slice(0, 10) !== valor) return false;
  const [anio] = valor.split('-');
  const cortos = documento.match(/\b\d{1,2} \d{1,2} \d{2}\b/g) ?? [];
  return (
    documento.includes(anio) || cortos.some((c) => c.endsWith(anio.slice(2)))
  );
}

function validarTexto(
  campo: CampoSugerible,
  valor: string,
  documento: string,
): string | undefined {
  if (campo.opciones) {
    const opcion = campo.opciones.find((o) => o.codigo === valor);
    // Al poder elegir varias, el modelo rellena con opciones sin relación.
    const exigirMencion = campo.tipoControl === 'SELECCION_MULTIPLE';
    return opcion && (!exigirMencion || aparece(opcion.nombre, documento))
      ? valor
      : undefined;
  }
  if (campo.tipoControl === 'FECHA') {
    return fechaValida(valor, documento) ? valor : undefined;
  }
  if (campo.tipoControl === 'TEXTAREA') return valor.slice(0, LARGO_RESUMEN);
  const redactado = CLAVES_REDACTADAS.includes(campo.clave);
  if (!redactado && !aparece(valor, documento)) return undefined;
  return valor.slice(0, LARGO_MAXIMO[campo.clave] ?? LARGO_POR_DEFECTO);
}

function validarValor(
  campo: CampoSugerible,
  valor: unknown,
  documento: string,
): ValorSugerido | undefined {
  if (campo.tipoControl === 'BOOLEANO') {
    return typeof valor === 'boolean' ? valor : undefined;
  }
  if (campo.tipoControl === 'NUMERO') {
    // "1.250,5" y "1,250.5" quedan como los mismos dígitos.
    const digitos = (texto: string) => texto.replace(/\D/g, '');
    return typeof valor === 'number' &&
      digitos(documento).includes(digitos(String(valor)))
      ? valor
      : undefined;
  }
  if (Array.isArray(valor)) {
    const validos = valor.flatMap((v) =>
      typeof v === 'string' && v.trim()
        ? (validarTexto(campo, v.trim(), documento) ?? [])
        : [],
    );
    return validos.length ? [...new Set(validos)] : undefined;
  }
  return typeof valor === 'string' && valor.trim()
    ? validarTexto(campo, valor.trim(), documento)
    : undefined;
}

/** Misma regla que el formulario web al filtrar opciones dependientes. */
function cumpleCondiciones(
  opcion: OpcionCampo,
  valores: Record<string, ValorSugerido>,
): boolean {
  const claves = new Set(opcion.padres.map((p) => p.campoClave));
  return [...claves].every((clave) => {
    const elegidos = [valores[clave]].flat();
    return opcion.padres.some(
      (p) => p.campoClave === clave && elegidos.includes(p.codigo),
    );
  });
}

function quitarSinCondicion(
  campos: CampoSugerible[],
  valores: Record<string, ValorSugerido>,
): void {
  // Quitar un valor puede dejar sin condición a otro que dependía de él.
  for (let cambio = true; cambio;) {
    cambio = false;
    for (const { clave, opciones } of campos) {
      const valor = valores[clave];
      if (!opciones || valor === undefined) continue;
      const actuales = [valor].flat();
      const quedan = actuales.filter((codigo) =>
        opciones.some(
          (o) => o.codigo === codigo && cumpleCondiciones(o, valores),
        ),
      );
      if (quedan.length === actuales.length) continue;
      cambio = true;
      if (quedan.length) valores[clave] = quedan as string[];
      else delete valores[clave];
    }
  }
}

/** Descarta lo que no existe en el catálogo o no aparece en el documento. */
export function validarSugerencia(
  campos: CampoSugerible[],
  respuesta: Record<string, unknown>,
  texto: string,
): Record<string, ValorSugerido> {
  const documento = normalizar(texto);
  const valores: Record<string, ValorSugerido> = {};
  for (const campo of campos) {
    const valor = validarValor(campo, respuesta[campo.clave], documento);
    if (valor !== undefined) valores[campo.clave] = valor;
  }
  quitarSinCondicion(campos, valores);
  return valores;
}
