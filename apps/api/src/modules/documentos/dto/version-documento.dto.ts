import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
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

export class RestaurarVersionDto {
  @ApiProperty({ example: 'Se subió un archivo equivocado', maxLength: 500 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'Indique el motivo de la restauración.' })
  @MaxLength(500)
  motivo: string;
}
