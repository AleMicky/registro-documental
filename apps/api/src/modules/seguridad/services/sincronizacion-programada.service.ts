import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { buildSincronizacionConfig } from '../../../config/sincronizacion.config';
import { KeycloakAdminService } from '../../../integrations/keycloak';
import { AuditoriaService } from '../../auditoria';
import { SeguridadService } from '../seguridad.service';

/** Reintenta lo que falló y recoge los cambios hechos fuera de la aplicación. */
@Injectable()
export class SincronizacionProgramadaService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(SincronizacionProgramadaService.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly config: ConfigService,
    private readonly keycloakAdmin: KeycloakAdminService,
    private readonly seguridadService: SeguridadService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
  ) {}

  onApplicationBootstrap(): void {
    const { intervaloMinutos } = buildSincronizacionConfig(this.config);
    if (!intervaloMinutos || !this.keycloakAdmin.isAdminConfigured()) return;

    this.timer = setInterval(
      () => void this.sincronizar(),
      intervaloMinutos * 60_000,
    );
    this.timer.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
  }

  async sincronizar(): Promise<void> {
    if (this.running) return;
    this.running = true;

    try {
      const { quitarSobrantes, importarDesdeAlfresco } =
        buildSincronizacionConfig(this.config);

      // Con AD las cuentas nacen allí: nunca se crean desde Alfresco.
      if (
        importarDesdeAlfresco &&
        !this.keycloakAdmin.getConfig().usuariosGestionadosEnAd
      ) {
        // Sin contraseña: un administrador debe asignarla para que ingresen.
        const imported = await this.seguridadService.importarUsuariosAlfresco(
          {},
        );
        if (imported.importedCount || imported.failedCount) {
          await this.registrar('USUARIOS_IMPORTADOS_ALFRESCO', {
            importedCount: imported.importedCount,
            failedCount: imported.failedCount,
          });
        }
      }

      const result = await this.seguridadService.ejecutarReconciliacion({
        quitarSobrantes,
      });
      if (result.items.length) {
        await this.registrar('RECONCILIACION_EJECUTADA', {
          repairedUsers: result.repairedUsers,
          repairedGroups: result.repairedGroups,
          failedCount: result.failedCount,
          items: result.items,
        });
      }
    } catch (error) {
      this.logger.warn(
        `Falló la sincronización programada: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    } finally {
      this.running = false;
    }
  }

  private async registrar(
    accion: string,
    detalle: Record<string, unknown>,
  ): Promise<void> {
    await this.auditoriaService?.registrar({
      usuario: 'sistema',
      accion,
      recursoTipo: 'RECONCILIACION',
      detalle,
    });
  }
}
