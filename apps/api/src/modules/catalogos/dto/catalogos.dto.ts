import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  CorrelativoEntidad,
  CorrelativoReinicio,
} from '../entities/cat-correlativo-serie.entity';
import { MetadatoTipoDato } from '../entities/cat-metadato-campo.entity';
import { DisposicionFinal } from '../entities/cat-tipo-documental.entity';

export class ListCatalogoQueryDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  soloActivos?: boolean;
}

export class CreateAreaDto {
  @ApiProperty({ example: 'GER_LEGAL' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  @Matches(/^[a-zA-Z0-9_-]+$/, {
    message: 'El código solo puede contener letras, números, guiones y guiones bajos.',
  })
  codigo: string;

  @ApiProperty({ example: 'Gerencia Legal' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre: string;

  @ApiPropertyOptional({ example: 'GLEG' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  sigla?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999)
  orden?: number;
}

export class UpdateAreaDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  sigla?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999)
  orden?: number;
}

export class CreateTipoDocumentalDto {
  @ApiProperty({ example: 'CONTRATO' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  @Matches(/^[a-zA-Z0-9_-]+$/, {
    message: 'El código solo puede contener letras, números, guiones y guiones bajos.',
  })
  codigo: string;

  @ApiProperty({ example: 'Contrato' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nombre: string;

  @ApiPropertyOptional({ example: 'CON' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  @Matches(/^[a-zA-Z0-9_-]*$/, {
    message: 'El prefijo solo puede contener letras, números o guiones.',
  })
  prefijoCodigo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  plazoRetencionAnios?: number | null;

  @ApiPropertyOptional({ enum: DisposicionFinal })
  @IsOptional()
  @IsEnum(DisposicionFinal)
  disposicionFinal?: DisposicionFinal | null;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class UpdateTipoDocumentalDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  @Matches(/^[a-zA-Z0-9_-]*$/, {
    message: 'El prefijo solo puede contener letras, números o guiones.',
  })
  prefijoCodigo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  plazoRetencionAnios?: number | null;

  @ApiPropertyOptional({ enum: DisposicionFinal })
  @IsOptional()
  @IsEnum(DisposicionFinal)
  disposicionFinal?: DisposicionFinal | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class PlantillaPermissionDto {
  @ApiProperty({ example: 'GROUP_GERENCIA_LEGAL' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  authorityId: string;

  @ApiProperty({ example: 'Collaborator' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ enum: ['ALLOWED', 'DENIED'] })
  @IsIn(['ALLOWED', 'DENIED'])
  accessStatus: 'ALLOWED' | 'DENIED';
}

export class PlantillaCarpetaNodoDto {
  @ApiProperty({ example: '01_Antecedentes' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  breakInheritance?: boolean;

  @ApiPropertyOptional({ type: [PlantillaPermissionDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PlantillaPermissionDto)
  permissions?: PlantillaPermissionDto[];

  @ApiPropertyOptional({ type: () => [PlantillaCarpetaNodoDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PlantillaCarpetaNodoDto)
  children?: PlantillaCarpetaNodoDto[];
}

export class CreatePlantillaDto {
  @ApiProperty({ example: 'Expediente Estándar' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @ApiProperty({ type: [PlantillaCarpetaNodoDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PlantillaCarpetaNodoDto)
  estructura: PlantillaCarpetaNodoDto[];

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class UpdatePlantillaDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @ApiPropertyOptional({ type: [PlantillaCarpetaNodoDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PlantillaCarpetaNodoDto)
  estructura?: PlantillaCarpetaNodoDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class ApplyPlantillaDto {
  @ApiProperty({
    description: 'ID de la carpeta o biblioteca destino en Alfresco',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  targetFolderId: string;
}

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

export class PreviewCorrelativoQueryDto {
  @ApiPropertyOptional({
    enum: CorrelativoEntidad,
    default: CorrelativoEntidad.DOCUMENTO,
  })
  @IsOptional()
  @IsEnum(CorrelativoEntidad)
  entidad?: CorrelativoEntidad;

  @ApiPropertyOptional({ example: 'RESOLUCION' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  tipoDocumental?: string;

  @ApiPropertyOptional({ example: 'Gerencia Legal' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  area?: string;
}

export class CreateCorrelativoSerieDto {
  @ApiProperty({ example: 'Resoluciones Institucionales' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre de la serie es obligatorio.' })
  @MaxLength(120)
  nombre: string;

  @ApiProperty({
    enum: CorrelativoEntidad,
    default: CorrelativoEntidad.DOCUMENTO,
  })
  @IsEnum(CorrelativoEntidad)
  entidad: CorrelativoEntidad;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  tipoDocumentalId?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  areaId?: string | null;

  @ApiProperty({ example: 'RES' })
  @IsString()
  @IsNotEmpty({ message: 'El prefijo es obligatorio.' })
  @MaxLength(20)
  @Matches(/^[a-zA-Z0-9_-]+$/, {
    message: 'El prefijo solo puede contener letras, números o guiones.',
  })
  prefijo: string;

  @ApiProperty({ example: '{PREFIJO}-{ANIO}-{SEQ:4}' })
  @IsString()
  @IsNotEmpty({ message: 'El formato es obligatorio.' })
  @MaxLength(120)
  @Matches(/\{SEQ(?::[2-8])?\}/, {
    message:
      'El formato debe incluir el marcador de secuencia {SEQ} o {SEQ:4} (entre 2 y 8 dígitos).',
  })
  formato: string;

  @ApiPropertyOptional({
    enum: CorrelativoReinicio,
    default: CorrelativoReinicio.ANUAL,
  })
  @IsOptional()
  @IsEnum(CorrelativoReinicio)
  reinicio?: CorrelativoReinicio;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(9999999)
  numeroInicial?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  autoAsignar?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  permitirManual?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class UpdateCorrelativoSerieDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre?: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  tipoDocumentalId?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID('4')
  areaId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  @Matches(/^[a-zA-Z0-9_-]+$/, {
    message: 'El prefijo solo puede contener letras, números o guiones.',
  })
  prefijo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  @Matches(/\{SEQ(?::[2-8])?\}/, {
    message:
      'El formato debe incluir el marcador de secuencia {SEQ} o {SEQ:4} (entre 2 y 8 dígitos).',
  })
  formato?: string;

  @ApiPropertyOptional({ enum: CorrelativoReinicio })
  @IsOptional()
  @IsEnum(CorrelativoReinicio)
  reinicio?: CorrelativoReinicio;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(9999999)
  numeroInicial?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  autoAsignar?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  permitirManual?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class AjustarContadorCorrelativoDto {
  @ApiProperty({
    description:
      'Último número emitido para el período (el próximo documento recibirá ultimoNumero + 1)',
    example: 145,
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999999)
  ultimoNumero: number;

  @ApiPropertyOptional({
    description:
      'Año del período (solo para reinicio ANUAL; omitido usa el año actual)',
    example: 2026,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  periodo?: number;
}
