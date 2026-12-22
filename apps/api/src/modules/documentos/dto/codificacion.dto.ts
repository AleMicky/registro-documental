import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class PreviewCodigoQueryDto {
  @ApiProperty({ example: 'PRY-001' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  proyectoCodigo: string;

  @ApiProperty({ example: 'ET04' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  etapaCodigo: string;

  @ApiProperty({ example: 'CIV' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  especialidadCodigo: string;

  @ApiProperty({ example: 'MEM' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  tipoDocumentalCodigo: string;
}

export interface PreviewCodigoResponse {
  codigoBase: string;
  revision: string;
  codigoCompleto: string;
  correlativo: string;
}
