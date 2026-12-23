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
        new Response(JSON.stringify({ error: { briefSummary: 'Not found' } }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        }),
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
});
