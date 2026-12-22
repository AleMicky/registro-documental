import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class ListPapeleraQueryDto {
  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  skipCount?: number;

  @ApiPropertyOptional({ default: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  maxItems?: number;
}

export class RestoreDeletedNodeDto {
  @ApiPropertyOptional({
    description: 'Carpeta destino opcional si la carpeta original fue eliminada',
  })
  @IsOptional()
  @IsString()
  targetParentId?: string;
}

export class BatchPapeleraDto {
  @ApiProperty({ type: [String], description: 'IDs de nodos eliminados' })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  nodeIds: string[];

  @ApiPropertyOptional({ description: 'Carpeta destino opcional para restauración' })
  @IsOptional()
  @IsString()
  targetParentId?: string;
}
