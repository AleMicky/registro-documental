import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { TransformOptionalBoolean } from '../../../common';

export class ListRolesQueryDto {
  @ApiPropertyOptional({ description: 'Filtrar roles por nombre o descripción' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({
    default: false,
    description: 'Incluir roles internos del sistema Keycloak',
  })
  @IsOptional()
  @TransformOptionalBoolean()
  @IsBoolean()
  includeSystem?: boolean;
}

export class CreateRolDto {
  @ApiProperty({ example: 'registro_auditor' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Matches(/^[a-zA-Z0-9._-]+$/, {
    message:
      'El nombre del rol solo puede contener letras, números, puntos, guiones y guiones bajos.',
  })
  name: string;

  @ApiPropertyOptional({
    example: 'Permite auditar expedientes y consultar historial documental.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;
}

export class UpdateRolDto {
  @ApiPropertyOptional({
    example: 'Descripción actualizada del rol.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;
}
