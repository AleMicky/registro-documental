import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { AuditActor } from '../../../common';
import type { CatEsquemaCodificacion } from '../../catalogos/entities/cat-esquema-codificacion.entity';
import { EsquemaCodificacionService } from '../../catalogos/services/esquema-codificacion.service';
import { SitioConfigService } from './sitio-config.service';

/** Cada sitio edita su propio formato de código, nunca el compartido. */
@Injectable()
export class SitioFormatoCodigoService {
  constructor(
    private readonly esquemaService: EsquemaCodificacionService,
    private readonly sitioConfigService: SitioConfigService,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Asigna al sitio un formato propio. Si aún no tiene, copia `origenId`
   * (o el que usa hoy) junto con su numeración para no repetir códigos.
   */
  async crearPropio(
    siteId: string,
    user: AuditActor,
    origenId?: string,
  ): Promise<CatEsquemaCodificacion> {
    const id = siteId.trim();
    const sourceId =
      origenId ??
      (await this.sitioConfigService.getConfig(id)).esquemaEfectivoId;
    const origen = sourceId
      ? await this.esquemaService.findById(sourceId)
      : null;
    if (!origen) {
      throw new BadRequestException(
        'No hay un formato de código activo desde el cual crear el del sitio.',
      );
    }

    const esquemas = await this.esquemaService.list();
    const propio =
      esquemas.find((e) => e.siteId === id && e.activo) ??
      (await this.copiar(origen, id, esquemas, user));

    if (propio.id !== origen.id) await this.copiarNumeracion(origen.id, propio.id, id);
    await this.sitioConfigService.upsertConfig(
      id,
      { esquemaCodificacionId: propio.id },
      user,
    );
    return propio;
  }

  private copiar(
    origen: CatEsquemaCodificacion,
    siteId: string,
    existentes: CatEsquemaCodificacion[],
    user: AuditActor,
  ): Promise<CatEsquemaCodificacion> {
    const base = siteId.toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 50);
    const usados = new Set(existentes.map((e) => e.codigo));
    let codigo = `${base}_STD`;
    for (let i = 2; usados.has(codigo); i++) codigo = `${base}_STD_${i}`;

    return this.esquemaService.create(
      {
        codigo,
        nombre: `Formato ${siteId}`.slice(0, 120),
        descripcion: origen.descripcion,
        separador: origen.separador,
        digitosCorrelativo: origen.digitosCorrelativo,
        prefijoRevision: origen.prefijoRevision,
        digitosRevision: origen.digitosRevision,
        correlativoPorCarpeta: origen.correlativoPorCarpeta,
        siteId,
        segmentos: origen.segmentos,
      },
      user,
      { copia: true },
    );
  }

  /** Contadores compartidos y los de este sitio; no los de otros sitios. */
  private async copiarNumeracion(
    origenId: string,
    destinoId: string,
    siteId: string,
  ): Promise<void> {
    const clave = `SITE:${siteId.toUpperCase()}`;
    await this.dataSource.query(
      `INSERT INTO correlativos_dinamicos (esquema_id, clave_compuesta, ultimo_numero)
       SELECT $2, clave_compuesta, ultimo_numero
       FROM correlativos_dinamicos
       WHERE esquema_id = $1
         AND (NOT starts_with(clave_compuesta, 'SITE:')
           OR clave_compuesta = $3 OR starts_with(clave_compuesta, $3 || '|'))
       ON CONFLICT (esquema_id, clave_compuesta) DO NOTHING`,
      [origenId, destinoId, clave],
    );
  }
}
