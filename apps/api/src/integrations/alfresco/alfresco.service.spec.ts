import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AlfrescoService } from './alfresco.service';

function createMockConfig(overrides: Record<string, string> = {}): ConfigService {
  const values: Record<string, string> = {
    ALFRESCO_URL: 'http://localhost:8080',
    ALFRESCO_USERNAME: 'admin',
    ALFRESCO_PASSWORD: 'secret',
    ALFRESCO_ROOT_NODE_ID: '-root-',
    ALFRESCO_TIMEOUT_MS: '5000',
    ...overrides,
  };

  return {
    getOrThrow: vi.fn((key: string) => values[key as keyof typeof values] ?? 'admin'),
    get: vi.fn((key: string, defaultValue?: unknown) => {
      return key in values ? values[key] : defaultValue;
    }),
  } as unknown as ConfigService;
}

describe('AlfrescoService', () => {
  let service: AlfrescoService;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    service = new AlfrescoService(createMockConfig());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('checkHealth', () => {
    it('retorna status "up" cuando el probe -ready- responde 200', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            entry: { message: 'readyProbe: Success - Tested' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      const result = await service.checkHealth();

      expect(result).toEqual({
        status: 'up',
        url: 'http://localhost:8080',
        message: 'readyProbe: Success - Tested',
      });
      expect(fetchMock).toHaveBeenCalledWith(
        'http://localhost:8080/alfresco/api/-default-/public/alfresco/versions/1/probes/-ready-',
        expect.objectContaining({ method: 'GET' }),
      );
    });

    it('retorna status "down" cuando no hay conexión con Alfresco', async () => {
      fetchMock.mockRejectedValueOnce(new Error('ECONNREFUSED'));

      const result = await service.checkHealth();

      expect(result.status).toBe('down');
      expect(result.url).toBe('http://localhost:8080');
      expect(result.message).toContain('ECONNREFUSED');
    });
  });

  describe('getNode', () => {
    it('obtiene un nodo y envía encabezado Basic Auth', async () => {
      const mockNode = {
        id: 'node-123',
        name: 'contrato.pdf',
        nodeType: 'cm:content',
        isFolder: false,
        isFile: true,
      };

      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify({ entry: mockNode }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const result = await service.getNode('node-123');

      expect(result).toEqual(mockNode);
      const [calledUrl, calledInit] = fetchMock.mock.calls[0] as [
        string,
        RequestInit,
      ];
      expect(calledUrl).toBe(
        'http://localhost:8080/alfresco/api/-default-/public/alfresco/versions/1/nodes/node-123?include=path%2Cproperties',
      );
      const headers = new Headers(calledInit.headers);
      expect(headers.get('authorization')).toBe(
        `Basic ${Buffer.from('admin:secret').toString('base64')}`,
      );
    });

    it('lanza NotFoundException cuando Alfresco responde 404', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: { briefSummary: 'Entity not found' } }),
          { status: 404, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      await expect(service.getNode('inexistente')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('listChildren', () => {
    it('resuelve el alias "root" al rootNodeId configurado y pagina resultados', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            list: {
              pagination: {
                count: 1,
                hasMoreItems: false,
                totalItems: 1,
                skipCount: 0,
                maxItems: 20,
              },
              entries: [
                {
                  entry: {
                    id: 'folder-1',
                    name: 'Expedientes',
                    nodeType: 'cm:folder',
                    isFolder: true,
                    isFile: false,
                  },
                },
              ],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      const result = await service.listChildren('root', {
        skipCount: 0,
        maxItems: 20,
      });

      expect(result.items).toHaveLength(1);
      expect(result.items[0].name).toBe('Expedientes');
      expect(result.pagination.totalItems).toBe(1);

      const [calledUrl] = fetchMock.mock.calls[0] as [string];
      expect(calledUrl).toContain('/nodes/-root-/children');
      expect(calledUrl).toContain('maxItems=20');
    });
  });

  describe('createFolder', () => {
    it('crea una carpeta con cm:title y cm:description', async () => {
      const createdFolder = {
        id: 'folder-2026',
        name: 'EXP-2026-001',
        nodeType: 'cm:folder',
        isFolder: true,
        isFile: false,
      };

      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify({ entry: createdFolder }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const result = await service.createFolder({
        name: 'EXP-2026-001',
        relativePath: 'Expedientes/2026',
        title: 'Expediente 001',
        description: 'Carpeta de respaldo',
      });

      expect(result).toEqual(createdFolder);
      const [, calledInit] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(calledInit.method).toBe('POST');
      expect(JSON.parse(calledInit.body as string)).toEqual({
        name: 'EXP-2026-001',
        nodeType: 'cm:folder',
        relativePath: 'Expedientes/2026',
        properties: {
          'cm:title': 'Expediente 001',
          'cm:description': 'Carpeta de respaldo',
        },
      });
    });

    it('lanza ConflictException cuando ya existe una carpeta con el mismo nombre', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: { briefSummary: 'Duplicate child name' } }),
          { status: 409, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      await expect(
        service.createFolder({ name: 'EXP-2026-001' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('uploadDocument', () => {
    it('envía multipart/form-data con el archivo y metadatos', async () => {
      const uploadedNode = {
        id: 'doc-1',
        name: 'resolucion.pdf',
        nodeType: 'cm:content',
        isFolder: false,
        isFile: true,
      };

      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify({ entry: uploadedNode }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const result = await service.uploadDocument({
        buffer: Buffer.from('%PDF-1.4 contenido'),
        originalName: 'resolucion.pdf',
        mimeType: 'application/pdf',
        relativePath: 'Expedientes/2026',
        title: 'Resolución 01/2026',
        majorVersion: true,
      });

      expect(result).toEqual(uploadedNode);
      const [, calledInit] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(calledInit.body).toBeInstanceOf(FormData);
      const formData = calledInit.body as FormData;
      expect(formData.get('name')).toBe('resolucion.pdf');
      expect(formData.get('nodeType')).toBe('cm:content');
      expect(formData.get('relativePath')).toBe('Expedientes/2026');
      expect(formData.get('cm:title')).toBe('Resolución 01/2026');
      expect(formData.get('majorVersion')).toBe('true');
      expect(formData.get('filedata')).toBeInstanceOf(Blob);
    });
  });

  describe('downloadContent', () => {
    it('descarga el binario y extrae content-type y filename', async () => {
      const content = Buffer.from('contenido-pdf');
      fetchMock.mockResolvedValueOnce(
        new Response(content, {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': 'attachment; filename="resolucion.pdf"',
            'Content-Length': String(content.length),
          },
        }),
      );

      const result = await service.downloadContent('doc-1', true);

      expect(result.buffer.toString('utf-8')).toBe('contenido-pdf');
      expect(result.contentType).toBe('application/pdf');
      expect(result.fileName).toBe('resolucion.pdf');
      expect(result.contentLength).toBe(content.length);
    });
  });

  describe('searchNodes', () => {
    it('ejecuta una búsqueda AFTS contra Search API v1', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            list: {
              pagination: {
                count: 1,
                hasMoreItems: false,
                totalItems: 1,
                skipCount: 0,
                maxItems: 25,
              },
              entries: [
                {
                  entry: {
                    id: 'doc-1',
                    name: 'resolucion.pdf',
                    nodeType: 'cm:content',
                    isFolder: false,
                    isFile: true,
                  },
                },
              ],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      const result = await service.searchNodes({ query: 'resolucion' });

      expect(result.items).toHaveLength(1);
      const [calledUrl, calledInit] = fetchMock.mock.calls[0] as [
        string,
        RequestInit,
      ];
      expect(calledUrl).toBe(
        'http://localhost:8080/alfresco/api/-default-/public/search/versions/1/search',
      );
      expect(JSON.parse(calledInit.body as string)).toEqual({
        query: { query: 'resolucion', language: 'afts' },
        include: ['path', 'properties'],
        paging: { skipCount: 0, maxItems: 25 },
      });
    });
  });

  describe('manejo de errores de red', () => {
    it('lanza ServiceUnavailableException si fetch falla por red o timeout', async () => {
      fetchMock.mockRejectedValueOnce(new Error('fetch failed'));

      await expect(service.getNode('node-1')).rejects.toThrow(
        ServiceUnavailableException,
      );
    });
  });

  describe('listUserSites', () => {
    it('lista los sitios de la cuenta con su rol y documentLibraryId', async () => {
      fetchMock
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              list: {
                pagination: {
                  count: 1,
                  hasMoreItems: false,
                  skipCount: 0,
                  maxItems: 100,
                },
                entries: [
                  {
                    entry: {
                      id: 'legal',
                      role: 'SiteCollaborator',
                      site: {
                        id: 'legal',
                        title: 'Gerencia Legal',
                        visibility: 'PRIVATE',
                      },
                    },
                  },
                ],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              entry: { id: 'doclib-legal-1', folderId: 'documentLibrary' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );

      const sites = await service.listUserSites('alejandro.mamani');

      expect(sites).toEqual([
        {
          id: 'legal',
          guid: undefined,
          title: 'Gerencia Legal',
          description: undefined,
          visibility: 'PRIVATE',
          role: 'SiteCollaborator',
          documentLibraryId: 'doclib-legal-1',
        },
      ]);
    });

    it('retorna arreglo vacío si el usuario no existe en Alfresco (404)', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: { briefSummary: 'Person not found' } }),
          { status: 404, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      const sites = await service.listUserSites('desconocido');
      expect(sites).toEqual([]);
    });

    it('aprovisiona automáticamente el usuario de Keycloak en Alfresco si no existe', async () => {
      fetchMock
        // GET /people/nuevo.usuario -> 404
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({ error: { briefSummary: 'Person not found' } }),
            { status: 404, headers: { 'Content-Type': 'application/json' } },
          ),
        )
        // POST /people -> 201
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({ entry: { id: 'nuevo.usuario' } }),
            { status: 201, headers: { 'Content-Type': 'application/json' } },
          ),
        )
        // GET /people/nuevo.usuario/sites -> lista vacía
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              list: {
                pagination: {
                  count: 0,
                  hasMoreItems: false,
                  skipCount: 0,
                  maxItems: 100,
                },
                entries: [],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );

      const sites = await service.listUserSites({
        username: 'nuevo.usuario',
        name: 'Alejandro Mamani',
        email: 'alejandro.mamani@endeandina.bo',
      });

      expect(sites).toEqual([]);
      const [postUrl, postInit] = fetchMock.mock.calls[1] as [
        string,
        RequestInit,
      ];
      expect(postUrl).toContain('/people');
      expect(postInit.method).toBe('POST');
      const body = JSON.parse(postInit.body as string) as Record<
        string,
        unknown
      >;
      expect(body.id).toBe('nuevo.usuario');
      expect(body.firstName).toBe('Alejandro');
      expect(body.lastName).toBe('Mamani');
      expect(body.email).toBe('alejandro.mamani@endeandina.bo');
      expect(typeof body.password).toBe('string');
      expect((body.password as string).length).toBeGreaterThanOrEqual(20);
    });
  });

  describe('checkUserFolderPermissions', () => {
    it('permite carga cuando la cuenta tiene grupo con permiso SiteCollaborator en la carpeta', async () => {
      fetchMock
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              entry: {
                id: 'folder-10',
                name: 'Resoluciones',
                nodeType: 'cm:folder',
                isFolder: true,
                isFile: false,
                path: { name: '/Company Home/Sites/legal/documentLibrary' },
                permissions: {
                  isInheritanceEnabled: true,
                  inherited: [
                    {
                      authorityId: 'GROUP_site_legal_SiteCollaborator',
                      name: 'SiteCollaborator',
                      accessStatus: 'ALLOWED',
                    },
                  ],
                  locallySet: [],
                },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              list: {
                pagination: {
                  count: 1,
                  hasMoreItems: false,
                  skipCount: 0,
                  maxItems: 200,
                },
                entries: [
                  { entry: { id: 'GROUP_site_legal_SiteCollaborator' } },
                ],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              entry: {
                id: 'legal',
                role: 'SiteCollaborator',
                site: { id: 'legal', title: 'Legal', visibility: 'PRIVATE' },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );

      const result = await service.checkUserFolderPermissions(
        'folder-10',
        'alejandro.mamani',
        'legal',
      );

      expect(result.canUpload).toBe(true);
      expect(result.siteId).toBe('legal');
      expect(result.siteRole).toBe('SiteCollaborator');
    });

    it('deniega carga cuando la cuenta solo tiene rol SiteConsumer', async () => {
      fetchMock
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              entry: {
                id: 'folder-10',
                name: 'Resoluciones',
                nodeType: 'cm:folder',
                isFolder: true,
                isFile: false,
                path: { name: '/Company Home/Sites/legal/documentLibrary' },
                permissions: {
                  isInheritanceEnabled: true,
                  inherited: [
                    {
                      authorityId: 'GROUP_site_legal_SiteConsumer',
                      name: 'SiteConsumer',
                      accessStatus: 'ALLOWED',
                    },
                  ],
                  locallySet: [],
                },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              list: {
                pagination: {
                  count: 1,
                  hasMoreItems: false,
                  skipCount: 0,
                  maxItems: 200,
                },
                entries: [{ entry: { id: 'GROUP_site_legal_SiteConsumer' } }],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              entry: {
                id: 'legal',
                role: 'SiteConsumer',
                site: { id: 'legal', title: 'Legal', visibility: 'PRIVATE' },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );

      const result = await service.checkUserFolderPermissions(
        'folder-10',
        'lector.usuario',
        'legal',
      );

      expect(result.canUpload).toBe(false);
      expect(result.siteRole).toBe('SiteConsumer');
    });
  });

  describe('buildShareDocumentUrl', () => {
    it('construye la URL de Alfresco Share con y sin siteId', () => {
      expect(service.buildShareDocumentUrl('node-abc', 'legal')).toBe(
        'http://localhost:8080/share/page/site/legal/document-details?nodeRef=workspace://SpacesStore/node-abc',
      );
      expect(service.buildShareDocumentUrl('node-abc')).toBe(
        'http://localhost:8080/share/page/document-details?nodeRef=workspace://SpacesStore/node-abc',
      );
    });
  });

  describe('sincronización de usuarios y grupos en Alfresco', () => {
    it('lista todos los usuarios paginando mientras hasMoreItems sea true', async () => {
      fetchMock
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              list: {
                pagination: {
                  count: 1,
                  hasMoreItems: true,
                  skipCount: 0,
                  maxItems: 1,
                },
                entries: [
                  {
                    entry: {
                      id: 'juan.perez',
                      firstName: 'Juan',
                      lastName: 'Pérez',
                      email: 'juan@endeandina.bo',
                      enabled: true,
                    },
                  },
                ],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              list: {
                pagination: {
                  count: 1,
                  hasMoreItems: false,
                  skipCount: 1,
                  maxItems: 1,
                },
                entries: [
                  {
                    entry: {
                      id: 'maria.lopez',
                      firstName: 'María',
                      lastName: 'López',
                      email: 'maria@endeandina.bo',
                      enabled: true,
                    },
                  },
                ],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );

      const people = await service.listAllPeople(1);
      expect(people).toHaveLength(2);
      expect(people.map((p) => p.id)).toEqual(['juan.perez', 'maria.lopez']);
    });

    it('actualiza un usuario existente con PUT /people/:id', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            entry: {
              id: 'juan.perez',
              firstName: 'Juan Carlos',
              lastName: 'Pérez',
              email: 'jc@endeandina.bo',
              enabled: true,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      const result = await service.updateUser('juan.perez', {
        firstName: 'Juan Carlos',
        lastName: 'Pérez',
        email: 'jc@endeandina.bo',
        enabled: true,
      });

      expect(result).toEqual({
        personId: 'juan.perez',
        updated: true,
        created: false,
      });
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toContain('/people/juan.perez');
      expect(init.method).toBe('PUT');
    });

    it('deshabilita un usuario en Alfresco (baja) sin crear si no existe', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: { briefSummary: 'Not found' } }),
          { status: 404, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      const result = await service.deactivateUser('inexistente');
      expect(result).toEqual({
        personId: 'inexistente',
        deactivated: false,
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('normaliza nombres de grupos al formato GROUP_ de Alfresco', () => {
      expect(service.toAlfrescoGroupId('Gerencia Legal')).toBe(
        'GROUP_GERENCIA_LEGAL',
      );
      expect(service.toAlfrescoGroupId('Dirección Técnica')).toBe(
        'GROUP_DIRECCION_TECNICA',
      );
      expect(service.toAlfrescoGroupId('GROUP_custom_Area')).toBe(
        'GROUP_custom_Area',
      );
    });

    it('crea grupo y vincula subgrupo al grupo padre cuando no existe', async () => {
      fetchMock
        // GET /groups/GROUP_CONTRATOS -> 404
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ error: { briefSummary: '404' } }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
        // POST /groups -> 201
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              entry: { id: 'GROUP_CONTRATOS', displayName: 'Contratos' },
            }),
            { status: 201, headers: { 'Content-Type': 'application/json' } },
          ),
        )
        // POST /groups/GROUP_GERENCIA_LEGAL/members -> 201
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              entry: { id: 'GROUP_CONTRATOS', memberType: 'GROUP' },
            }),
            { status: 201, headers: { 'Content-Type': 'application/json' } },
          ),
        );

      const result = await service.ensureGroupExists({
        displayName: 'Contratos',
        parentGroupId: 'GROUP_GERENCIA_LEGAL',
      });

      expect(result).toEqual({
        id: 'GROUP_CONTRATOS',
        displayName: 'Contratos',
        created: true,
      });
      const [memberUrl, memberInit] = fetchMock.mock.calls[2] as [
        string,
        RequestInit,
      ];
      expect(memberUrl).toContain('/groups/GROUP_GERENCIA_LEGAL/members');
      expect(JSON.parse(memberInit.body as string)).toEqual({
        id: 'GROUP_CONTRATOS',
        memberType: 'GROUP',
      });
    });

    it('ignora 404 al eliminar grupo o remover miembro de grupo', async () => {
      fetchMock
        .mockResolvedValueOnce(new Response(null, { status: 404 }))
        .mockResolvedValueOnce(new Response(null, { status: 404 }));

      await expect(service.deleteGroup('GROUP_OLD')).resolves.toBeUndefined();
      await expect(
        service.removeGroupMember('GROUP_OLD', 'juan.perez'),
      ).resolves.toBeUndefined();
    });
  });

  describe('administración de sitios, ACL, papelera y verificación de permisos', () => {
    it('crea un sitio y resuelve su documentLibraryId', async () => {
      fetchMock
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              entry: {
                id: 'gerencia-legal',
                title: 'Gerencia Legal',
                visibility: 'PRIVATE',
              },
            }),
            { status: 201, headers: { 'Content-Type': 'application/json' } },
          ),
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              entry: { id: 'doclib-legal-1', folderId: 'documentLibrary' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );

      const site = await service.createSite({
        id: 'gerencia-legal',
        title: 'Gerencia Legal',
        visibility: 'PRIVATE',
      });

      expect(site.id).toBe('gerencia-legal');
      expect(site.documentLibraryId).toBe('doclib-legal-1');
    });

    it('actualiza herencia y permisos locales ACL de un nodo', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            entry: {
              id: 'folder-conf',
              name: 'Confidencial',
              nodeType: 'cm:folder',
              isFolder: true,
              isFile: false,
              path: { name: '/Company Home/Sites/legal/documentLibrary' },
              permissions: {
                isInheritanceEnabled: false,
                inherited: [],
                locallySet: [
                  {
                    authorityId: 'GROUP_DIRECTORIO',
                    name: 'Coordinator',
                    accessStatus: 'ALLOWED',
                  },
                ],
                settable: ['Coordinator', 'Collaborator', 'Consumer'],
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      const updated = await service.updateNodePermissions('folder-conf', {
        isInheritanceEnabled: false,
        locallySet: [
          {
            authorityId: 'GROUP_DIRECTORIO',
            name: 'Coordinator',
            accessStatus: 'ALLOWED',
          },
        ],
      });

      expect(updated.isInheritanceEnabled).toBe(false);
      expect(updated.locallySet[0].authorityId).toBe('GROUP_DIRECTORIO');
      const [calledUrl, calledInit] = fetchMock.mock.calls[0] as [
        string,
        RequestInit,
      ];
      expect(calledUrl).toContain('/nodes/folder-conf');
      expect(calledInit.method).toBe('PUT');
    });

    it('respeta herencia rota en checkUserNodePermissions y bloquea con ForbiddenException', async () => {
      fetchMock
        // GET /nodes/folder-secret
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              entry: {
                id: 'folder-secret',
                name: 'Reservados',
                nodeType: 'cm:folder',
                isFolder: true,
                isFile: false,
                path: { name: '/Company Home/Sites/legal/documentLibrary' },
                permissions: {
                  isInheritanceEnabled: false,
                  inherited: [
                    {
                      authorityId: 'GROUP_GERENCIA_LEGAL',
                      name: 'Collaborator',
                      accessStatus: 'ALLOWED',
                    },
                  ],
                  locallySet: [
                    {
                      authorityId: 'GROUP_DIRECTORIO',
                      name: 'Coordinator',
                      accessStatus: 'ALLOWED',
                    },
                  ],
                },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
        // GET /people/ana.silva/groups
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              list: {
                pagination: { count: 1, hasMoreItems: false, skipCount: 0, maxItems: 200 },
                entries: [{ entry: { id: 'GROUP_GERENCIA_LEGAL' } }],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
        // GET /people/ana.silva/sites/legal
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              entry: { id: 'legal', role: 'SiteCollaborator' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );

      await expect(
        service.assertUserNodePermission(
          'folder-secret',
          { username: 'ana.silva', roles: ['registro_operador'] },
          'read',
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('lista y restaura nodos de la papelera de Alfresco', async () => {
      fetchMock
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              list: {
                pagination: { count: 1, hasMoreItems: false, skipCount: 0, maxItems: 50 },
                entries: [
                  {
                    entry: {
                      id: 'del-1',
                      name: 'contrato-antiguo.pdf',
                      nodeType: 'cm:content',
                      isFolder: false,
                      isFile: true,
                    },
                  },
                ],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              entry: {
                id: 'del-1',
                name: 'contrato-antiguo.pdf',
                nodeType: 'cm:content',
                isFolder: false,
                isFile: true,
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );

      const trash = await service.listDeletedNodes();
      expect(trash.items).toHaveLength(1);
      expect(trash.items[0].id).toBe('del-1');

      const restored = await service.restoreDeletedNode('del-1');
      expect(restored.id).toBe('del-1');
    });
  });
});
