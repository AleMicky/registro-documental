import { afterEach, describe, expect, it, vi } from 'vitest';
import { MembershipCache } from './alfresco-membership.cache';

describe('MembershipCache', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('reutiliza la respuesta hasta que vence', async () => {
    vi.useFakeTimers();
    const cache = new MembershipCache(1000);
    const cargar = vi.fn().mockResolvedValue('x');

    await cache.obtener('k', cargar);
    await cache.obtener('k', cargar);
    expect(cargar).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1001);
    await cache.obtener('k', cargar);
    expect(cargar).toHaveBeenCalledTimes(2);
  });

  it('no conserva errores', async () => {
    const cache = new MembershipCache(1000);
    const cargar = vi
      .fn()
      .mockRejectedValueOnce(new Error('caído'))
      .mockResolvedValue('ok');

    await expect(cache.obtener('k', cargar)).rejects.toThrow('caído');
    await expect(cache.obtener('k', cargar)).resolves.toBe('ok');
  });

  it('se vacía al escribir sobre miembros, no al leer ni al subir archivos', async () => {
    const cache = new MembershipCache(1000);
    const cargar = vi.fn().mockResolvedValue('x');
    await cache.obtener('k', cargar);

    cache.invalidarSiEscribe('http://a/sites/legal/members', 'GET');
    cache.invalidarSiEscribe('http://a/nodes/1/children', 'POST');
    await cache.obtener('k', cargar);
    expect(cargar).toHaveBeenCalledTimes(1);

    cache.invalidarSiEscribe('http://a/sites/legal/members/ana', 'DELETE');
    await cache.obtener('k', cargar);
    expect(cargar).toHaveBeenCalledTimes(2);
  });
});
