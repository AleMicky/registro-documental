import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../../common';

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
