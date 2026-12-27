import { Injectable, Logger } from '@nestjs/common';
import type { AuditActor } from '../../../common';
import type { AlfrescoSite } from '../../../integrations/alfresco';
import { EsquemaCodificacionService } from '../../catalogos/services/esquema-codificacion.service';
import { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import { CarpetaMetadatosService } from './carpeta-metadatos.service';
import { SitioConfigService } from './sitio-config.service';

/** Deja un sitio recién creado listo para parametrizarlo desde cero. */
@Injectable()
export class SitioInicialService {
  private readonly logger = new Logger(SitioInicialService.name);

  constructor(
    private readonly parametrosService: ParametrosRepositorioService,
    private readonly esquemaService: EsquemaCodificacionService,
    private readonly carpetaService: CarpetaMetadatosService,
    private readonly sitioConfigService: SitioConfigService,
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

    await this.carpetaService.upsertConfig(
      site.documentLibraryId,
      {
        heredarASubcarpetas: true,
        camposVisibles: campos,
        camposObligatorios: [],
      },
      user,
    );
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

    await this.sitioConfigService.upsertConfig(
      site.id,
      { esquemaCodificacionId: esquema.id },
      user,
    );
  }
}
