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
});
