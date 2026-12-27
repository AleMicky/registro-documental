import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, In, Like, type ObjectLiteral, type Repository } from 'typeorm';
import { AlfrescoService } from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import { CatCampoDocumento } from '../../catalogos/entities/cat-campo-documento.entity';
import { CatCampoOpcion } from '../../catalogos/entities/cat-campo-opcion.entity';
import { CatEsquemaCodificacion } from '../../catalogos/entities/cat-esquema-codificacion.entity';
import { CatTipoDocumental } from '../../catalogos/entities/cat-tipo-documental.entity';
import { Documento } from '../../documentos/entities/documento.entity';
import { Expediente } from '../../expedientes/entities/expediente.entity';
import { CarpetaMetadatosConfig, SitioConfig } from '../entities';

const LOTE = 10;

/**
 * Borra de PostgreSQL todo lo que pertenece a un sitio. Solo debe llamarse
 * cuando el sitio ya no existe en Alfresco ni en su papelera: no se puede
 * deshacer. La auditoría se conserva.
 */
@Injectable()
export class SitioLimpiezaService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly alfrescoService: AlfrescoService,
    private readonly auditoriaService: AuditoriaService,
  ) {}

  async limpiar(siteId: string, actor: string): Promise<void> {
    const id = siteId.trim();
    if (!id) return;
    const enSitio = Like(`%/Sites/${id.replace(/[\\%_]/g, '\\$&')}/%`);

    const documentos = await this.idsDesaparecidos(
      this.dataSource.getRepository(Documento),
      { alfrescoPath: enSitio },
      (doc) => doc.alfrescoNodeId,
    );
    const expedientes = await this.idsDesaparecidos(
      this.dataSource.getRepository(Expediente),
      { alfrescoPath: enSitio },
      (expediente) => expediente.alfrescoFolderId,
    );
    const carpetas = await this.idsDesaparecidos(
      this.dataSource.getRepository(CarpetaMetadatosConfig),
      { alfrescoPath: enSitio },
      (carpeta) => carpeta.alfrescoNodeId,
    );

    await this.dataSource.transaction(async (manager) => {
      if (documentos.length) {
        await manager.delete(Documento, { id: In(documentos) });
      }
      if (expedientes.length) {
        await manager.delete(Expediente, { id: In(expedientes) });
      }
      if (carpetas.length) {
        await manager.delete(CarpetaMetadatosConfig, { id: In(carpetas) });
      }

      const config = await manager.findOne(SitioConfig, {
        where: { siteId: id },
      });
      if (config?.documentLibraryNodeId) {
        await manager.delete(CarpetaMetadatosConfig, {
          alfrescoNodeId: config.documentLibraryNodeId,
        });
      }

      for (const entidad of [
        SitioConfig,
        CatCampoOpcion,
        CatCampoDocumento,
        CatTipoDocumental,
        CatEsquemaCodificacion,
      ]) {
        await manager.delete(entidad, { siteId: id });
      }
      // Catálogos sin entidad TypeORM.
      for (const tabla of [
        'cat_especialidades',
        'cat_etapas',
        'cat_palabras_clave',
        'cat_secciones_campo',
      ]) {
        await manager.query(`DELETE FROM ${tabla} WHERE site_id = $1`, [id]);
      }
      const clave = `SITE:${id.toUpperCase()}`;
      await manager.query(
        `DELETE FROM correlativos_dinamicos
         WHERE clave_compuesta = $1 OR starts_with(clave_compuesta, $2)`,
        [clave, `${clave}|`],
      );
    });

    await this.auditoriaService.registrar({
      usuario: actor,
      accion: 'SITIO_DATOS_ELIMINADOS',
      recursoTipo: 'SITIO',
      recursoId: id,
      recursoNombre: id,
      detalle: {
        documentos: documentos.length,
        expedientes: expedientes.length,
        carpetas: carpetas.length,
      },
    });
  }

  /**
   * La ruta guardada puede estar desactualizada (carpeta movida a otro sitio):
   * solo se borra el registro cuyo nodo ya no existe en Alfresco.
   */
  private async idsDesaparecidos<T extends ObjectLiteral & { id: string }>(
    repo: Repository<T>,
    where: object,
    nodeId: (row: T) => string | null,
  ): Promise<string[]> {
    const filas = await repo.find({ where });
    const ids: string[] = [];
    for (let i = 0; i < filas.length; i += LOTE) {
      await Promise.all(
        filas.slice(i, i + LOTE).map(async (fila) => {
          const node = nodeId(fila);
          if (!node || !(await this.existeNodo(node))) ids.push(fila.id);
        }),
      );
    }
    return ids;
  }

  private async existeNodo(nodeId: string): Promise<boolean> {
    try {
      await this.alfrescoService.getNode(nodeId);
      return true;
    } catch (error) {
      if (error instanceof NotFoundException) return false;
      throw error;
    }
  }
}
