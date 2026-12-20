import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class ListGruposQueryDto {
  @ApiPropertyOptional({ description: 'Filtrar grupos por nombre' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}

export class CreateGrupoDto {
  @ApiProperty({ example: 'Gerencia Legal' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @ApiPropertyOptional({
    description: 'ID del grupo padre si se desea crear como subgrupo',
  })
  @IsOptional()
  @IsString()
  parentId?: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['registro_operador'],
    description: 'Roles del realm que heredarán los miembros del grupo',
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  roles?: string[];
}

export class UpdateGrupoDto {
  @ApiProperty({ example: 'Gerencia Legal y Normativa' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;
}

export class SyncGrupoRolesDto {
  @ApiProperty({
    type: [String],
    example: ['registro_operador'],
  })
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  roles: string[];
}

export class AddGrupoMiembrosDto {
  @ApiProperty({
    type: [String],
    description: 'Lista de IDs de usuarios de Keycloak a incorporar al grupo',
  })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsString({ each: true })
  userIds: string[];
}
