import { ForbiddenException } from '@nestjs/common';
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
                pagination: {
                  count: 1,
                  hasMoreItems: false,
                  skipCount: 0,
                  maxItems: 200,
                },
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
                pagination: {
                  count: 1,
                  hasMoreItems: false,
                  skipCount: 0,
                  maxItems: 50,
                },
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
