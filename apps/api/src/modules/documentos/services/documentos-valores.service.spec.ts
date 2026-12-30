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
    listUserSites: vi.fn().mockResolvedValue([{ id: 'obra', title: 'Obra' }]),
    listSites: vi.fn().mockResolvedValue({
      items: [
        { id: 'obra', title: 'Obra' },
        { id: 'obra-2', title: '' },
      ],
    }),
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

describe('DocumentosValoresService.listarSitios', () => {
  const obra = {
    id: 'obra',
    titulo: 'Obra',
    campos: ['titulo', 'tipoDocumental', 'fechaDocumento'],
  };

  it('devuelve solo los sitios del usuario con los campos de su formulario', async () => {
    expect(await crear(false).listarSitios(usuario)).toEqual([obra]);
  });

  it('devuelve todos los sitios al administrador, cada uno con los suyos', async () => {
    expect(await crear(true).listarSitios(usuario)).toEqual([
      obra,
      {
        id: 'obra-2',
        titulo: 'obra-2',
        campos: ['titulo', 'estado', 'fechaDocumento'],
      },
    ]);
  });
});
