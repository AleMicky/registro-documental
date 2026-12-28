import { BadRequestException } from '@nestjs/common';
import type { CodificacionDinamicaService } from './codificacion-dinamica.service';
import type { CodificacionService } from './codificacion.service';

export interface ServiciosCodigo {
  codificacionService?: CodificacionService;
  codificacionDinamicaService?: CodificacionDinamicaService;
}

interface SolicitudCodigo {
  /** Código escrito a mano, si lo hay. */
  codigo: string | null;
  revision?: string;
  folderId?: string;
  valores: Record<string, unknown>;
}

export interface CodigoAsignado {
  codigo: string;
  codigoBase: string | null;
  revision?: string;
}

/** Todo documento se registra con código: si no se puede generar, se rechaza. */
export async function asignarCodigo(
  { codificacionService, codificacionDinamicaService }: ServiciosCodigo,
  { codigo, revision, folderId, valores }: SolicitudCodigo,
): Promise<CodigoAsignado> {
  const options = { folderId };
  const esquema =
    await codificacionDinamicaService?.getEsquemaActivo(options);
  let faltantes: string[] = [];

  if (codificacionDinamicaService && esquema) {
    const previo = await codificacionDinamicaService.previewDinamico(
      valores,
      options,
    );
    if (previo.listoParaGenerar) {
      const generado = await codificacionDinamicaService.reservarDinamico(
        valores,
        options,
      );
      return {
        codigo: generado.codigoCompleto,
        codigoBase: generado.codigoBase,
        revision: generado.revision,
      };
    }
    faltantes = previo.faltantes;
  } else {
    const {
      proyectoCodigo,
      etapaCodigo,
      especialidadCodigo,
      tipoDocumental,
    } = valores as Record<string, string | null | undefined>;
    if (
      !codigo &&
      codificacionService &&
      proyectoCodigo &&
      etapaCodigo &&
      especialidadCodigo &&
      tipoDocumental
    ) {
      const generado = await codificacionService.reservarCodigo({
        proyectoCodigo,
        etapaCodigo,
        especialidadCodigo,
        tipoDocumentalCodigo: tipoDocumental,
      });
      return {
        codigo: generado.codigoCompleto,
        codigoBase: generado.codigoBase,
        revision: generado.revision,
      };
    }
    faltantes = ['proyecto', 'etapa', 'especialidad', 'tipo documental'];
  }

  if (codigo) return { codigo, codigoBase: null, revision };

  throw new BadRequestException(
    `El código es obligatorio. Faltan datos para generarlo: ${faltantes.join(', ')}.`,
  );
}
