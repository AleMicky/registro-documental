import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class ImportAlfrescoUsersDto {
  @ApiPropertyOptional({
    type: [String],
    example: ['juan.perez', 'maria.lopez'],
    description:
      'Lista opcional de usuarios de Alfresco a importar. Si se omite, se importan todos los usuarios pendientes no de sistema.',
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  usernames?: string[];

  @ApiProperty({
    example: 'Temporal2026!',
    description:
      'Contraseña inicial asignada en Keycloak a las cuentas importadas desde Alfresco',
  })
  @IsString()
  @MinLength(8, {
    message: 'La contraseña inicial debe tener al menos 8 caracteres.',
  })
  @MaxLength(128)
  defaultPassword: string;

  @ApiPropertyOptional({
    default: true,
    description:
      'Si es true, Keycloak exigirá cambiar la contraseña en el primer inicio de sesión',
  })
  @IsOptional()
  @IsBoolean()
  temporaryPassword?: boolean;

  @ApiPropertyOptional({
    type: [String],
    example: ['registro_consulta'],
    description: 'Roles del realm a asignar a los usuarios importados',
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  roles?: string[];

  @ApiPropertyOptional({
    default: true,
    description:
      'Si es true, importa los grupos organizacionales de Alfresco de cada usuario hacia Keycloak y los asigna',
  })
  @IsOptional()
  @IsBoolean()
  syncGroups?: boolean;

  @ApiPropertyOptional({
    default: false,
    description:
      'Si es true, incluye también usuarios deshabilitados de Alfresco (se crean deshabilitados en Keycloak)',
  })
  @IsOptional()
  @IsBoolean()
  includeDisabled?: boolean;
}
