import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import type {
  AlfrescoLockLifetime,
  AlfrescoLockType,
} from '../../../integrations/alfresco';

export class MoveOrCopyNodeDto {
  @ApiProperty({ description: 'ID de la carpeta destino en Alfresco' })
  @IsString()
  @IsNotEmpty()
  targetParentId: string;

  @ApiPropertyOptional({ description: 'Nuevo nombre opcional en destino' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;
}

export class LockNodeDto {
  @ApiPropertyOptional({
    enum: ['ALLOW_OWNER_CHANGES', 'FULL'],
    default: 'ALLOW_OWNER_CHANGES',
  })
  @IsOptional()
  @IsIn(['ALLOW_OWNER_CHANGES', 'FULL'])
  type?: AlfrescoLockType;

  @ApiPropertyOptional({
    enum: ['PERSISTENT', 'EPHEMERAL'],
    default: 'PERSISTENT',
  })
  @IsOptional()
  @IsIn(['PERSISTENT', 'EPHEMERAL'])
  lifetime?: AlfrescoLockLifetime;

  @ApiPropertyOptional({
    description: 'Segundos hasta expiración automática del bloqueo',
    example: 3600,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(31536000)
  timeToExpire?: number;
}

export class RevertVersionDto {
  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  majorVersion?: boolean;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  comment?: string;
}

export class CreateRenditionDto {
  @ApiProperty({ example: 'pdf', description: 'ID de rendición (pdf, doclib, imgpreview)' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  id: string;
}

export class CreateDownloadZipDto {
  @ApiProperty({ type: [String], description: 'Lista de IDs de nodos a incluir en el ZIP' })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  nodeIds: string[];
}
