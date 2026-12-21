import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../../common';
import { DocumentoEstado } from '../entities/documento.entity';

export class ListDocumentosQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  expedienteId?: string;

  @ApiPropertyOptional({ example: 'RESOLUCION' })
  @IsOptional()
  @IsString()
  tipoDocumental?: string;

  @ApiPropertyOptional({ enum: DocumentoEstado })
  @IsOptional()
  @IsEnum(DocumentoEstado)
  estado?: DocumentoEstado;

  @ApiPropertyOptional({
    description: 'Búsqueda por código, título o nombre de archivo',
  })
  @IsOptional()
  @IsString()
  search?: string;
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
