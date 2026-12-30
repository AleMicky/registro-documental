import type { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { CatFormatoArchivo } from '../entities/cat-formato-archivo.entity';
import { FormatosArchivoService } from './formatos-archivo.service';

describe('FormatosArchivoService.validarArchivo', () => {
  const existsBy = vi.fn(({ extension }: { extension: string }) =>
    Promise.resolve(extension === 'PDF'),
  );
  const service = new FormatosArchivoService({
    existsBy,
  } as unknown as Repository<CatFormatoArchivo>);

  it('acepta un formato activo sin distinguir mayúsculas', async () => {
    await expect(service.validarArchivo('acta.v2.pdf')).resolves.toBeUndefined();
    expect(existsBy).toHaveBeenCalledWith({ extension: 'PDF', activo: true });
  });

  it.each(['virus.exe', 'acta.pdf.exe', 'sin-extension', '.pdf'])(
    'rechaza %s',
    async (nombre) => {
      await expect(service.validarArchivo(nombre)).rejects.toThrow(
        /no está habilitado|no tiene extensión/,
      );
    },
  );
});
