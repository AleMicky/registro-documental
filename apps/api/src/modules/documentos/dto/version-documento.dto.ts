import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import { TransformOptionalBoolean } from '../../../common';

export class UploadNewVersionDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @TransformOptionalBoolean()
  @IsBoolean()
  majorVersion?: boolean;

  @ApiPropertyOptional({ example: 'Actualización con firma digital' })
  @IsOptional()
  @IsString()
  comment?: string;

  @ApiPropertyOptional({ example: 'resolucion-045-2026-firmada.pdf' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  nombreArchivo?: string;
}
