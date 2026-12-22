import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class BusquedaAftsQueryDto {
  @ApiProperty({
    description: 'Consulta AFTS o término de búsqueda',
    example: 'cm:name:*contrato*',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  query: string;

  @ApiPropertyOptional({ description: 'Filtro opcional por tipo (ej. cm:content)' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  nodeType?: string;

  @ApiPropertyOptional({ description: 'Filtro opcional por aspecto (ej. ende:fichaDocumental)' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  aspect?: string;

  @ApiPropertyOptional({ description: 'Filtro opcional por siteId de Alfresco' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  siteId?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  skipCount?: number;

  @ApiPropertyOptional({ default: 25 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  maxItems?: number;
}
