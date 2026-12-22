import {
  BadRequestException,
  Injectable,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  buildCreateAudit,
  buildUpdateAudit,
  resolveActor,
} from '../../../common';
import { AuditoriaService } from '../../auditoria';
import type { AuthenticatedUser } from '../../auth';
import type { PermisoAccion } from '../../seguridad/dto/permisos-granulares.dto';
import { PermisosGranularesService } from '../../seguridad/services/permisos-granulares.service';
import type { EjecutarTransicionFlujoDto } from '../dto/flujo-documento.dto';
import { CatFlujoTransicion } from '../entities/cat-flujo-transicion.entity';
import { DocumentoFlujoEvento } from '../entities/documento-flujo-evento.entity';
import { DocumentoRevision } from '../entities/documento-revision.entity';
import { Documento } from '../entities/documento.entity';
import { AlfrescoMetadatosSyncService } from './alfresco-metadatos-sync.service';
import { DocumentosAccessService } from './documentos-access.service';

@Injectable()
export class DocumentosFlujoService {
  constructor(
    @InjectRepository(Documento)
    private readonly documentoRepo: Repository<Documento>,
    @InjectRepository(CatFlujoTransicion)
    private readonly transicionRepo: Repository<CatFlujoTransicion>,
    @InjectRepository(DocumentoFlujoEvento)
    private readonly eventoRepo: Repository<DocumentoFlujoEvento>,
    @InjectRepository(DocumentoRevision)
    private readonly revisionRepo: Repository<DocumentoRevision>,
    private readonly accessService: DocumentosAccessService,
    @Optional()
    private readonly alfrescoSyncService?: AlfrescoMetadatosSyncService,
    @Optional() private readonly auditoriaService?: AuditoriaService,
    @Optional()
    private readonly permisosService?: PermisosGranularesService,
  ) {}

  async listTransicionesDisponibles(
    documentoId: string,
    user: AuthenticatedUser,
  ): Promise<CatFlujoTransicion[]> {
    const documento = await this.accessService.findOne(documentoId, user);
    return this.transicionRepo.find({
      where: { estadoOrigen: documento.estado, activo: true },
      order: { orden: 'ASC' },
    });
  }

  async listHistorial(
    documentoId: string,
    user: AuthenticatedUser,
  ): Promise<DocumentoFlujoEvento[]> {
    await this.accessService.findOne(documentoId, user);
    return this.eventoRepo.find({
      where: { documentoId },
      order: { createdAt: 'DESC' },
    });
  }

  async listRevisiones(
    documentoId: string,
    user: AuthenticatedUser,
  ): Promise<DocumentoRevision[]> {
    await this.accessService.findOne(documentoId, user);
    return this.revisionRepo.find({
      where: { documentoId },
      order: { createdAt: 'DESC' },
    });
  }

