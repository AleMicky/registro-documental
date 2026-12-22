import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateAuditAppDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  isEnabled: boolean;
}

export class ListAuditEntriesQueryDto {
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
  @Max(100)
  maxItems?: number;

  @ApiPropertyOptional({ description: 'Cláusula where opcional de Alfresco' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  where?: string;
}
