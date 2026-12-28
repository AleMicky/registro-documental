import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { CreateCampoDocumentoDto } from './campos-documento.dto';

/** Tope técnico por petición: cada campo se sincroniza con Alfresco. */
export const MAX_CAMPOS_LOTE = 100;

export const MAX_OPCIONES_CAMPO = 500;

export class OpcionLoteDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  // La coma separa selecciones múltiples.
  @Matches(/^[^,|]+$/, { message: 'El código no puede contener "," ni "|".' })
  codigo: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  valor: string;
}

export class CreateCampoLoteDto extends CreateCampoDocumentoDto {
  @ApiPropertyOptional({ type: [OpcionLoteDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_OPCIONES_CAMPO)
  @ValidateNested({ each: true })
  @Type(() => OpcionLoteDto)
  opciones?: OpcionLoteDto[];
}

export class CreateCamposDocumentoLoteDto {
  @ApiProperty({ type: [CreateCampoLoteDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_CAMPOS_LOTE)
  @ValidateNested({ each: true })
  @Type(() => CreateCampoLoteDto)
  campos: CreateCampoLoteDto[];
}
