import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'nombre.apellido@ende.bo' })
  @IsString()
  @IsNotEmpty({ message: 'El usuario o correo es obligatorio.' })
  username: string;

  @ApiProperty({ example: '********' })
  @IsString()
  @MinLength(1, { message: 'La contraseña es requerida.' })
  password: string;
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
