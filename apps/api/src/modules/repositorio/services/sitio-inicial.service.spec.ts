import { describe, expect, it, vi } from 'vitest';
import { SitioInicialService } from './sitio-inicial.service';

const site = {
  id: 'nuevo',
  title: 'Nuevo',
  visibility: 'PRIVATE',
  documentLibraryId: 'doclib',
};

function crear(valores: Record<string, string>) {
  const carpeta = { upsertConfig: vi.fn() };
  const sitio = { upsertConfig: vi.fn() };
  const service = new SitioInicialService(
    { getValor: vi.fn((clave: string) => valores[clave] ?? '') } as never,
    {
      list: vi
        .fn()
        .mockResolvedValue([{ id: 'esq-1', codigo: 'SIMPLE', activo: true }]),
    } as never,
    carpeta as never,
    sitio as never,
  );
  return { service, carpeta, sitio };
}

describe('SitioInicialService', () => {
  it('asigna solo los campos y el formato de código parametrizados', async () => {
    const { service, carpeta, sitio } = crear({
      SITIO_CAMPOS_INICIALES: 'descripcion',
      SITIO_ESQUEMA_INICIAL: 'SIMPLE',
    });

    await service.inicializar(site as never, 'admin');

    expect(carpeta.upsertConfig).toHaveBeenCalledWith(
      'doclib',
      {
        heredarASubcarpetas: true,
        camposVisibles: ['descripcion'],
        camposObligatorios: [],
      },
      { sub: 'admin', username: 'admin' },
    );
    expect(sitio.upsertConfig).toHaveBeenCalledWith(
      'nuevo',
      { esquemaCodificacionId: 'esq-1' },
      { sub: 'admin', username: 'admin' },
    );
  });

  it('no cambia nada si no hay parámetros', async () => {
    const { service, carpeta, sitio } = crear({});

    await service.inicializar(site as never, 'admin');

    expect(carpeta.upsertConfig).not.toHaveBeenCalled();
    expect(sitio.upsertConfig).not.toHaveBeenCalled();
  });
});
