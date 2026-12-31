import { Injectable } from '@nestjs/common';
import { AlfrescoService } from '../../../integrations/alfresco';
import { TiposDocumentalesService } from '../../catalogos';
import type { CatCampoDocumento } from '../../catalogos/entities/cat-campo-documento.entity';
import { CampoOpcionesService } from '../../catalogos/services/campo-opciones.service';
import { CamposDocumentoService } from '../../catalogos/services/campos-documento.service';
import { NivelesConfidencialidadService } from '../../catalogos/services/niveles-confidencialidad.service';
import { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import { CAMPOS_SIEMPRE_PEDIDOS } from '../../documentos/utils/campos-siempre-pedidos';
import { CarpetaMetadatosService } from '../../repositorio';
import type { CampoSugerible, OpcionCampo } from '../types';

const CON_OPCIONES = ['SELECCION', 'SELECCION_MULTIPLE', 'SELECT_CATALOGO'];

/** Campos que la ficha de una carpeta pide y la IA puede proponer. */
@Injectable()
export class CamposSugeriblesService {
  constructor(
    private readonly alfrescoService: AlfrescoService,
    private readonly carpetaMetadatos: CarpetaMetadatosService,
    private readonly camposService: CamposDocumentoService,
    private readonly opcionesService: CampoOpcionesService,
    private readonly tiposService: TiposDocumentalesService,
    private readonly nivelesService: NivelesConfidencialidadService,
    private readonly parametros: ParametrosRepositorioService,
  ) {}

  async listar(folderId?: string): Promise<CampoSugerible[]> {
    const { siteId, pedidos } = await this.contextoCarpeta(folderId);
    const [campos, excluidos] = await Promise.all([
      this.camposService.list(true, 'DOCUMENTO', siteId),
      this.parametros.getValor('IA_CAMPOS_EXCLUIDOS', ''),
    ]);
    const omitir = new Set(excluidos.split(',').map((c) => c.trim()));
    const elegidos = campos.filter(
      (c) =>
        !omitir.has(c.clave) &&
        // Sin sitio, el catálogo trae también los campos propios de cada uno.
        (siteId || !c.siteId) &&
        (pedidos?.has(c.clave) ?? c.visiblePorDefecto),
    );
    return this.conOpciones(elegidos, siteId);
  }

  private async contextoCarpeta(folderId?: string) {
    if (!folderId) return {};
    const config = await this.carpetaMetadatos.getEffectiveConfig(folderId);
    const ruta =
      config?.alfrescoPath ??
      (await this.alfrescoService.getNode(folderId)).path?.name;
    return {
      siteId: this.alfrescoService.extractSiteIdFromPath(ruta) ?? undefined,
      pedidos:
        config &&
        new Set([
          ...CAMPOS_SIEMPRE_PEDIDOS,
          ...config.camposVisibles,
          ...config.camposObligatorios,
        ]),
    };
  }

  private async conOpciones(
    campos: CatCampoDocumento[],
    siteId?: string,
  ): Promise<CampoSugerible[]> {
    const [propias, catalogos] = await Promise.all([
      this.opcionesService.list(siteId),
      this.catalogos(campos, siteId),
    ]);
    return campos.flatMap((campo) => {
      const { clave, etiqueta, descripcion, tipoControl } = campo;
      const base = { clave, etiqueta, descripcion, tipoControl };
      if (!CON_OPCIONES.includes(tipoControl)) return [base];
      const opciones =
        tipoControl === 'SELECT_CATALOGO'
          ? (catalogos[campo.catalogoFuente ?? ''] ?? [])
          : propias.opciones
              .filter((o) => o.campoId === campo.id)
              .map((o) => ({
                codigo: o.codigo,
                nombre: o.valor,
                padres: o.padres,
              }));
      return opciones.length ? [{ ...base, opciones }] : [];
    });
  }

  /** Catálogos del sistema por `catalogoFuente`, solo los que se usan. */
  private async catalogos(
    campos: CatCampoDocumento[],
    siteId?: string,
  ): Promise<Record<string, OpcionCampo[]>> {
    const usa = (fuente: string) =>
      campos.some((c) => c.catalogoFuente === fuente);
    const aOpcion = (item: { codigo: string; nombre: string }) => ({
      codigo: item.codigo,
      nombre: item.nombre,
      padres: [],
    });
    const [tipos, niveles] = await Promise.all([
      usa('tipos-documentales')
        ? this.tiposService.listTiposDocumentales(true, siteId)
        : [],
      usa('niveles-confidencialidad') ? this.nivelesService.list(true) : [],
    ]);
    return {
      'tipos-documentales': tipos
        .filter((t) => siteId || !t.siteId)
        .map(aOpcion),
      'niveles-confidencialidad': niveles.map(aOpcion),
    };
  }
}
