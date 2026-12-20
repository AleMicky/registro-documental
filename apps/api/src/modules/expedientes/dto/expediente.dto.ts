import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common';
import { ExpedienteEstado } from '../entities/expediente.entity';

export class CreateExpedienteDto {
  @ApiPropertyOptional({
    example: 'EXP-2026-0001',
    description:
      'Código del expediente. Si se omite y existe una serie correlativa activa para expedientes, se asigna automáticamente.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  codigo?: string;

  @ApiProperty({ example: 'Contratación de Servicios de Mantenimiento 2026' })
  @IsString()
  @IsNotEmpty({ message: 'El título del expediente es obligatorio.' })
  @MaxLength(255)
  titulo: string;

  @ApiPropertyOptional({
    example: 'Documentación técnica, legal y administrativa del proceso.',
  })
  @IsOptional()
  @IsString()
  descripcion?: string;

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
  @ApiPropertyOptional({ example: 'Contratación de Servicios 2026 (Actualizado)' })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'El título no puede estar vacío.' })
  @MaxLength(255)
  titulo?: string;

  @ApiPropertyOptional({ example: 'Descripción actualizada del expediente.' })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ enum: ExpedienteEstado })
  @IsOptional()
  @IsEnum(ExpedienteEstado)
  estado?: ExpedienteEstado;
}

export class ListExpedientesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Búsqueda por código o título',
    example: 'EXP-2026',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: ExpedienteEstado })
  @IsOptional()
  @IsEnum(ExpedienteEstado)
  estado?: ExpedienteEstado;
}
