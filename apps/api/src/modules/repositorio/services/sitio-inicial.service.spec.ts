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
  const formato = { crearPropio: vi.fn() };
  const auditoria = { registrar: vi.fn() };
  const service = new SitioInicialService(
    { getValor: vi.fn((clave: string) => valores[clave] ?? '') } as never,
    {
      list: vi
        .fn()
        .mockResolvedValue([{ id: 'esq-1', codigo: 'SIMPLE', activo: true }]),
    } as never,
    carpeta as never,
    formato as never,
    auditoria as never,
  );
  return { service, carpeta, formato, auditoria };
}

describe('SitioInicialService', () => {
  it('asigna solo los campos y el formato de código parametrizados', async () => {
    const { service, carpeta, formato } = crear({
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
    expect(formato.crearPropio).toHaveBeenCalledWith(
      'nuevo',
      { sub: 'admin', username: 'admin' },
      'esq-1',
    );
  });

  it('no cambia nada si no hay parámetros', async () => {
    const { service, carpeta, formato } = crear({});

    await service.inicializar(site as never, 'admin');

    expect(carpeta.upsertConfig).not.toHaveBeenCalled();
    expect(formato.crearPropio).not.toHaveBeenCalled();
  });

  it('deja constancia de los campos que el catálogo no tiene', async () => {
    const { service, carpeta, auditoria } = crear({
      SITIO_CAMPOS_INICIALES: 'descripcion,confidencialidad',
    });
    carpeta.upsertConfig.mockResolvedValueOnce({
      camposVisibles: ['descripcion'],
    });

    await service.inicializar(site as never, 'admin');

    expect(auditoria.registrar).toHaveBeenCalledWith(
      expect.objectContaining({
        accion: 'SITIO_CAMPOS_DESCARTADOS',
        detalle: { descartados: ['confidencialidad'] },
      }),
    );
  });
});
