import { describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../../integrations/alfresco';
import type { DocumentosAccessService } from './documentos-access.service';
import { DocumentosFragmentosService } from './documentos-fragmentos.service';

const nodo = (id: string) => ({
  id,
  search: {
    highlight: [
      {
        field: 'cm:content',
        snippets: ['el \uE000informe\uE001\n\n final', '<b>otra</b> parte'],
      },
    ],
  },
});

function crear({
  admin = false,
  searchNodes = vi.fn().mockResolvedValue({ items: [nodo('a'), nodo('b')] }),
} = {}) {
  const service = new DocumentosFragmentosService(
    {
      searchNodes,
      isAppAdmin: () => admin,
      assertUserNodePermission: vi.fn((id: string) =>
        id === 'b' ? Promise.reject(new Error('403')) : Promise.resolve(),
      ),
    } as unknown as AlfrescoService,
    {
      getNodosOcultos: vi.fn().mockResolvedValue(new Set(['secreto'])),
    } as unknown as DocumentosAccessService,
  );
  return { service, searchNodes };
}
const usuario = { username: 'u', roles: [] } as never;

describe('DocumentosFragmentosService', () => {
  it('no muestra contenido de lo que el usuario no puede abrir', async () => {
    const { service, searchNodes } = crear();

    const res = await service.listar('informe', ['a', 'b', 'secreto'], usuario);

    expect(searchNodes.mock.calls[0][0].query).not.toContain('secreto');
    expect(Object.keys(res)).toEqual(['a']);
    expect(res.a).toEqual([
      { texto: 'el ', resaltado: false },
      { texto: 'informe', resaltado: true },
      { texto: ' final … <b>otra</b> parte', resaltado: false },
    ]);
  });

  it('el administrador ve todos', async () => {
    const res = await crear({ admin: true }).service.listar(
      'informe',
      ['a', 'b'],
      usuario,
    );
    expect(Object.keys(res)).toEqual(['a', 'b']);
  });

  it('si Alfresco falla devuelve vacío en vez de un error', async () => {
    const searchNodes = vi.fn().mockRejectedValue(new Error('caído'));
    const { service } = crear({ searchNodes });
    expect(await service.listar('informe', ['a'], usuario)).toEqual({});
  });
});
