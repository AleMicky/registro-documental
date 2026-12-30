import type { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { AlfrescoService } from '../../integrations/alfresco';
import { AutoriaNodosService } from './autoria-nodos.service';
import type { AuditoriaLog } from './entities/auditoria-log.entity';

const admin = { id: 'admin', displayName: 'Administrator' };
const nodo = (id: string, modifiedAt: string) => ({
  id,
  modifiedAt,
  modifiedByUser: admin,
});

function crear(filas: object[] | Error) {
  const getPerson = vi.fn((id: string) =>
    id === 'ana'
      ? Promise.resolve({ firstName: 'Ana', lastName: 'Rojas' })
      : Promise.reject(new Error('404')),
  );
  const query = vi.fn(() =>
    filas instanceof Error ? Promise.reject(filas) : Promise.resolve(filas),
  );
  return {
    getPerson,
    service: new AutoriaNodosService(
      { query } as unknown as Repository<AuditoriaLog>,
      { getPerson } as unknown as AlfrescoService,
    ),
  };
}

const autores = async (
  service: AutoriaNodosService,
  nodos: ReturnType<typeof nodo>[],
) =>
  (await service.conPersonaReal(nodos)).map((n) => n.modifiedByUser.displayName);

describe('AutoriaNodosService', () => {
  const fecha = new Date('2026-12-30T12:00:01Z');

  it('muestra a la persona, o su usuario si Alfresco no la conoce', async () => {
    const { service, getPerson } = crear([
      { nodo: 'a', usuario: 'ana', fecha },
      { nodo: 'b', usuario: 'luis.p', fecha },
    ]);
    const nodos = [
      nodo('a', '2026-12-30T12:00:00.000+0000'),
      nodo('b', '2026-12-30T12:00:00.000+0000'),
    ];
    expect(await autores(service, nodos)).toEqual(['Ana Rojas', 'luis.p']);
    await autores(service, nodos);
    expect(getPerson).toHaveBeenCalledTimes(2);
  });

  it('no atribuye cambios hechos después en Alfresco ni sin registro', async () => {
    const { service } = crear([{ nodo: 'a', usuario: 'ana', fecha }]);
    expect(
      await autores(service, [
        nodo('a', '2026-12-30T12:05:00Z'),
        nodo('sin-registro', '2026-12-30T12:00:00Z'),
      ]),
    ).toEqual(['Administrator', 'Administrator']);
  });

  it('si la auditoría falla, el listado sigue funcionando', async () => {
    const { service } = crear(new Error('sin conexión'));
    expect(await autores(service, [nodo('a', '2026-12-30T12:00:00Z')])).toEqual(
      ['Administrator'],
    );
  });
});