  async ejecutarTransicion(
    documentoId: string,
    dto: EjecutarTransicionFlujoDto,
    user: AuthenticatedUser,
  ): Promise<Documento> {
    const documento = await this.accessService.findOne(documentoId, user);
    const estadoOrigen = documento.estado;
    const estadoDestino = dto.estadoDestino.trim().toUpperCase();

    const regla = await this.transicionRepo.findOne({
      where: { estadoOrigen, estadoDestino, activo: true },
    });

    if (!regla) {
      throw new BadRequestException(
        `Transición no permitida de "${estadoOrigen}" a "${estadoDestino}" según la configuración de flujo.`,
      );
    }

    if (regla.permisoRequerido && this.permisosService) {
      await this.permisosService.assertPermiso(
        user,
        regla.permisoRequerido as PermisoAccion,
      );
    }

    const comentario = dto.comentario?.trim() || null;
    const evidencia = dto.evidencia?.trim() || null;

    if (regla.requiereComentario && !comentario) {
      throw new BadRequestException(
        `La acción "${regla.etiqueta}" requiere registrar un comentario u observación.`,
      );
    }

    if (regla.requiereEvidencia && !evidencia) {
      throw new BadRequestException(
        `La acción "${regla.etiqueta}" requiere adjuntar o indicar evidencia verificable de aprobación.`,
      );
    }

    const actor = resolveActor(user);
    documento.estado = estadoDestino;

    if (regla.marcaAprobado) {
      documento.aprobo = actor;
      documento.fechaAprobacion = new Date();
      if (evidencia) documento.evidenciaAprobacion = evidencia;
    }

    if (estadoDestino === 'EN_REVISION' || estadoDestino === 'OBSERVADO') {
      documento.fechaUltimaRevision = new Date();
      const revisores = new Set(documento.reviso ?? []);
      if (estadoDestino === 'OBSERVADO') revisores.add(actor);
      documento.reviso = Array.from(revisores);
    }

    Object.assign(documento, buildUpdateAudit(user));
    const saved = await this.documentoRepo.save(documento);

    await this.eventoRepo.save(
      this.eventoRepo.create({
        documentoId: saved.id,
        revision: saved.revision || 'RV00',
        estadoAnterior: estadoOrigen,
        estadoNuevo: estadoDestino,
        accion: regla.accion,
        comentario,
        evidencia,
        ...buildCreateAudit(user),
      }),
    );

    if (regla.marcaVigente) {
      await this.marcarRevisionVigente(saved, user);
    } else {
      await this.sincronizarEstadoRevisionActual(saved, user);
    }

    await this.alfrescoSyncService?.syncDocumentoFicha(saved, {
      codigo: saved.expediente?.codigo,
      titulo: saved.expediente?.titulo,
    });

    await this.auditoriaService?.registrar({
      usuario: actor,
      accion: `DOCUMENTO_FLUJO_${regla.accion}`,
      recursoTipo: 'DOCUMENTO',
      recursoId: saved.id,
      recursoNombre: saved.titulo,
      detalle: {
        revision: saved.revision,
        estadoAnterior: estadoOrigen,
        estadoNuevo: estadoDestino,
        comentario,
        evidencia,
      },
    });

    return saved;
  }

  private async marcarRevisionVigente(
    documento: Documento,
    user: AuthenticatedUser,
  ): Promise<void> {
    const previas = await this.revisionRepo.find({
      where: { documentoId: documento.id, esVigente: true },
    });
    for (const prev of previas) {
      if (prev.revision !== (documento.revision || 'RV00')) {
        prev.esVigente = false;
        prev.estado = 'SUSTITUIDO';
        Object.assign(prev, buildUpdateAudit(user));
        await this.revisionRepo.save(prev);
      }
    }

    const revCode = documento.revision || 'RV00';
    const current = await this.revisionRepo.findOne({
      where: { documentoId: documento.id, revision: revCode },
    });

    if (current) {
      current.estado = documento.estado;
      current.esVigente = true;
      current.evidenciaAprobacion = documento.evidenciaAprobacion;
      Object.assign(current, buildUpdateAudit(user));
      await this.revisionRepo.save(current);
    } else {
      await this.revisionRepo.save(
        this.revisionRepo.create({
          documentoId: documento.id,
          revision: revCode,
          alfrescoVersionId: documento.versionLabel,
          nombreArchivo: documento.nombreArchivo,
          estado: documento.estado,
          responsable: documento.responsable,
          evidenciaAprobacion: documento.evidenciaAprobacion,
          esVigente: true,
          ...buildCreateAudit(user),
        }),
      );
    }
  }

  private async sincronizarEstadoRevisionActual(
    documento: Documento,
    user: AuthenticatedUser,
  ): Promise<void> {
    const revCode = documento.revision || 'RV00';
    const current = await this.revisionRepo.findOne({
      where: { documentoId: documento.id, revision: revCode },
    });
    if (current) {
      current.estado = documento.estado;
      if (documento.evidenciaAprobacion) {
        current.evidenciaAprobacion = documento.evidenciaAprobacion;
      }
      Object.assign(current, buildUpdateAudit(user));
      await this.revisionRepo.save(current);
    }
  }
}
