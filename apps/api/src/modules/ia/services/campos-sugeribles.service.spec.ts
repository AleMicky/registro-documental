import { describe, expect, it, vi } from 'vitest';
import { CamposSugeriblesService } from './campos-sugeribles.service';

const campo = (clave: string, extra = {}) => ({
  id: `id-${clave}`,
  clave,
  etiqueta: clave,
  descripcion: null,
  tipoControl: 'TEXTO',
  catalogoFuente: null,
  siteId: null,
  visiblePorDefecto: true,
  ...extra,
});

function crear({ config = null as unknown, excluidos = '' } = {}) {
  const campos = vi.fn().mockResolvedValue([
    campo('titulo'),
    campo('codigo'),
    campo('oculto', { visiblePorDefecto: false }),
    campo('deOtroSitio', { siteId: 'otro' }),
    campo('tipoDocumental', {
      tipoControl: 'SELECT_CATALOGO',
      catalogoFuente: 'tipos-documentales',
    }),
    campo('etapaCodigo', { tipoControl: 'SELECCION' }),
    campo('sinOpciones', { tipoControl: 'SELECCION' }),
  ]);
  const service = new CamposSugeriblesService(
    {
      getNode: vi
        .fn()
        .mockResolvedValue({ path: { name: '/Company Home/Sites/obras/x' } }),
      extractSiteIdFromPath: (ruta?: string) =>
        /Sites\/([^/]+)/.exec(ruta ?? '')?.[1] ?? null,
    } as never,
    { getEffectiveConfig: vi.fn().mockResolvedValue(config) } as never,
    { list: campos } as never,
    {
      list: vi.fn().mockResolvedValue({
        opciones: [
          {
            campoId: 'id-etapaCodigo',
            codigo: 'ET01',
            valor: 'Diseño',
            padres: [],
          },
        ],
      }),
    } as never,
    {
      listTiposDocumentales: vi
        .fn()
        .mockResolvedValue([
          { codigo: 'INF', nombre: 'Informe', siteId: null },
        ]),
    } as never,
    { list: vi.fn() } as never,
    { getValor: vi.fn().mockResolvedValue(excluidos) } as never,
  );
  return { service, campos };
}

describe('CamposSugeriblesService', () => {
  it('sin carpeta usa los campos globales visibles, con sus opciones', async () => {
    const res = await crear({ excluidos: 'codigo, estado' }).service.listar();

    expect(res.map((c) => c.clave)).toEqual([
      'titulo',
      'tipoDocumental',
      'etapaCodigo',
    ]);
    expect(res[1].opciones).toEqual([
      { codigo: 'INF', nombre: 'Informe', padres: [] },
    ]);
    expect(res[2].opciones?.[0].nombre).toBe('Diseño');
  });

  it('con carpeta usa los campos de su configuración y su sitio', async () => {
    const { service, campos } = crear({
      config: {
        alfrescoPath: '/Company Home/Sites/obras/documentLibrary',
        camposVisibles: ['oculto'],
        camposObligatorios: ['etapaCodigo'],
      },
    });

    const res = await service.listar('carpeta');

    expect(campos).toHaveBeenCalledWith(true, 'DOCUMENTO', 'obras');
    expect(res.map((c) => c.clave)).toEqual([
      'titulo',
      'oculto',
      'etapaCodigo',
    ]);
  });
});
