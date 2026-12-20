import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  PaginationQueryDto,
  TransformOptionalBoolean,
} from '../../../common';

export class ListUsuariosQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Búsqueda por usuario, nombre, apellido o correo',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por estado activo/inactivo del usuario',
  })
  @IsOptional()
  @TransformOptionalBoolean()
  @IsBoolean()
  enabled?: boolean;
}

export class CreateUsuarioDto {
  @ApiProperty({ example: 'juan.perez' })
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  @Matches(/^[a-zA-Z0-9._-]+$/, {
    message:
      'El nombre de usuario solo puede contener letras, números, puntos, guiones y guiones bajos.',
  })
  username: string;

  @ApiPropertyOptional({ example: 'juan.perez@endeandina.bo' })
  @IsOptional()
  @IsEmail({}, { message: 'El correo electrónico no tiene un formato válido.' })
  @MaxLength(150)
  email?: string;

  @ApiPropertyOptional({ example: 'Juan' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  firstName?: string;

  @ApiPropertyOptional({ example: 'Pérez' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  lastName?: string;

  @ApiProperty({ example: 'Temporal2026!' })
  @IsString()
  @MinLength(8, {
    message: 'La contraseña debe tener al menos 8 caracteres.',
  })
  @MaxLength(128)
  password: string;

  @ApiPropertyOptional({
    default: false,
    description: 'Si es true, Keycloak exigirá cambiar la contraseña al iniciar sesión',
  })
  @IsOptional()
  @IsBoolean()
  temporaryPassword?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({
    type: [String],
    example: ['registro_operador'],
    description: 'Nombres de roles del realm a asignar inicialmente',
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  roles?: string[];

  @ApiPropertyOptional({
    type: [String],
    description: 'IDs de grupos de Keycloak a asignar inicialmente',
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  groupIds?: string[];

  @ApiPropertyOptional({
    default: true,
    description:
      'Si es true, aprovisiona automáticamente la cuenta en Alfresco (no bloqueante)',
  })
  @IsOptional()
  @IsBoolean()
  syncAlfresco?: boolean;
}

export class UpdateUsuarioDto {
  @ApiPropertyOptional({ example: 'juan.perez@endeandina.bo' })
  @IsOptional()
  @IsEmail({}, { message: 'El correo electrónico no tiene un formato válido.' })
  @MaxLength(150)
  email?: string;

  @ApiPropertyOptional({ example: 'Juan' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  firstName?: string;

  @ApiPropertyOptional({ example: 'Pérez' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  lastName?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;
}

export class ResetPasswordDto {
  @ApiProperty({ example: 'NuevaClave2026!' })
  @IsString()
  @MinLength(8, {
    message: 'La contraseña debe tener al menos 8 caracteres.',
  })
  @MaxLength(128)
  password: string;

  @ApiPropertyOptional({
    default: false,
    description: 'Si es true, el usuario deberá actualizar la contraseña al ingresar',
  })
  @IsOptional()
  @IsBoolean()
  temporary?: boolean;
}

export class SyncUsuarioRolesDto {
  @ApiProperty({
    type: [String],
    example: ['registro_operador', 'registro_consulta'],
  })
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  roles: string[];
}

export class SyncUsuarioGruposDto {
  @ApiProperty({
    type: [String],
    description: 'Lista completa de IDs de grupos que debe tener el usuario',
  })
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  groupIds: string[];
}

export class ResetTwoFactorDto {
  @ApiPropertyOptional({
    default: false,
    description:
      'Si es true, agrega CONFIGURE_TOTP al usuario para exigirle volver a configurar su 2FA',
  })
  @IsOptional()
  @IsBoolean()
  requireSetup?: boolean;
}
