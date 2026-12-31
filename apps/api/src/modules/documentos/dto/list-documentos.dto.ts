import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../../common';

/** Columnas del listado por las que se puede ordenar. */
export const DOCUMENTOS_ORDEN_CAMPOS = [
  'titulo',
  'tipoDocumental',
  'estado',
  'creadoPor',
  'createdAt',
] as const;
export type DocumentosOrdenCampo = (typeof DOCUMENTOS_ORDEN_CAMPOS)[number];

export class ListDocumentosQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  expedienteId?: string;

  @ApiPropertyOptional({ example: 'RESOLUCION' })
  @IsOptional()
  @IsString()
  tipoDocumental?: string;

  @ApiPropertyOptional({
    description: 'Código de cat_estados_documentales',
    example: 'BORRADOR',
  })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  estado?: string;

  @ApiPropertyOptional({
    description: 'Búsqueda por código, título o nombre de archivo',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    enum: DOCUMENTOS_ORDEN_CAMPOS,
    description: 'Sin indicarlo, los registros más recientes van primero',
  })
  @IsOptional()
  @IsIn(DOCUMENTOS_ORDEN_CAMPOS)
  ordenarPor?: DocumentosOrdenCampo;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  direccion?: 'asc' | 'desc';
}

export class ListFolderDocumentosQueryDto {
  @ApiPropertyOptional({
    description: 'ID corto del sitio en Alfresco para construir enlaces a Share',
    example: 'biblioteca',
  })
  @IsOptional()
  @IsString()
  siteId?: string;
}
