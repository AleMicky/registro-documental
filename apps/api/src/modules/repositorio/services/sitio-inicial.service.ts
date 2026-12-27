import { Injectable, Logger, Optional } from '@nestjs/common';
import type { AuditActor } from '../../../common';
import { AuditoriaService } from '../../auditoria';
import type { AlfrescoSite } from '../../../integrations/alfresco';
import { EsquemaCodificacionService } from '../../catalogos/services/esquema-codificacion.service';
import { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import { CarpetaMetadatosService } from './carpeta-metadatos.service';
import { SitioFormatoCodigoService } from './sitio-formato-codigo.service';

/** Deja un sitio recién creado listo para parametrizarlo desde cero. */
@Injectable()
export class SitioInicialService {
  private readonly logger = new Logger(SitioInicialService.name);

  constructor(
    private readonly parametrosService: ParametrosRepositorioService,
    private readonly esquemaService: EsquemaCodificacionService,
    private readonly carpetaService: CarpetaMetadatosService,
    private readonly formatoCodigoService: SitioFormatoCodigoService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  async inicializar(site: AlfrescoSite, actor: string): Promise<void> {
    // El sitio ya existe en Alfresco: un fallo aquí no debe anular su creación.
    try {
      const user = { sub: actor, username: actor };
      await this.asignarCampos(site, user);
      await this.asignarEsquema(site, user);
    } catch (error) {
      this.logger.warn(
        `No se pudo inicializar el sitio "${site.id}": ${(error as Error).message}`,
      );
    }
  }

  private async asignarCampos(site: AlfrescoSite, user: AuditActor) {
    const valor = await this.parametrosService.getValor(
      'SITIO_CAMPOS_INICIALES',
      '',
    );
    const campos = valor
      .split(',')
      .map((clave) => clave.trim())
      .filter(Boolean);
    if (!campos.length || !site.documentLibraryId) return;

    const guardada = await this.carpetaService.upsertConfig(
      site.documentLibraryId,
      {
        heredarASubcarpetas: true,
        camposVisibles: campos,
        camposObligatorios: [],
      },
      user,
    );
    await this.avisarDescartados(site, user, campos, guardada?.camposVisibles);
  }

  /** Un campo del parámetro que no está en el catálogo se pierde: se avisa. */
  private async avisarDescartados(
    site: AlfrescoSite,
    user: AuditActor,
    pedidos: string[],
    aceptados?: string[],
  ) {
    if (!aceptados) return;
    const descartados = pedidos.filter((c) => !aceptados.includes(c));
    if (!descartados.length) return;

    this.logger.warn(
      `Sitio "${site.id}": SITIO_CAMPOS_INICIALES pide campos que no existen o están inactivos: ${descartados.join(', ')}.`,
    );
    await this.auditoriaService?.registrar({
      usuario: user.username ?? user.sub,
      accion: 'SITIO_CAMPOS_DESCARTADOS',
      recursoTipo: 'SITIO',
      recursoId: site.id,
      recursoNombre: site.title,
      detalle: { descartados },
    });
  }

  private async asignarEsquema(site: AlfrescoSite, user: AuditActor) {
    const codigo = await this.parametrosService.getValor(
      'SITIO_ESQUEMA_INICIAL',
      '',
    );
    if (!codigo) return;
    const esquemas = await this.esquemaService.list();
    const esquema = esquemas.find((e) => e.codigo === codigo && e.activo);
    if (!esquema) return;

    await this.formatoCodigoService.crearPropio(site.id, user, esquema.id);
  }
}
