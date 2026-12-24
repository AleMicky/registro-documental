import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { Repository } from 'typeorm';
import type { AuditoriaService } from '../../auditoria';
import type { AuthenticatedUser } from '../../auth';
import type { CatFlujoTransicion } from '../entities/cat-flujo-transicion.entity';
import type { DocumentoFlujoEvento } from '../entities/documento-flujo-evento.entity';
import type { DocumentoRevision } from '../entities/documento-revision.entity';
import type { Documento } from '../entities/documento.entity';
import type { AlfrescoMetadatosSyncService } from './alfresco-metadatos-sync.service';
import type { DocumentosAccessService } from './documentos-access.service';
import { DocumentosFlujoService } from './documentos-flujo.service';

describe('DocumentosFlujoService', () => {
  const user: AuthenticatedUser = {
    sub: 'sub-1',
    username: 'aprobador.gpp',
    email: 'aprobador@corani.bo',
    name: 'Aprobador GPP',
    roles: ['registro_admin'],
  };

  function setup(initialDoc: Partial<Documento>) {
    const doc = {
      id: 'doc-1',
      titulo: 'Memoria de cálculo',
      estado: 'EN_REVISION',
      revision: 'RV01',
      versionLabel: '2.0',
      nombreArchivo: 'EC-PRY-001-ET04-CIV-MEM-001-RV01.pdf',
      reviso: [],
      ...initialDoc,
    } as Documento;

    const documentoRepo = {
      save: vi.fn(async (d: Documento) => d),
    };
    const transicionRepo = { find: vi.fn(), findOne: vi.fn() };
    const eventoRepo = {
      find: vi.fn(),
      create: vi.fn((d: Partial<DocumentoFlujoEvento>) => d),
      save: vi.fn(async (e: DocumentoFlujoEvento) => e),
    };
    const revisionRepo = {
      find: vi.fn().mockResolvedValue([]),
      findOne: vi.fn().mockResolvedValue(null),
      create: vi.fn((d: Partial<DocumentoRevision>) => d),
      save: vi.fn(async (r: DocumentoRevision) => r),
    };
    const accessService = {
      findOne: vi.fn().mockResolvedValue(doc),
      assertPuedeEditar: vi.fn(),
    };
    const alfrescoSync = { syncDocumentoFicha: vi.fn() };
    const auditoria = { registrar: vi.fn() };

    const service = new DocumentosFlujoService(
      documentoRepo as unknown as Repository<Documento>,
      transicionRepo as unknown as Repository<CatFlujoTransicion>,
      eventoRepo as unknown as Repository<DocumentoFlujoEvento>,
      revisionRepo as unknown as Repository<DocumentoRevision>,
      accessService as unknown as DocumentosAccessService,
      alfrescoSync as unknown as AlfrescoMetadatosSyncService,
      auditoria as unknown as AuditoriaService,
    );

    return {
      service,
      transicionRepo,
      eventoRepo,
      revisionRepo,
      alfrescoSync,
      auditoria,
    };
  }

  it('rechaza transición no configurada en cat_flujo_transiciones', async () => {
    const { service, transicionRepo } = setup({ estado: 'BORRADOR' });
    transicionRepo.findOne.mockResolvedValue(null);

    await expect(
      service.ejecutarTransicion('doc-1', { estadoDestino: 'VIGENTE' }, user),
    ).rejects.toThrow(BadRequestException);
  });

  it('exige evidencia al aprobar y sincroniza con Alfresco y auditoría', async () => {
    const { service, transicionRepo, alfrescoSync, auditoria } = setup({
      estado: 'EN_REVISION',
    });
    transicionRepo.findOne.mockResolvedValue({
      estadoOrigen: 'EN_REVISION',
      estadoDestino: 'APROBADO',
      accion: 'APROBAR',
      etiqueta: 'Aprobar documento',
      requiereComentario: false,
      requiereEvidencia: true,
      marcaAprobado: true,
      marcaVigente: false,
    });

    await expect(
      service.ejecutarTransicion('doc-1', { estadoDestino: 'APROBADO' }, user),
    ).rejects.toThrow(BadRequestException);

    const updated = await service.ejecutarTransicion(
      'doc-1',
      { estadoDestino: 'APROBADO', evidencia: 'Acta GPP-010/2026' },
      user,
    );

    expect(updated.estado).toBe('APROBADO');
    expect(updated.aprobo).toBe('aprobador.gpp');
    expect(updated.evidenciaAprobacion).toBe('Acta GPP-010/2026');
    expect(alfrescoSync.syncDocumentoFicha).toHaveBeenCalled();
    expect(auditoria.registrar).toHaveBeenCalledWith(
      expect.objectContaining({ accion: 'DOCUMENTO_FLUJO_APROBAR' }),
    );
  });

  it('marca revisiones previas como SUSTITUIDO al publicar como VIGENTE', async () => {
    const { service, transicionRepo, revisionRepo } = setup({
      estado: 'APROBADO',
      revision: 'RV01',
    });
    const prevRev = {
      revision: 'RV00',
      esVigente: true,
      estado: 'VIGENTE',
    };
    revisionRepo.find.mockResolvedValue([prevRev]);
    transicionRepo.findOne.mockResolvedValue({
      estadoOrigen: 'APROBADO',
      estadoDestino: 'VIGENTE',
      accion: 'PUBLICAR_VIGENTE',
      etiqueta: 'Publicar como vigente',
      requiereComentario: false,
      requiereEvidencia: false,
      marcaAprobado: false,
      marcaVigente: true,
    });

    const updated = await service.ejecutarTransicion(
      'doc-1',
      { estadoDestino: 'VIGENTE' },
      user,
    );

    expect(updated.estado).toBe('VIGENTE');
    expect(prevRev.esVigente).toBe(false);
    expect(prevRev.estado).toBe('SUSTITUIDO');
  });
});
