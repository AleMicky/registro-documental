import {
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { type FindOptionsWhere, IsNull, Repository } from 'typeorm';
import {
  buildCreateAudit,
  buildUpdateAudit,
  resolveActor,
  type AuditActor,
} from '../../../common';
import {
  AlfrescoCmmService,
  type CmmSyncResult,
} from '../../../integrations/alfresco';
import { AuditoriaService } from '../../auditoria';
import type {
  CreateCampoDocumentoDto,
  UpdateCampoDocumentoDto,
} from '../dto/campos-documento.dto';
import { CatCampoDocumento } from '../entities/cat-campo-documento.entity';
import { CatEsquemaCodificacion } from '../entities/cat-esquema-codificacion.entity';
import { ParametrosRepositorioService } from './parametros-repositorio.service';
import {
  esMultiple,
  propiedadTrasCambio,
  tipoControlCompatible,
} from '../utils/tipo-control-compatible';

export interface CampoDocumentoWithSync extends CatCampoDocumento {
  alfrescoSync?: CmmSyncResult;
}

@Injectable()
export class CamposDocumentoService {
  constructor(
    @InjectRepository(CatCampoDocumento)
    private readonly repo: Repository<CatCampoDocumento>,
    @Optional() private readonly auditoriaService?: AuditoriaService,
    @Optional() private readonly alfrescoCmmService?: AlfrescoCmmService,
    @Optional()
    private readonly parametrosService?: ParametrosRepositorioService,
  ) {}

  list(
    soloActivos = false,
    ambito?: 'DOCUMENTO' | 'CARPETA',
    siteId?: string,
  ): Promise<CatCampoDocumento[]> {
    const where: FindOptionsWhere<CatCampoDocumento> = {};
    if (soloActivos) where.activo = true;
    if (ambito) where.ambito = ambito;

    return this.repo.find({
      // Con sitio: los globales más los propios. Sin sitio: todos.
      where: siteId
        ? [
            { ...where, siteId: IsNull() },
            { ...where, siteId },
          ]
        : Object.keys(where).length > 0
          ? where
          : undefined,
      // Con el mismo orden manda la creación: lo nuevo queda al final.
      order: {
        ambito: 'ASC',
        orden: 'ASC',
        createdAt: 'ASC',
        etiqueta: 'ASC',
      },
    });
  }

  async create(
    dto: CreateCampoDocumentoDto,
    user: AuditActor,
  ): Promise<CampoDocumentoWithSync> {
    const siteId = dto.siteId?.trim() || null;
    const { clave, alfrescoPropiedad } = await this.resolverClave(
      dto.clave.trim(),
      dto.alfrescoPropiedad.trim(),
      siteId,
    );

    const tipoControl = dto.tipoControl ?? 'TEXTO';
    const saved = await this.repo.save(
      this.repo.create({
        siteId,
        clave,
        etiqueta: dto.etiqueta.trim(),
        alfrescoPropiedad,
        ambito: dto.ambito ?? 'DOCUMENTO',
        tipoControl,
        catalogoFuente: dto.catalogoFuente?.trim() || null,
        placeholder: dto.placeholder?.trim() || null,
        descripcion: dto.descripcion?.trim() || null,
        grupo: dto.grupo?.trim().toUpperCase() || 'METADATOS',
        visiblePorDefecto: dto.visiblePorDefecto ?? true,
        obligatorioPorDefecto: dto.obligatorioPorDefecto ?? false,
        orden: dto.orden ?? ((await this.repo.maximum('orden')) ?? 0) + 1,
        esSistema: false,
        activo: true,
        ...buildCreateAudit(user),
      }),
    );

    const alfrescoSync = await this.syncEntityWithAlfresco(saved);

    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CAMPO_DOCUMENTO_CREADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.clave} (${saved.alfrescoPropiedad})`,
      detalle: alfrescoSync ? { alfrescoSync } : undefined,
    });

    return { ...saved, alfrescoSync };
  }

  /**
   * La clave es única en todo el sistema (la propiedad de Alfresco es global).
   * Si otro sitio ya la usa, el campo de sitio recibe un sufijo numérico.
   */
  private async resolverClave(
    base: string,
    propiedad: string,
    siteId: string | null,
  ): Promise<{ clave: string; alfrescoPropiedad: string }> {
    let clave = base;
    for (let n = 2; ; n++) {
      const existing = await this.repo.findOne({ where: { clave } });
      if (!existing) break;
      if (!siteId || !existing.siteId || existing.siteId === siteId) {
        throw new ConflictException(
          `Ya existe un campo de metadatos con la clave "${clave}".`,
        );
      }
      clave = `${base.slice(0, 57)}${n}`;
    }
    return {
      clave,
      alfrescoPropiedad:
        clave === base ? propiedad : `${propiedad.split(':')[0]}:${clave}`,
    };
  }

  async update(
    id: string,
    dto: UpdateCampoDocumentoDto,
    user: AuditActor,
  ): Promise<CatCampoDocumento> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Campo de documento ${id} no encontrado.`);
    }

    if (dto.etiqueta !== undefined) existing.etiqueta = dto.etiqueta.trim();
    if (dto.alfrescoPropiedad !== undefined) {
      existing.alfrescoPropiedad = dto.alfrescoPropiedad.trim();
    }
    if (dto.ambito !== undefined) existing.ambito = dto.ambito;
    if (dto.tipoControl && dto.tipoControl !== existing.tipoControl) {
      if (
        existing.esSistema ||
        !tipoControlCompatible(existing.tipoControl, dto.tipoControl)
      ) {
        throw new ConflictException(
          `No se puede cambiar "${existing.etiqueta}" de ${existing.tipoControl} a ${dto.tipoControl}: afectaría los datos ya registrados.`,
        );
      }
      if (!esMultiple(existing.tipoControl) && esMultiple(dto.tipoControl)) {
        await this.assertFueraDelCodigo(existing);
      }
      const propiedad = propiedadTrasCambio(
        existing.alfrescoPropiedad,
        existing.tipoControl,
        dto.tipoControl,
      );
      existing.tipoControl = dto.tipoControl;
      if (dto.tipoControl !== 'SELECT_CATALOGO') existing.catalogoFuente = null;
      if (propiedad !== existing.alfrescoPropiedad) {
        existing.alfrescoPropiedad = propiedad;
        // Sin la propiedad en Alfresco los documentos no podrían guardarse.
        const sync = await this.syncEntityWithAlfresco(existing);
        if (this.alfrescoCmmService && !sync.synced) {
          throw new ConflictException(sync.message);
        }
      }
    }
    if (dto.catalogoFuente !== undefined) {
      existing.catalogoFuente = dto.catalogoFuente?.trim() || null;
    }
    if (dto.placeholder !== undefined) {
      existing.placeholder = dto.placeholder?.trim() || null;
    }
    if (dto.descripcion !== undefined) {
      existing.descripcion = dto.descripcion?.trim() || null;
    }
    if (dto.grupo !== undefined) {
      existing.grupo = dto.grupo.trim().toUpperCase() || 'METADATOS';
    }
    if (dto.visiblePorDefecto !== undefined) {
      existing.visiblePorDefecto = dto.visiblePorDefecto;
    }
    if (dto.obligatorioPorDefecto !== undefined) {
      existing.obligatorioPorDefecto = dto.obligatorioPorDefecto;
    }
    if (dto.orden !== undefined) existing.orden = dto.orden;
    if (dto.activo !== undefined) existing.activo = dto.activo;
    Object.assign(existing, buildUpdateAudit(user));

    const saved = await this.repo.save(existing);
    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CAMPO_DOCUMENTO_ACTUALIZADO',
      recursoTipo: 'CATALOGO',
      recursoId: saved.id,
      recursoNombre: `${saved.clave} (${saved.alfrescoPropiedad})`,
    });
    return saved;
  }

  private async assertFueraDelCodigo(campo: CatCampoDocumento): Promise<void> {
    const formatos = await this.repo.manager.find(CatEsquemaCodificacion, {
      where: { activo: true },
    });
    const usado = formatos.find((f) =>
      f.segmentos.some((s) => s.campoClave === campo.clave),
    );
    if (usado) {
      throw new ConflictException(
        `"${campo.etiqueta}" es parte del código en "${usado.nombre}": quítelo de ese formato antes de hacerlo múltiple.`,
      );
    }
  }

  async remove(id: string, user: AuditActor): Promise<void> {
    const existing = await this.repo.findOne({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Campo de documento ${id} no encontrado.`);
    }
    if (existing.esSistema) {
      throw new ConflictException(
        `El campo "${existing.etiqueta}" es del sistema y no se puede eliminar.`,
      );
    }

    await this.repo.delete({ id: existing.id });
    await this.auditoriaService?.registrar({
      usuario: resolveActor(user),
      accion: 'CAMPO_DOCUMENTO_ELIMINADO',
      recursoTipo: 'CATALOGO',
      recursoId: existing.id,
      recursoNombre: `${existing.clave} (${existing.alfrescoPropiedad})`,
    });
  }

  private async syncEntityWithAlfresco(
    campo: CatCampoDocumento,
  ): Promise<CmmSyncResult> {
    if (!this.alfrescoCmmService) {
      return {
        synced: false,
        message: 'Servicio Alfresco CMM no configurado.',
      };
    }

    const modelName = await this.getParam(
      'ALFRESCO_CMM_MODEL_NAME',
      'endeDinamico',
    );
    const namespaceUri = await this.getParam(
      'ALFRESCO_CMM_NAMESPACE_URI',
      'http://www.endecorani.bo/model/dinamico/1.0',
    );
    const prefix = await this.getParam('ALFRESCO_CMM_PREFIX', 'endedin');
    const aspectParamKey =
      campo.ambito === 'CARPETA'
        ? 'ALFRESCO_CMM_ASPECT_CARPETA'
        : 'ALFRESCO_CMM_ASPECT_DOCUMENTO';
    const aspectFallback =
      campo.ambito === 'CARPETA'
        ? `${prefix}:metadatosExtraCarpeta`
        : `${prefix}:metadatosExtraDocumento`;
    const aspectName = await this.getParam(aspectParamKey, aspectFallback);

    return this.alfrescoCmmService.ensurePropertyInCustomModel({
      modelName,
      namespaceUri,
      prefix,
      aspectName,
      propertyName: campo.alfrescoPropiedad,
      title: campo.etiqueta,
      tipoControl: campo.tipoControl,
    });
  }

  private async getParam(clave: string, fallback: string): Promise<string> {
    return (
      (await this.parametrosService
        ?.getValor(clave, fallback)
        .catch(() => fallback)) ?? fallback
    );
  }
}
