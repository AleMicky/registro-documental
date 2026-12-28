import { text } from 'node:stream/consumers';
import { ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AlfrescoService } from './alfresco.service';

function createMockConfig(
  overrides: Record<string, string> = {},
): ConfigService {
  const values: Record<string, string> = {
    ALFRESCO_URL: 'http://localhost:8080',
    ALFRESCO_USERNAME: 'admin',
    ALFRESCO_PASSWORD: 'secret',
    ALFRESCO_ROOT_NODE_ID: '-root-',
    ALFRESCO_TIMEOUT_MS: '5000',
    ...overrides,
  };

  return {
    getOrThrow: vi.fn(
      (key: string) => values[key as keyof typeof values] ?? 'admin',
    ),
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

      expect(await text(result.stream)).toBe('contenido-pdf');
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
          new Response(JSON.stringify({ entry: { id: 'nuevo.usuario' } }), {
            status: 201,
            headers: { 'Content-Type': 'application/json' },
          }),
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
        email: 'alejandro.mamani@endecorani.bo',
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
      expect(body.email).toBe('alejandro.mamani@endecorani.bo');
      expect(typeof body.password).toBe('string');
      expect((body.password as string).length).toBeGreaterThanOrEqual(20);
    });
  });
});
