import type { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { CamposDocumentoService } from '../../catalogos/services/campos-documento.service';
import type { CarpetaMetadatosConfig } from '../../repositorio/entities/carpeta-metadatos-config.entity';
import { CarpetaMetadatosService } from '../../repositorio/services/carpeta-metadatos.service';
import type { Documento } from '../entities/documento.entity';
import type { DocumentosAccessService } from './documentos-access.service';
import { DocumentosValoresService } from './documentos-valores.service';

const usuario = { username: 'u', roles: [] } as never;

function crear(isAdmin: boolean) {
  const alfresco = {
    isAppAdmin: () => isAdmin,
    listUserSites: vi.fn().mockResolvedValue([{ id: 'obra' }]),
  } as unknown as AlfrescoService;
  const configs = [
    {
      alfrescoPath: '/Company Home/Sites/obra/documentLibrary',
      camposVisibles: ['tipoDocumental', 'inactivo'],
    },
    {
      alfrescoPath: '/Company Home/Sites/obra-2/documentLibrary',
      camposVisibles: ['estado'],
    },
  ];
  const claves = ['titulo', 'tipoDocumental', 'estado', 'etapa', 'fechaDocumento'];
  return new DocumentosValoresService(
    {} as Repository<Documento>,
    alfresco,
    { canReadReservada: () => true } as unknown as DocumentosAccessService,
    {
      list: vi.fn().mockResolvedValue(claves.map((clave) => ({ clave }))),
    } as unknown as CamposDocumentoService,
    new CarpetaMetadatosService(
      { find: vi.fn().mockResolvedValue(configs) } as unknown as Repository<CarpetaMetadatosConfig>,
      alfresco,
    ),
  );
}

describe('DocumentosValoresService.listarCampos', () => {
  it('devuelve solo los campos del formulario de los sitios del usuario', async () => {
    expect(await crear(false).listarCampos(usuario)).toEqual([
      'titulo',
      'tipoDocumental',
      'fechaDocumento',
    ]);
  });

  it('une los campos de todos los sitios para el administrador', async () => {
    expect(await crear(true).listarCampos(usuario)).toEqual([
      'titulo',
      'tipoDocumental',
      'estado',
      'fechaDocumento',
    ]);
  });
});
