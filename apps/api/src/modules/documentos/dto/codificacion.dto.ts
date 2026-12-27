import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';

export class PreviewCodigoQueryDto {
  @ApiProperty({ example: 'PRY-001' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  proyectoCodigo: string;

  @ApiProperty({ example: 'ET04' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  etapaCodigo: string;

  @ApiProperty({ example: 'CIV' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  especialidadCodigo: string;

  @ApiProperty({ example: 'MEM' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  tipoDocumentalCodigo: string;
}

export interface PreviewCodigoResponse {
  codigoBase: string;
  revision: string;
  codigoCompleto: string;
  correlativo: string;
}

export class PreviewCodigoDinamicoDto {
  @ApiPropertyOptional({
    description:
      'Mapa de metadatos actuales del formulario (proyectoCodigo, etapaCodigo, especialidadCodigo, tipoDocumental y campos dinámicos)',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @IsObject()
  valores?: Record<string, unknown>;

  @ApiPropertyOptional({
    description:
      'ID de carpeta destino en Alfresco para resolver el esquema y correlativo por carpeta',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  folderId?: string;

  @ApiPropertyOptional({
    description: 'ID explícito de esquema de codificación (opcional)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  esquemaId?: string;
}

export interface SegmentoResueltoItem {
  orden: number;
  tipo: 'PREFIJO_FIJO' | 'METADATO' | 'GESTION' | 'CORRELATIVO' | 'REVISION';
  etiqueta: string;
  campoClave: string | null;
  valor: string;
  completo: boolean;
  obligatorio: boolean;
  usaEnCorrelativo: boolean;
}

export interface PreviewCodigoDinamicoResponse {
  esquemaId: string;
  esquemaNombre: string;
  correlativoPorCarpeta: boolean;
  separador: string;
  codigoBase: string;
  revision: string;
  codigoCompleto: string;
  correlativo: string;
  claveCorrelativo: string;
  segmentosResueltos: SegmentoResueltoItem[];
  faltantes: string[];
  listoParaGenerar: boolean;
}
