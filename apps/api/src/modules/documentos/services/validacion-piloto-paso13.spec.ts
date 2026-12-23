import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { DataSource, Repository } from 'typeorm';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { AuditoriaService } from '../../auditoria';
import type { AuthenticatedUser } from '../../auth';
import type { PalabrasClaveService } from '../../catalogos/services/palabras-clave.service';
import type { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import { PermisosGranularesService } from '../../seguridad/services/permisos-granulares.service';
import type { CatFlujoTransicion } from '../entities/cat-flujo-transicion.entity';
import type { DocumentoFlujoEvento } from '../entities/documento-flujo-evento.entity';
import type { DocumentoRevision } from '../entities/documento-revision.entity';
import type { Documento } from '../entities/documento.entity';
import { AlfrescoMetadatosSyncService } from './alfresco-metadatos-sync.service';
import { CodificacionService } from './codificacion.service';
import type { DocumentosAccessService } from './documentos-access.service';
import { DocumentosBusquedaService } from './documentos-busqueda.service';
import { DocumentosFlujoService } from './documentos-flujo.service';

describe('Validación Integral Piloto GPP (Paso 13)', () => {
  it('valida ciclo completo: codificación, metadatos Alfresco, flujo, RVXX, permisos Keycloak y sinónimos', async () => {
    // 1. Parámetros dinámicos (sin valores quemados)
    const parametrosService = {
      getValor: vi.fn(async (clave: string, fallback: string) => {
        const map: Record<string, string> = {
          INSTITUCION_PREFIJO: 'EC',
          REVISION_PREFIJO: 'RV',
          ALFRESCO_ASPECT_DOCUMENTO: 'ende:fichaDocumental',
        };
        return map[clave] ?? fallback;
      }),
      getRequerido: vi.fn(async (clave: string) =>
        clave === 'INSTITUCION_PREFIJO' ? 'EC' : 'RV',
      ),
      getFormatoRevision: vi.fn(async () => ({
        prefijo: 'RV',
        digitos: 2,
        inicial: 'RV00',
      })),
      getNumero: vi.fn(async (clave: string, fallback: number) =>
        clave === 'DOCUMENTO_CORRELATIVO_DIGITOS' ? 3 : fallback,
      ),
    } as unknown as ParametrosRepositorioService;

    // 2. Codificación automática EC-PRY-001-ET04-CIV-MEM-001-RV00
    const manager = {
      query: vi
        .fn()
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ ultimo_numero: 1 }]),
    };
    const dataSource = {
      transaction: vi.fn(async (cb: (m: typeof manager) => Promise<number>) =>
        cb(manager),
      ),
    } as unknown as DataSource;

    const codificacion = new CodificacionService(dataSource, parametrosService);
    const generated = await codificacion.reservarCodigo({
      proyectoCodigo: 'PRY-001',
      etapaCodigo: 'ET04',
      especialidadCodigo: 'CIV',
      tipoDocumentalCodigo: 'MEM',
    });
    expect(generated.codigoCompleto).toBe('EC-PRY-001-ET04-CIV-MEM-001-RV00');

    // 3. Permisos Keycloak JWT: Consultor solo consulta, no descarga ni aprueba
    const alfresco = {
      isAppAdmin: vi.fn().mockReturnValue(false),
      updateNode: vi.fn().mockResolvedValue({}),
    } as unknown as AlfrescoService;
    const permisos = new PermisosGranularesService(alfresco);

    const consultor: AuthenticatedUser = {
      sub: 'sub-consultor',
      username: 'consultores',
      email: 'consultores@corani.bo',
      name: 'Consultor Externo',
      roles: ['doc_consultar'],
    };
    const aprobador: AuthenticatedUser = {
      sub: 'sub-aprobador',
      username: 'jrodriguez',
      email: 'jrodriguez@corani.bo',
      name: 'Julio Rodriguez',
      roles: ['doc_consultar', 'doc_descargar', 'doc_revisar', 'doc_aprobar'],
    };

    await expect(permisos.assertPermiso(consultor, 'CONSULTAR')).resolves.toBeUndefined();
    await expect(permisos.assertPermiso(consultor, 'DESCARGAR')).rejects.toThrow(
      ForbiddenException,
    );

    // 4. Flujo documental + sincronización Alfresco + auditoría
    const doc = {
      id: 'doc-piloto-1',
      alfrescoNodeId: 'alf-node-1',
      titulo: 'Memoria de cálculo estructural',
      codigo: generated.codigoCompleto,
      codigoBase: generated.codigoBase,
      revision: generated.revision,
      estado: 'EN_REVISION',
      versionLabel: '1.0',
      nombreArchivo: 'EC-PRY-001-ET04-CIV-MEM-001-RV00.pdf',
      especialidadCodigo: 'CIV',
      etapaCodigo: 'ET04',
      confidencialidad: 'INTERNO',
      creadoPor: 'jarnez',
      reviso: [],
    } as unknown as Documento;

    const transicionRepo = {
      findOne: vi.fn().mockResolvedValue({
        estadoOrigen: 'EN_REVISION',
        estadoDestino: 'APROBADO',
        accion: 'APROBAR',
        etiqueta: 'Aprobar documento',
        requiereComentario: false,
        requiereEvidencia: true,
        marcaAprobado: true,
        marcaVigente: false,
        permisoRequerido: 'APROBAR',
      }),
    };
    const auditoria = { registrar: vi.fn() };
    const alfrescoSync = new AlfrescoMetadatosSyncService(
      alfresco,
      parametrosService,
    );

    const flujo = new DocumentosFlujoService(
      { save: vi.fn(async (d: Documento) => d) } as unknown as Repository<Documento>,
      transicionRepo as unknown as Repository<CatFlujoTransicion>,
      {
        create: vi.fn((e: Partial<DocumentoFlujoEvento>) => e),
        save: vi.fn(async (e: DocumentoFlujoEvento) => e),
      } as unknown as Repository<DocumentoFlujoEvento>,
      {
        find: vi.fn().mockResolvedValue([]),
        findOne: vi.fn().mockResolvedValue(null),
        create: vi.fn((r: Partial<DocumentoRevision>) => r),
        save: vi.fn(async (r: DocumentoRevision) => r),
      } as unknown as Repository<DocumentoRevision>,
      { findOne: vi.fn().mockResolvedValue(doc) } as unknown as DocumentosAccessService,
      alfrescoSync,
      auditoria as unknown as AuditoriaService,
      permisos,
    );

    // Consultor no puede aprobar
    await expect(
      flujo.ejecutarTransicion(
        doc.id,
        { estadoDestino: 'APROBADO', evidencia: 'Acta GPP-01' },
        consultor,
      ),
    ).rejects.toThrow(ForbiddenException);

    // Aprobador sí puede aprobar con evidencia
    const aprobado = await flujo.ejecutarTransicion(
      doc.id,
      { estadoDestino: 'APROBADO', evidencia: 'Acta GPP-01/2026' },
      aprobador,
    );
    expect(aprobado.estado).toBe('APROBADO');
    expect(alfresco.updateNode).toHaveBeenCalledWith(
      'alf-node-1',
      expect.objectContaining({ aspectNames: ['ende:fichaDocumental'] }),
    );
    expect(auditoria.registrar).toHaveBeenCalled();

    // 5. Búsqueda con expansión de sinónimos
    const busqueda = new DocumentosBusquedaService(
      {} as Repository<Documento>,
      alfresco,
      {} as DocumentosAccessService,
      {
        list: vi.fn().mockResolvedValue([
          {
            nombreNormalizado: 'Tubería de presión',
            sinonimos: ['penstock', 'tuberia forzada'],
          },
        ]),
      } as unknown as PalabrasClaveService,
    );
    const expanded = await busqueda.expandKeywordTerms('penstock');
    expect(expanded).toEqual(
      expect.arrayContaining(['penstock', 'Tubería de presión', 'tuberia forzada']),
    );
  });
});
