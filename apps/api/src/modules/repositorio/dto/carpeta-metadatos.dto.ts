import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class UpdateCarpetaAlfrescoMetadatosDto {
  @ApiPropertyOptional({ description: 'Título de la carpeta (cm:title)' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional({
    description: 'Descripción de la carpeta (cm:description)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({
    description: 'Aspectos de Alfresco a aplicar al nodo carpeta',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(20)
  aspectNames?: string[];

  @ApiPropertyOptional({
    description:
      'Propiedades de Alfresco a actualizar en el nodo (ej. ende:expCodigo, ende:expEstado)',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @IsObject()
  properties?: Record<string, unknown>;
}

export class UpsertCarpetaMetadatosConfigDto {
  @ApiPropertyOptional({
    description:
      'Si true, las subcarpetas sin configuración propia heredan esta',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  heredarASubcarpetas?: boolean;

  @ApiPropertyOptional({ description: 'Código de tipo documental por defecto' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  defaultTipoDocumental?: string | null;

  @ApiPropertyOptional({ description: 'Código de especialidad por defecto' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  defaultEspecialidadCodigo?: string | null;

  @ApiPropertyOptional({ description: 'Código de etapa por defecto' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  defaultEtapaCodigo?: string | null;

  @ApiPropertyOptional({ description: 'Nivel de confidencialidad por defecto' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  defaultConfidencialidad?: string | null;

  @ApiPropertyOptional({ description: 'Estado documental por defecto' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  defaultEstado?: string | null;

  @ApiPropertyOptional({ description: 'Responsable/custodio por defecto' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  defaultResponsable?: string | null;

  @ApiPropertyOptional({
    description: 'Palabras clave por defecto',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(20)
  defaultPalabrasClave?: string[];

  @ApiPropertyOptional({
    description:
      'Claves de cat_campos_documento obligatorias para documentos de esta carpeta',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(30)
  camposObligatorios?: string[];

  @ApiPropertyOptional({
    description:
      'Claves de cat_campos_documento visibles en el formulario para esta carpeta (vacío = todos los activos)',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(30)
  camposVisibles?: string[];

  @ApiPropertyOptional({
    description: 'Mapa clave de campo -> valor por defecto',
    type: 'object',
    additionalProperties: true,
  })
  @IsOptional()
  @IsObject()
  valoresPorDefecto?: Record<string, unknown>;

  @ApiPropertyOptional({
    description:
      'UUID del esquema de codificación específico para esta carpeta (null = usar predeterminado global)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  esquemaCodificacionId?: string | null;
}
