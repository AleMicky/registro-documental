import type { ConfigService } from '@nestjs/config';

export interface SincronizacionConfig {
  /** Cada cuántos minutos se reconcilia; 0 la desactiva. */
  intervaloMinutos: number;
  quitarSobrantes: boolean;
  importarDesdeAlfresco: boolean;
}

export function buildSincronizacionConfig(
  config: ConfigService,
): SincronizacionConfig {
  const minutes = Number(config.get<string>('SYNC_INTERVALO_MINUTOS', '15'));
  const flag = (key: string) => config.get<string>(key) === 'true';

  return {
    intervaloMinutos:
      Number.isFinite(minutes) && minutes > 0 ? Math.min(minutes, 1440) : 0,
    quitarSobrantes: flag('SYNC_QUITAR_MIEMBROS'),
    importarDesdeAlfresco: flag('SYNC_IMPORTAR_ALFRESCO'),
  };
}
