import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MetadatoTipoDato } from '../entities/cat-metadato-campo.entity';

export class ListMetadatosCamposQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  tipoDocumentalId?: string;

  @ApiPropertyOptional({ example: 'CONTRATO' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  tipoDocumentalCodigo?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  soloActivos?: boolean;

  @ApiPropertyOptional({
    default: true,
    description:
      'Cuando se filtra por tipo documental, incluir también los campos globales',
  })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  incluirGlobales?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  soloFiltrables?: boolean;
}

export class CreateMetadatoCampoDto {
  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    description: 'UUID del tipo documental (null u omitido = campo global)',
  })
  @IsOptional()
  @IsUUID('4', { message: 'El ID de tipo documental debe ser un UUID válido.' })
  tipoDocumentalId?: string | null;

  @ApiProperty({ example: 'numero_contrato' })
  @IsString()
  @IsNotEmpty({ message: 'La clave interna del metadato es obligatoria.' })
  @MaxLength(64)
  @Matches(/^[a-z][a-z0-9_]*$/, {
    message:
      'La clave debe iniciar con letra minúscula y solo contener minúsculas, números y guion bajo (snake_case).',
  })
  clave: string;

  @ApiProperty({ example: 'N° de Contrato' })
  @IsString()
  @IsNotEmpty({ message: 'La etiqueta visible es obligatoria.' })
  @MaxLength(120)
  etiqueta: string;

  @ApiPropertyOptional({ example: 'Identificador oficial del contrato' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  descripcion?: string;

  @ApiProperty({ enum: MetadatoTipoDato, example: MetadatoTipoDato.TEXTO })
  @IsEnum(MetadatoTipoDato)
  tipoDato: MetadatoTipoDato;

  @ApiPropertyOptional({
    type: [String],
    example: ['Directorio', 'Gerencia General'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  opciones?: string[];

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  obligatorio?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  filtrable?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  visibleEnTabla?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999)
  orden?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class UpdateMetadatoCampoDto {
  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4', { message: 'El ID de tipo documental debe ser un UUID válido.' })
  tipoDocumentalId?: string | null;

  @ApiPropertyOptional({ example: 'N° de Contrato' })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'La etiqueta visible no puede estar vacía.' })
  @MaxLength(120)
  etiqueta?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  descripcion?: string;

  @ApiPropertyOptional({ enum: MetadatoTipoDato })
  @IsOptional()
  @IsEnum(MetadatoTipoDato)
  tipoDato?: MetadatoTipoDato;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  opciones?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  obligatorio?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  filtrable?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  visibleEnTabla?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999)
  orden?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
