import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { DataSource } from 'typeorm';
import type { EsquemaCodificacionService } from '../../catalogos/services/esquema-codificacion.service';
import { CodificacionDinamicaService } from './codificacion-dinamica.service';

const mockEsquema = {
  id: 'esq-1',
  codigo: 'ESTANDAR_INSTITUCIONAL',
  nombre: 'Estándar',
  separador: '-',
  digitosCorrelativo: 3,
  prefijoRevision: 'RV',
  digitosRevision: 2,
  segmentos: [
    {
      orden: 1,
      tipo: 'PREFIJO_FIJO',
      etiqueta: 'Institución',
      valorFijo: 'EC',
      usaEnCorrelativo: false,
      obligatorio: true,
    },
    {
      orden: 2,
      tipo: 'METADATO',
      etiqueta: 'Proyecto',
      campoClave: 'proyectoCodigo',
      usaEnCorrelativo: true,
      obligatorio: true,
    },
    {
      orden: 3,
      tipo: 'METADATO',
      etiqueta: 'Etapa',
      campoClave: 'etapaCodigo',
      usaEnCorrelativo: true,
      obligatorio: true,
    },
    {
      orden: 4,
      tipo: 'METADATO',
      etiqueta: 'Especialidad',
      campoClave: 'especialidadCodigo',
      usaEnCorrelativo: true,
      obligatorio: true,
    },
    {
      orden: 5,
      tipo: 'METADATO',
      etiqueta: 'Tipo documental',
      campoClave: 'tipoDocumental',
      usaEnCorrelativo: true,
      obligatorio: true,
    },
    {
      orden: 6,
      tipo: 'CORRELATIVO',
      etiqueta: 'Correlativo',
      usaEnCorrelativo: false,
      obligatorio: true,
    },
    {
      orden: 7,
      tipo: 'REVISION',
      etiqueta: 'Revisión',
      usaEnCorrelativo: false,
      obligatorio: true,
    },
  ],
};

describe('CodificacionDinamicaService', () => {
  it('previsualiza código completo cuando los metadatos requeridos están completos', async () => {
    const esquemaService = {
      getActivo: vi.fn().mockResolvedValue(mockEsquema),
    };
    const dataSource = {
      query: vi.fn().mockResolvedValue([{ ultimo_numero: 4 }]),
    };

    const service = new CodificacionDinamicaService(
      esquemaService as unknown as EsquemaCodificacionService,
      dataSource as unknown as DataSource,
    );

    const res = await service.previewDinamico({
      proyectoCodigo: 'PRY-001',
      etapaCodigo: 'ET04',
      especialidadCodigo: 'CIV',
      tipoDocumental: 'MEM',
    });

    expect(res.listoParaGenerar).toBe(true);
    expect(res.correlativo).toBe('005');
    expect(res.codigoBase).toBe('EC-PRY-001-ET04-CIV-MEM-005');
    expect(res.codigoCompleto).toBe('EC-PRY-001-ET04-CIV-MEM-005-RV00');
    expect(res.claveCorrelativo).toBe('PRY-001|ET04|CIV|MEM');
  });

  it('rechaza reservar si falta un metadato obligatorio', async () => {
    const esquemaService = {
      getActivo: vi.fn().mockResolvedValue(mockEsquema),
    };
    const service = new CodificacionDinamicaService(
      esquemaService as unknown as EsquemaCodificacionService,
    );

    await expect(
      service.reservarDinamico({ proyectoCodigo: 'PRY-001' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('incluye FOLDER:<id> en claveCorrelativo cuando correlativoPorCarpeta está activo', async () => {
    const esquemaService = {
      getActivo: vi.fn().mockResolvedValue({
        ...mockEsquema,
        correlativoPorCarpeta: true,
      }),
    };
    const dataSource = {
      query: vi.fn().mockResolvedValue([{ ultimo_numero: 0 }]),
    };

    const service = new CodificacionDinamicaService(
      esquemaService as unknown as EsquemaCodificacionService,
      dataSource as unknown as DataSource,
    );

    const res = await service.previewDinamico(
      {
        proyectoCodigo: 'PRY-001',
        etapaCodigo: 'ET04',
        especialidadCodigo: 'CIV',
        tipoDocumental: 'MEM',
      },
      { folderId: 'folder-abc' },
    );

    expect(res.correlativoPorCarpeta).toBe(true);
    expect(res.claveCorrelativo).toBe('FOLDER:folder-abc|PRY-001|ET04|CIV|MEM');
  });
});
