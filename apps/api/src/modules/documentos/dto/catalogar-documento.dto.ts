import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { DocumentoConfidencialidad } from '../entities/documento.entity';
import { parseMetadatosInput } from './metadatos.transform';

export class CatalogarDocumentoDto {
  @ApiProperty({
    description: 'ID del nodo ya existente en Alfresco',
    example: '8f2105b4-daaf-4874-9e8a-2152569d109b',
  })
  @IsString()
  @IsNotEmpty({ message: 'El ID del nodo en Alfresco es obligatorio.' })
  @MaxLength(128)
  alfrescoNodeId: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4', { message: 'El ID de expediente debe ser un UUID válido.' })
  expedienteId?: string;

  @ApiPropertyOptional({ example: 'RES-2026-045' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  codigo?: string;

  @ApiProperty({ example: 'Resolución Administrativa N° 045/2026' })
  @IsString()
  @IsNotEmpty({ message: 'El título del documento es obligatorio.' })
  @MaxLength(255)
  titulo: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ example: 'RESOLUCION' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  tipoDocumental?: string;

  @ApiPropertyOptional({ example: 'Gerencia Legal' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  area?: string;

  @ApiPropertyOptional({ enum: DocumentoConfidencialidad })
  @IsOptional()
  @IsEnum(DocumentoConfidencialidad)
  confidencialidad?: DocumentoConfidencialidad;

  @ApiPropertyOptional({
    description: 'Metadatos dinámicos del documento',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @Transform(({ value }) => parseMetadatosInput(value))
  @IsObject({
    message: 'El campo "metadatos" debe ser un objeto JSON válido.',
  })
  metadatos?: Record<string, unknown>;
}

export class MoveDocumentoDto {
  @ApiPropertyOptional({
    description: 'UUID del expediente destino (si se mueve a un expediente)',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID('4', {
    message: 'El ID de expediente destino debe ser un UUID válido.',
  })
  expedienteId?: string;

  @ApiPropertyOptional({
    description:
      'ID de la carpeta destino en Alfresco (si no se envía expedienteId)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  targetFolderId?: string;
}
