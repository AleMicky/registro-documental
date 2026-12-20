import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common';

export class ListAuditoriaQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filtrar por nombre de usuario' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  usuario?: string;

  @ApiPropertyOptional({ description: 'Filtrar por código de acción' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  accion?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por tipo de recurso (DOCUMENTO, EXPEDIENTE, SITIO, ACL, etc.)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  recursoTipo?: string;

  @ApiPropertyOptional({ description: 'Fecha/hora inicial ISO 8601' })
  @IsOptional()
  @IsDateString()
  desde?: string;

  @ApiPropertyOptional({ description: 'Fecha/hora final ISO 8601' })
  @IsOptional()
  @IsDateString()
  hasta?: string;
}
