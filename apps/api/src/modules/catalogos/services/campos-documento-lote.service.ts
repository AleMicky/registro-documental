import { HttpException, Injectable, Logger } from '@nestjs/common';
import type { AuditActor } from '../../../common';
import type {
  CreateCampoLoteDto,
  OpcionLoteDto,
} from '../dto/campos-documento-lote.dto';
import type { CamposLoteResult } from '../types/campos-documento-lote.types';
import { CampoOpcionesService } from './campo-opciones.service';
import { CamposDocumentoService } from './campos-documento.service';

@Injectable()
export class CamposDocumentoLoteService {
  private readonly logger = new Logger(CamposDocumentoLoteService.name);

  constructor(
    private readonly campos: CamposDocumentoService,
    private readonly opciones: CampoOpcionesService,
  ) {}

  /**
   * Crea los campos uno tras otro: todos escriben en el mismo modelo de
   * Alfresco. El fallo de uno no detiene a los demás.
   */
  async createMany(
    dtos: CreateCampoLoteDto[],
    user: AuditActor,
  ): Promise<CamposLoteResult> {
    const result: CamposLoteResult = { creados: [], errores: [] };

    for (const [indice, dto] of dtos.entries()) {
      try {
        const creado = await this.campos.create(dto, user);
        const opcionesConError = await this.crearOpciones(
          creado.id,
          dto.siteId,
          dto.opciones ?? [],
          user,
        );
        result.creados.push({ ...creado, indice, opcionesConError });
      } catch (error) {
        const esHttp = error instanceof HttpException;
        if (!esHttp) {
          this.logger.error(
            `No se pudo crear el campo "${dto.clave}"`,
            error instanceof Error ? error.stack : String(error),
          );
        }
        result.errores.push({
          indice,
          etiqueta: dto.etiqueta,
          mensaje: esHttp ? error.message : 'No se pudo crear el campo.',
        });
      }
    }

    return result;
  }

  private async crearOpciones(
    campoId: string,
    siteId: string | undefined,
    opciones: OpcionLoteDto[],
    user: AuditActor,
  ): Promise<string[]> {
    const fallidas: string[] = [];
    for (const { codigo, valor } of opciones) {
      try {
        await this.opciones.create({ campoId, siteId, codigo, valor }, user);
      } catch (error) {
        this.logger.warn(
          `No se pudo crear la opción "${codigo}": ${error instanceof Error ? error.message : String(error)}`,
        );
        fallidas.push(valor);
      }
    }
    return fallidas;
  }
}
