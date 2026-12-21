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

export class CreateDocumentoDto {
  @ApiPropertyOptional({
    description: 'UUID del expediente al que pertenece el documento',
    format: 'uuid',
  })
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

  @ApiPropertyOptional({ example: 'Documento aprobado por gerencia general.' })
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
    description: 'Nombre personalizado para almacenar el archivo en Alfresco',
    example: 'resolucion-045-2026.pdf',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  nombreArchivo?: string;

  @ApiPropertyOptional({
    description:
      'ID de carpeta padre en Alfresco (se ignora si se envía expedienteId)',
  })
  @IsOptional()
  @IsString()
  parentFolderId?: string;

  @ApiPropertyOptional({
    description:
      'Ruta relativa en Alfresco (solo cuando no se envía expedienteId)',
    example: 'Documentos/2026/Resoluciones',
  })
  @IsOptional()
  @IsString()
  relativePath?: string;

  @ApiPropertyOptional({ example: 'Carga inicial del documento' })
  @IsOptional()
  @IsString()
  comment?: string;

  @ApiPropertyOptional({
    description:
      'Metadatos dinámicos parametrizables (objeto JSON o JSON serializado en multipart/form-data)',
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
