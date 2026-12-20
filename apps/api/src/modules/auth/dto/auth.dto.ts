import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'nombre.apellido@ende.bo' })
  @IsString()
  @IsNotEmpty({ message: 'El usuario o correo es obligatorio.' })
  username: string;

  @ApiProperty({ example: '********' })
  @IsString()
  @MinLength(1, { message: 'La contraseña es requerida.' })
  password: string;

  @ApiPropertyOptional({
    example: '123456',
    description:
      'Código OTP de 6 a 8 dígitos generado por la aplicación autenticadora (2FA de Keycloak)',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{6,8}$/, {
    message: 'El código de verificación 2FA debe tener entre 6 y 8 dígitos.',
  })
  totp?: string;
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty({ message: 'El refresh token es obligatorio.' })
  refreshToken: string;
}

export class LogoutDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty({ message: 'El refresh token es obligatorio.' })
  refreshToken: string;
}
