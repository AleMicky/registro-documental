import type { Logger } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../../integrations/alfresco';
import { buscarTextoCompleto } from './busqueda-fulltext';

const consultar = async (isAdmin: boolean) => {
  const searchNodes = vi.fn().mockResolvedValue({ items: [] });
  await buscarTextoCompleto(
    {
      alfrescoService: { searchNodes } as unknown as AlfrescoService,
      logger: { warn: vi.fn() } as unknown as Logger,
    },
    'informe',
    isAdmin,
    [{ documentLibraryId: 'biblioteca-1' }],
  );
  return (searchNodes.mock.calls[0][0] as { query: string }).query;
};

describe('buscarTextoCompleto', () => {
  it('al administrador le busca solo en las bibliotecas de los sitios', async () => {
    const query = await consultar(true);
    expect(query).toContain('st:sites/*/cm:documentLibrary//*');
    expect(query).not.toContain('ANCESTOR');
  });

  it('al resto le busca solo en sus bibliotecas', async () => {
    const query = await consultar(false);
    expect(query).toContain("ANCESTOR:'workspace://SpacesStore/biblioteca-1'");
    expect(query).not.toContain('PATH:');
  });

  const conRespuestas = async (searchNodes: ReturnType<typeof vi.fn>) =>
    buscarTextoCompleto(
      {
        alfrescoService: {
          searchNodes,
          extractSiteIdFromPath: () => null,
          buildShareDocumentUrl: () => 'url',
        } as unknown as AlfrescoService,
        logger: { warn: vi.fn() } as unknown as Logger,
      },
      'informe "golpe de ariete"',
      true,
      [],
    );
  const pagina = (id: string, hasMoreItems: boolean) => ({
    items: [{ id, name: `${id}.pdf`, isFile: true }],
    pagination: { hasMoreItems },
  });

  it('exige cada palabra y recorre todas las páginas', async () => {
    const searchNodes = vi
      .fn()
      .mockResolvedValueOnce(pagina('a', true))
      .mockResolvedValueOnce(pagina('b', false));
    const res = await conRespuestas(searchNodes);

    expect(searchNodes.mock.calls[0][0].query).toMatch(
      /TEXT:'informe'.* AND \(TEXT:'golpe de ariete'/,
    );
    expect(searchNodes.mock.calls[1][0].skipCount).toBe(250);
    expect(res.alfrescoMatches.map((m) => m.id)).toEqual(['a', 'b']);
    expect(res).toMatchObject({ fullTextFallo: false, fullTextTruncado: false });
  });

  it('no cuenta como documentos los comentarios ni las miniaturas', async () => {
    const nodo = (id: string, nodeType: string) => ({
      id,
      name: id,
      nodeType,
      isFile: true,
    });
    const res = await conRespuestas(
      vi.fn().mockResolvedValue({
        items: [
          nodo('doc', 'cm:content'),
          nodo('comentario', 'fm:post'),
          nodo('miniatura', 'cm:thumbnail'),
        ],
      }),
    );
    expect(res.alfrescoMatches.map((m) => m.id)).toEqual(['doc']);
  });

  it('si Alfresco falla a medias conserva lo hallado y lo avisa', async () => {
    const searchNodes = vi
      .fn()
      .mockResolvedValueOnce(pagina('a', true))
      .mockRejectedValueOnce(new Error('caído'));
    const res = await conRespuestas(searchNodes);

    expect(res.alfrescoMatches.map((m) => m.id)).toEqual(['a']);
    expect(res.fullTextFallo).toBe(true);
  });
});
