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
});
