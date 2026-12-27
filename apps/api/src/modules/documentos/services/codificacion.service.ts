import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Optional,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import type { PreviewCodigoResponse } from '../dto/codificacion.dto';

const SEGMENT_REGEX = /^[A-Z0-9-]+$/;

@Injectable()
export class CodificacionService {
  constructor(
    @Optional() private readonly dataSource?: DataSource,
    private readonly parametrosService?: ParametrosRepositorioService,
  ) {}

  private async getConfig() {
    if (!this.parametrosService) {
      throw new InternalServerErrorException(
        'No hay acceso a los parámetros del repositorio.',
      );
    }
    const institucion = await this.parametrosService.getRequerido(
      'INSTITUCION_PREFIJO',
    );
    const docDigitos = await this.parametrosService.getNumero(
      'DOCUMENTO_CORRELATIVO_DIGITOS',
      3,
    );
    const revision = await this.parametrosService.getFormatoRevision();

    return { institucion, docDigitos, revision };
  }

  async getRevisionInicial(): Promise<string> {
    const { revision } = await this.getConfig();
    return revision.inicial;
  }

  normalizeSegment(raw: string, label: string): string {
    const clean = raw
      .trim()
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    if (!clean || !SEGMENT_REGEX.test(clean)) {
      throw new BadRequestException(
        `El segmento "${label}" debe contener solo caracteres alfanuméricos en mayúsculas sin espacios ni tildes.`,
      );
    }
    return clean;
  }

  validarRevision(
    revision: string,
    prefijo: string,
    minDigitos: number,
  ): string {
    const clean = revision.trim().toUpperCase();
    const regex = new RegExp(`^${prefijo}\\d{${minDigitos},}$`);
    if (!regex.test(clean)) {
      throw new BadRequestException(
        `La revisión "${revision}" debe seguir el formato institucional ${prefijo}${'0'.repeat(minDigitos)}...`,
      );
    }
    return clean;
  }

  nextRevision(
    currentRevision: string,
    prefijo: string,
    digitos: number,
  ): string {
    const clean = this.validarRevision(currentRevision, prefijo, digitos);
    const num = Number.parseInt(clean.slice(prefijo.length), 10);
    return `${prefijo}${String(num + 1).padStart(digitos, '0')}`;
  }

  buildCodigoCompleto(codigoBase: string, revision: string): string {
    const cleanBase = this.normalizeSegment(codigoBase, 'codigoBase');
    const cleanRev = this.normalizeSegment(revision, 'revision');
    return `${cleanBase}-${cleanRev}`;
  }

  extractExtension(fileName: string): string {
    const trimmed = fileName.trim();
    const dotIndex = trimmed.lastIndexOf('.');
    if (dotIndex <= 0 || dotIndex === trimmed.length - 1) {
      return 'BIN';
    }
    return trimmed.slice(dotIndex + 1).toUpperCase().slice(0, 20);
  }

  normalizarNombreArchivo(
    codigoBase: string,
    revision: string,
    originalFileName: string,
  ): string {
    const fullCode = this.buildCodigoCompleto(codigoBase, revision);
    const ext = this.extractExtension(originalFileName).toLowerCase();
    return ext === 'bin' ? fullCode : `${fullCode}.${ext}`;
  }

  async previewCodigo(params: {
    proyectoCodigo: string;
    etapaCodigo: string;
    especialidadCodigo: string;
    tipoDocumentalCodigo: string;
  }): Promise<PreviewCodigoResponse> {
    const {
      institucion,
      docDigitos,
      revision: formato,
    } = await this.getConfig();
    const proyecto = this.normalizeSegment(params.proyectoCodigo, 'proyecto');
    const etapa = this.normalizeSegment(params.etapaCodigo, 'etapa');
    const esp = this.normalizeSegment(
      params.especialidadCodigo,
      'especialidad',
    );
    const tipo = this.normalizeSegment(
      params.tipoDocumentalCodigo,
      'tipoDocumental',
    );

    let lastNum = 0;
    if (this.dataSource) {
      const rows = await this.dataSource.query<Array<{ ultimo_numero: number }>>(
        `SELECT ultimo_numero
         FROM correlativos_documentos
         WHERE proyecto_codigo = $1
           AND etapa_codigo = $2
           AND especialidad_codigo = $3
           AND tipo_documental_codigo = $4`,
        [proyecto, etapa, esp, tipo],
      );
      lastNum = rows[0]?.ultimo_numero ?? 0;
    }

    const correlativo = String(lastNum + 1).padStart(docDigitos, '0');
    const codigoBase = `${institucion}-${proyecto}-${etapa}-${esp}-${tipo}-${correlativo}`;
    const revision = formato.inicial;

    return {
      codigoBase,
      revision,
      codigoCompleto: `${codigoBase}-${revision}`,
      correlativo,
    };
  }

  async reservarCodigo(params: {
    proyectoCodigo: string;
    etapaCodigo: string;
    especialidadCodigo: string;
    tipoDocumentalCodigo: string;
  }): Promise<PreviewCodigoResponse> {
    const {
      institucion,
      docDigitos,
      revision: formato,
    } = await this.getConfig();
    const proyecto = this.normalizeSegment(params.proyectoCodigo, 'proyecto');
    const etapa = this.normalizeSegment(params.etapaCodigo, 'etapa');
    const esp = this.normalizeSegment(
      params.especialidadCodigo,
      'especialidad',
    );
    const tipo = this.normalizeSegment(
      params.tipoDocumentalCodigo,
      'tipoDocumental',
    );

    if (!this.dataSource) {
      return this.previewCodigo(params);
    }

    const nextNum = await this.dataSource.transaction(async (manager) => {
      await manager.query(
        `INSERT INTO correlativos_documentos
           (proyecto_codigo, etapa_codigo, especialidad_codigo, tipo_documental_codigo, ultimo_numero)
         VALUES ($1, $2, $3, $4, 0)
         ON CONFLICT (proyecto_codigo, etapa_codigo, especialidad_codigo, tipo_documental_codigo)
         DO NOTHING`,
        [proyecto, etapa, esp, tipo],
      );

      // En UPDATE, TypeORM devuelve [filas, cantidadAfectada].
      const [rows] = await manager.query<
        [Array<{ ultimo_numero: number }>, number]
      >(
        `UPDATE correlativos_documentos
         SET ultimo_numero = ultimo_numero + 1, updated_at = NOW()
         WHERE proyecto_codigo = $1
           AND etapa_codigo = $2
           AND especialidad_codigo = $3
           AND tipo_documental_codigo = $4
         RETURNING ultimo_numero`,
        [proyecto, etapa, esp, tipo],
      );

      return rows[0]?.ultimo_numero ?? 1;
    });

    const correlativo = String(nextNum).padStart(docDigitos, '0');
    const codigoBase = `${institucion}-${proyecto}-${etapa}-${esp}-${tipo}-${correlativo}`;
    const revision = formato.inicial;

    return {
      codigoBase,
      revision,
      codigoCompleto: `${codigoBase}-${revision}`,
      correlativo,
    };
  }
}
