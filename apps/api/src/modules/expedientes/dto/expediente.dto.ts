import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common';
import { ExpedienteEstado } from '../entities/expediente.entity';

export class CreateExpedienteDto {
  @ApiPropertyOptional({
    example: 'PRY-001',
    description:
      'Código único del proyecto/expediente. Si se omite, se genera automáticamente el siguiente correlativo PRY-PPP.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  codigo?: string;

  @ApiProperty({ example: 'Construcción de infraestructura complementaria Central Corani' })
  @IsString()
  @IsNotEmpty({ message: 'El título del proyecto/expediente es obligatorio.' })
  @MaxLength(255)
  titulo: string;

  @ApiPropertyOptional({
    example: 'Documentación técnica, legal y administrativa del proyecto.',
  })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({
    example: 'Central Hidroeléctrica',
    description: 'Categoría o tipo de proyecto institucional.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  tipoProyecto?: string;

  @ApiPropertyOptional({
    example: 'GPP - Gerencia de Planificación y Proyectos',
    description: 'Gerencia o unidad organizacional responsable.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  responsableUnidad?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'ID de plantilla de carpetas (cat_plantillas_carpetas) a aplicar automáticamente al crear el proyecto.',
  })
  @IsOptional()
  @IsUUID('4')
  plantillaCarpetaId?: string;

  @ApiPropertyOptional({
    enum: ExpedienteEstado,
    default: ExpedienteEstado.BORRADOR,
  })
  @IsOptional()
  @IsEnum(ExpedienteEstado)
  estado?: ExpedienteEstado;

  @ApiPropertyOptional({
    description:
      'ID de carpeta padre en Alfresco (si se omite, se crea bajo Expedientes/<año> en el nodo raíz)',
  })
  @IsOptional()
  @IsString()
  parentFolderId?: string;
}

export class UpdateExpedienteDto {
  @ApiPropertyOptional({ example: 'Proyecto Ampliación Corani (Actualizado)' })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'El título no puede estar vacío.' })
  @MaxLength(255)
  titulo?: string;

  @ApiPropertyOptional({
    example: 'Actualización de denominación oficial según resolución.',
    description: 'Motivo del cambio de nombre oficial (para historial).',
  })
  @IsOptional()
  @IsString()
  motivoCambioNombre?: string;

  @ApiPropertyOptional({ example: 'Descripción actualizada del proyecto.' })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ example: 'Central Hidroeléctrica' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  tipoProyecto?: string;

  @ApiPropertyOptional({ example: 'GPP' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  responsableUnidad?: string;

  @ApiPropertyOptional({ enum: ExpedienteEstado })
  @IsOptional()
  @IsEnum(ExpedienteEstado)
  estado?: ExpedienteEstado;
}

export class RelacionarProyectoDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  proyectoRelacionadoId: string;

  @ApiPropertyOptional({ example: 'ANTECEDENTE' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  tipoRelacion?: string;

  @ApiPropertyOptional({ example: 'Estudio base utilizado para ampliación.' })
  @IsOptional()
  @IsString()
  descripcion?: string;
}

export class ListExpedientesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Búsqueda por código o título',
    example: 'PRY-001',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: ExpedienteEstado })
  @IsOptional()
  @IsEnum(ExpedienteEstado)
  estado?: ExpedienteEstado;
}
