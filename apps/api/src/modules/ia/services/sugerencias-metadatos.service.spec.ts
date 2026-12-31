import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { SugerenciasMetadatosService } from './sugerencias-metadatos.service';

const archivo = {
  originalname: 'informe.pdf',
  mimetype: 'application/pdf',
  size: 1,
  path: '/tmp/x',
};
const usuario = { username: 'u', roles: [] } as never;

function crear({
  habilitada = 'true',
  canUpload = true,
  texto = 'Año 2025',
} = {}) {
  const extraer = vi.fn().mockResolvedValue({ texto, ocr: true });
  const generarJson = vi
    .fn()
    .mockResolvedValue({ titulo: 'Informe', elaboro: 'Inventado' });
  const service = new SugerenciasMetadatosService(
    {
      checkUserFolderPermissions: vi
        .fn()
        .mockResolvedValue({ canUpload, reason: 'Sin permiso' }),
    } as never,
    {} as never,
    {
      listar: vi.fn().mockResolvedValue(
        ['titulo', 'elaboro'].map((clave) => ({
          clave,
          etiqueta: clave,
          descripcion: null,
          tipoControl: 'TEXTO',
        })),
      ),
    } as never,
    { extraer } as never,
    { generarJson } as never,
    {
      getRequerido: vi.fn().mockResolvedValue('modelo-x'),
      getNumero: vi.fn((_: string, defecto: number) =>
        Promise.resolve(defecto),
      ),
    } as never,
    { get: () => habilitada } as never,
  );
  return { service, extraer, generarJson };
}

describe('SugerenciasMetadatosService', () => {
  it('devuelve solo lo validado, con el modelo configurado', async () => {
    const { service, generarJson } = crear();

    await expect(service.sugerir(archivo, {}, usuario)).resolves.toEqual({
      valores: { titulo: 'Informe' },
      modelo: 'modelo-x',
      ocr: true,
      recortado: false,
    });
    expect(generarJson.mock.calls[0][0]).toMatchObject({
      modelo: 'modelo-x',
      esquema: { required: ['titulo', 'elaboro'] },
    });
  });

  it('desactivada, no lee el archivo', async () => {
    const { service, extraer } = crear({ habilitada: 'false' });
    await expect(service.sugerir(archivo, {}, usuario)).rejects.toThrow(
      'desactivada',
    );
    expect(extraer).not.toHaveBeenCalled();
  });

  it('exige permiso para subir a la carpeta', async () => {
    const { service, extraer } = crear({ canUpload: false });
    await expect(
      service.sugerir(archivo, { parentFolderId: 'c' }, usuario),
    ).rejects.toThrow(ForbiddenException);
    expect(extraer).not.toHaveBeenCalled();
  });

  it('sin texto legible no consulta a la IA', async () => {
    const { service, generarJson } = crear({ texto: '' });
    await expect(service.sugerir(archivo, {}, usuario)).rejects.toThrow(
      'texto legible',
    );
    expect(generarJson).not.toHaveBeenCalled();
  });
});
