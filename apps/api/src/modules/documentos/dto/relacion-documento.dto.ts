import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class CrearRelacionDocumentoDto {
  @ApiProperty({ description: 'Documento relacionado' })
  @IsUUID()
  destinoId: string;

  @ApiProperty({ description: 'Tipo del catálogo de relaciones' })
  @IsUUID()
  tipoId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observacion?: string;
}
