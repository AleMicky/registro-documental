import { BadRequestException } from '@nestjs/common';
import { ExpedientesBase } from './expedientes.base';

export class ExpedientesCodigos extends ExpedientesBase {
  async getPrefijoProyecto(): Promise<string> {
    if (!this.parametrosService) {
      throw new BadRequestException(
        'No hay acceso a los parámetros del repositorio.',
      );
    }
    return this.parametrosService.getRequerido('PROYECTO_PREFIJO');
  }

  async previewNextCodigo(): Promise<{ codigoSugerido: string }> {
    const prefijo = await this.getPrefijoProyecto();
    const digitos =
      (await this.parametrosService
        ?.getNumero('PROYECTO_CORRELATIVO_DIGITOS', 3)
        .catch(() => 3)) ?? 3;

    if (!this.dataSource) {
      return { codigoSugerido: `${prefijo}-${'1'.padStart(digitos, '0')}` };
    }
    const rows = await this.dataSource.query<Array<{ ultimo_numero: number }>>(
      `SELECT ultimo_numero FROM correlativos_proyectos WHERE prefijo = $1`,
      [prefijo],
    );
    const next = (rows[0]?.ultimo_numero ?? 0) + 1;
    return {
      codigoSugerido: `${prefijo}-${String(next).padStart(digitos, '0')}`,
    };
  }

  async reserveNextProyectoCodigo(): Promise<string> {
    const prefijo = await this.getPrefijoProyecto();
    const digitos =
      (await this.parametrosService
        ?.getNumero('PROYECTO_CORRELATIVO_DIGITOS', 3)
        .catch(() => 3)) ?? 3;

    if (!this.dataSource) {
      throw new BadRequestException(
        'El código del proyecto es obligatorio cuando no hay generador de correlativos disponible.',
      );
    }
    return this.dataSource.transaction(async (manager) => {
      await manager.query(
        `INSERT INTO correlativos_proyectos (prefijo, ultimo_numero)
         VALUES ($1, 0)
         ON CONFLICT (prefijo) DO NOTHING`,
        [prefijo],
      );
      // En UPDATE, TypeORM devuelve [filas, cantidadAfectada].
      const [rows] = await manager.query<
        [Array<{ ultimo_numero: number }>, number]
      >(
        `UPDATE correlativos_proyectos
         SET ultimo_numero = ultimo_numero + 1, updated_at = NOW()
         WHERE prefijo = $1
         RETURNING ultimo_numero`,
        [prefijo],
      );
      const num = rows[0]?.ultimo_numero ?? 1;
      return `${prefijo}-${String(num).padStart(digitos, '0')}`;
    });
  }
}
