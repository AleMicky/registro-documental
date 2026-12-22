import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class ListCatalogoQueryDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  soloActivos?: boolean;

  @ApiPropertyOptional({
    description:
      'ID de sitio Alfresco para listar registros propios del sitio + globales heredados',
    maxLength: 120,
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  siteId?: string;
}
