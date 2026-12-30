import { BadRequestException } from '@nestjs/common';
import type { SelectQueryBuilder } from 'typeorm';
import type { CatCampoDocumento } from '../../catalogos/entities/cat-campo-documento.entity';
import type { Documento } from '../entities/documento.entity';
import { patronContiene } from './busqueda-texto';

/**
 * Quita los filtros vacíos y normaliza los valores a texto. Una lista de
 * valores da una entrada por cada uno, con la misma clave.
 */
export function limpiarMetadatos(
  metadatos: Record<string, unknown> | undefined,
): [clave: string, valor: string][] {
  return Object.entries(metadatos ?? {})
    .flatMap(([clave, valor]) =>
      (Array.isArray(valor) ? valor : [valor]).map((v: unknown): [string, unknown] => [clave, v]),
    )
    .filter(([, valor]) => ['string', 'number', 'boolean'].includes(typeof valor))
    .map(([clave, valor]): [string, string] => [clave, String(valor).trim()])
    .filter(([, valor]) => valor !== '');
}

/**
 * Filtra por cualquier campo del catálogo de metadatos. Los campos de sistema
 * tienen columna propia; los demás se guardan como texto en `metadatosExtra`.
 * Varios valores de un mismo campo son alternativas.
 */
export function aplicarMetadatos(
  qb: SelectQueryBuilder<Documento>,
  metadatos: [clave: string, valor: string][],
  campos: Pick<CatCampoDocumento, 'clave' | 'tipoControl' | 'esSistema'>[],
  columnas: string[],
): void {
  const porCampo = new Map<string, string[]>();
  const parametros: Record<string, string> = {};
  metadatos.forEach(([clave, valor], i) => {
    const campo = campos.find((c) => c.clave === clave);
    // La clave de sistema acaba en el SQL: solo vale si es una columna real.
    if (!campo || (campo.esSistema && !columnas.includes(clave))) {
      throw new BadRequestException(
        `No se puede filtrar por el metadato "${clave}".`,
      );
    }
    const texto = campo.esSistema
      ? `CAST(documento.${clave} AS text)`
      : `( documento.metadatosExtra ->> :metaClave${i} )`;
    const v = `:metaValor${i}`;
    const { condicion, parametro } = condicionPorTipo(
      campo.tipoControl,
      texto,
      v,
      valor,
    );
    porCampo.set(clave, [...(porCampo.get(clave) ?? []), condicion]);
    if (!campo.esSistema) parametros[`metaClave${i}`] = clave;
    parametros[`metaValor${i}`] = parametro;
  });
  for (const condiciones of porCampo.values()) {
    qb.andWhere(
      condiciones.length > 1 ? `(${condiciones.join(' OR ')})` : condiciones[0],
    );
  }
  qb.setParameters(parametros);
}

function condicionPorTipo(
  tipoControl: string,
  texto: string,
  v: string,
  valor: string,
): { condicion: string; parametro: string } {
  switch (tipoControl) {
    case 'SELECCION':
    case 'SELECT_CATALOGO':
      return { condicion: `UPPER(${texto}) = UPPER(${v})`, parametro: valor };
    case 'SELECCION_MULTIPLE':
    case 'LISTA':
      // Se guarda como "A, B" o ["A", "B"]: se compara la opción completa.
      return {
        condicion: `POSITION(UPPER(${v}) IN UPPER(',' || REGEXP_REPLACE(TRANSLATE(${texto}, '[]"', ''), '\\s*,\\s*', ',', 'g') || ',')) > 0`,
        parametro: `,${valor},`,
      };
    case 'BOOLEANO':
      // Sin valor cuenta como "No", igual que en la ficha.
      return {
        condicion: `COALESCE(LOWER(${texto}), 'false') = ${v}`,
        parametro: valor.toLowerCase(),
      };
    case 'NUMERO':
      return { condicion: `${texto} = ${v}`, parametro: valor };
    case 'FECHA': {
      // "desde..hasta" con extremos opcionales, o una fecha exacta.
      const [desde, hasta = desde] = valor.split('..');
      return {
        condicion: `LEFT(${texto}, 10) BETWEEN SPLIT_PART(${v}, '..', 1) AND SPLIT_PART(${v}, '..', 2)`,
        parametro: `${desde || '0000-01-01'}..${hasta || '9999-12-31'}`,
      };
    }
    default:
      return {
        condicion: `${texto} ILIKE ${v}`,
        parametro: patronContiene(valor),
      };
  }
}
