import type { ParametrosRepositorioService } from '../../catalogos/services/parametros-repositorio.service';
import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { DataSource } from 'typeorm';
import { CodificacionService } from './codificacion.service';

const parametrosMock = {
  getRequerido: (clave: string) =>
    Promise.resolve(clave === 'INSTITUCION_PREFIJO' ? 'EC' : 'RV'),
  getNumero: (_clave: string, fallback: number) => Promise.resolve(fallback),
  getFormatoRevision: () =>
    Promise.resolve({ prefijo: 'RV', digitos: 2, inicial: 'RV00' }),
} as unknown as ParametrosRepositorioService;

describe('CodificacionService', () => {
  it('genera vista previa institucional EC-PRY-001-ET04-CIV-MEM-001-RV00', async () => {
    const dataSource = {
      query: vi.fn().mockResolvedValue([]),
    };
    const service = new CodificacionService(
      dataSource as unknown as DataSource,
      parametrosMock,
    );

    const result = await service.previewCodigo({
      proyectoCodigo: 'pry-001',
      etapaCodigo: 'et04',
      especialidadCodigo: 'civ',
      tipoDocumentalCodigo: 'mem',
    });

    expect(result.codigoBase).toBe('EC-PRY-001-ET04-CIV-MEM-001');
    expect(result.revision).toBe('RV00');
    expect(result.codigoCompleto).toBe('EC-PRY-001-ET04-CIV-MEM-001-RV00');
  });

  it('reserva correlativo atómicamente en transacción sin reutilizar', async () => {
    const manager = {
      query: vi
        .fn()
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([[{ ultimo_numero: 7 }], 1]),
    };
    const dataSource = {
      transaction: vi.fn(async (cb: (m: typeof manager) => Promise<number>) =>
        cb(manager),
      ),
    };
    const service = new CodificacionService(
      dataSource as unknown as DataSource,
      parametrosMock,
    );

    const result = await service.reservarCodigo({
      proyectoCodigo: 'PRY-001',
      etapaCodigo: 'ET04',
      especialidadCodigo: 'HID',
      tipoDocumentalCodigo: 'PLN',
    });

    expect(result.correlativo).toBe('007');
    expect(result.codigoCompleto).toBe('EC-PRY-001-ET04-HID-PLN-007-RV00');
  });

  it('rechaza espacios o caracteres inválidos en segmentos y revisiones inválidas', () => {
    const service = new CodificacionService();

    expect(() => service.normalizeSegment('CIV 01', 'especialidad')).toThrow(
      BadRequestException,
    );
    expect(() => service.validarRevision('R00', 'RV', 2)).toThrow(BadRequestException);
    expect(service.nextRevision('RV00', 'RV', 2)).toBe('RV01');
    expect(service.nextRevision('RV09', 'RV', 2)).toBe('RV10');
  });

  it('normaliza el nombre del archivo digital con código base y revisión', () => {
    const service = new CodificacionService();
    const fileName = service.normalizarNombreArchivo(
      'EC-PRY-001-ET04-CIV-MEM-001',
      'RV02',
      'Memoria Calculo Final.PDF',
    );

    expect(fileName).toBe('EC-PRY-001-ET04-CIV-MEM-001-RV02.pdf');
    expect(service.extractExtension('plano-tunel.dwg')).toBe('DWG');
  });
});
