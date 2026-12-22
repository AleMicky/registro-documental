import { describe, expect, it, vi } from 'vitest';
import type { DataSource, Repository } from 'typeorm';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { AuditoriaService } from '../../auditoria';
import type { EsquemaCodificacionService } from '../../catalogos/services/esquema-codificacion.service';
import type { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import type { SitioConfig } from '../entities/sitio-config.entity';
import { SitioConfigService } from './sitio-config.service';

describe('SitioConfigService', () => {
  it('resuelve parámetros efectivos combinando defaults globales con overrides del sitio', async () => {
    const now = new Date('2026-12-22T15:00:00Z');
    const existing: Partial<SitioConfig> = {
      id: 'cfg-1',
      siteId: 'gerencia-tecnica',
      documentLibraryNodeId: 'doclib-1',
      esquemaCodificacionId: null,
      correlativoPorSitio: true,
      prefijoSitio: 'GT',
      prefijoRevisionOverride: null,
      digitosCorrelativoOverride: 4,
      parametrosOverride: { CODIGO_INSTITUCION: 'EC-GT' },
      notificacionesActivas: true,
      correoRemitente: 'tecnica@ende.bo',
      correosNotificacion: ['jefe@ende.bo'],
      alertasRetencionActivas: true,
      diasAvisoRetencion: 15,
      notificarSubida: false,
      notificarRevision: true,
      notificarAprobacion: true,
      creadoPor: 'admin',
      actualizadoPor: null,
      createdAt: now,
      updatedAt: now,
    };

    const repo = {
      findOne: vi.fn().mockResolvedValue(existing),
    } as unknown as Repository<SitioConfig>;

    const alfresco = {
      getSite: vi.fn().mockResolvedValue({
        id: 'gerencia-tecnica',
        title: 'Gerencia Técnica',
        documentLibraryId: 'doclib-1',
      }),
    } as unknown as AlfrescoService;

    const parametros = {
      list: vi.fn().mockResolvedValue([
        {
          clave: 'CODIGO_INSTITUCION',
          categoria: 'CODIFICACION',
          descripcion: 'Prefijo institucional',
          valor: 'EC',
        },
        {
          clave: 'DIGITOS_CORRELATIVO',
          categoria: 'CODIFICACION',
          descripcion: 'Dígitos',
          valor: '3',
        },
      ]),
    } as unknown as ParametrosRepositorioService;

    const esquema = {
      getActivo: vi
        .fn()
        .mockResolvedValue({ id: 'esq-1', nombre: 'Estándar' }),
    } as unknown as EsquemaCodificacionService;

    const service = new SitioConfigService(repo, alfresco, parametros, esquema);
    const detalle = await service.getConfig('gerencia-tecnica');

    expect(detalle.hasCustomConfig).toBe(true);
    expect(detalle.esquemaEfectivoId).toBe('esq-1');
    expect(detalle.parametrosResueltos).toHaveLength(2);
    expect(detalle.parametrosResueltos[0]).toMatchObject({
      clave: 'CODIGO_INSTITUCION',
      valorGlobal: 'EC',
      valorSitio: 'EC-GT',
      valorEfectivo: 'EC-GT',
      esOverride: true,
    });
    expect(detalle.parametrosResueltos[1]).toMatchObject({
      clave: 'DIGITOS_CORRELATIVO',
      valorGlobal: '3',
      valorSitio: null,
      valorEfectivo: '3',
      esOverride: false,
    });
  });

  it('crea configuración nueva con auditoría al hacer upsert', async () => {
    const now = new Date('2026-12-22T15:00:00Z');
    const repo = {
      findOne: vi.fn().mockResolvedValue(null),
      create: vi.fn((data) => ({
        id: 'cfg-new',
        correlativoPorSitio: false,
        parametrosOverride: {},
        notificacionesActivas: false,
        correosNotificacion: [],
        alertasRetencionActivas: true,
        diasAvisoRetencion: 30,
        notificarSubida: false,
        notificarRevision: true,
        notificarAprobacion: true,
        createdAt: now,
        updatedAt: now,
        ...data,
      })),
      save: vi.fn(async (entity) => entity),
    } as unknown as Repository<SitioConfig>;

    const alfresco = {
      getSite: vi.fn().mockResolvedValue({
        id: 'proyectos',
        title: 'Proyectos',
        documentLibraryId: 'doclib-pry',
      }),
    } as unknown as AlfrescoService;

    const auditoria = {
      registrar: vi.fn().mockResolvedValue(undefined),
    } as unknown as AuditoriaService;

    const service = new SitioConfigService(
      repo,
      alfresco,
      undefined,
      undefined,
      undefined as unknown as DataSource,
      auditoria,
    );

    const saved = await service.upsertConfig(
      'proyectos',
      {
        correlativoPorSitio: true,
        prefijoSitio: 'pry',
        notificacionesActivas: true,
        correosNotificacion: ['Admin@Ende.bo', 'admin@ende.bo'],
      },
      { username: 'admin' },
    );

    expect(saved.siteId).toBe('proyectos');
    expect(saved.prefijoSitio).toBe('PRY');
    expect(saved.correosNotificacion).toEqual(['admin@ende.bo']);
    expect(auditoria.registrar).toHaveBeenCalledTimes(1);
  });
});
