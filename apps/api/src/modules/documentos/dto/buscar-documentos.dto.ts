import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import {
  DocumentoConfidencialidad,
  DocumentoEstado,
} from '../entities/documento.entity';

export class BuscarDocumentosQueryDto {
  @ApiPropertyOptional({
    description: 'Texto libre para búsqueda full-text / OCR en Alfresco y ficha',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  q?: string;

  @ApiPropertyOptional({ example: 'RESOLUCION' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  tipoDocumental?: string;

  @ApiPropertyOptional({ enum: DocumentoConfidencialidad })
  @IsOptional()
  @IsEnum(DocumentoConfidencialidad)
  confidencialidad?: DocumentoConfidencialidad;

  @ApiPropertyOptional({ enum: DocumentoEstado })
  @IsOptional()
  @IsEnum(DocumentoEstado)
  estado?: DocumentoEstado;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  expedienteId?: string;
}
