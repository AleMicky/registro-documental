import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class EjecutarTransicionFlujoDto {
  @ApiProperty({ example: 'APROBADO' })
  @IsString()
  @IsNotEmpty({ message: 'El estado destino es obligatorio.' })
  @MaxLength(40)
  estadoDestino: string;

  @ApiPropertyOptional({
    example: 'Se revisó la memoria de cálculo y cumple criterios sísmicos.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  comentario?: string;

  @ApiPropertyOptional({
    example: 'Acta de aprobación GPP-014/2026',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  evidencia?: string;
}
