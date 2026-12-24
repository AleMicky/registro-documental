import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class OpcionAtributoValorDto {
  @ApiProperty()
  @IsUUID()
  atributoId: string;

  @ApiProperty()
  @IsString()
  @MaxLength(255)
  valor: string;
}

export class SaveCampoOpcionDto {
  @ApiProperty()
  @IsUUID()
  campoId: string;

  @ApiPropertyOptional({ description: 'Vacío = opción global' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  siteId?: string | null;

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

  @ApiPropertyOptional({ type: [OpcionAtributoValorDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => OpcionAtributoValorDto)
  atributos?: OpcionAtributoValorDto[];

  @ApiPropertyOptional({
    type: [String],
    description: 'Opciones de otros campos que habilitan esta opción',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @IsUUID(undefined, { each: true })
  padres?: string[];
}

export class ListCampoOpcionesQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  siteId?: string;

  @ApiPropertyOptional({
    description: 'Incluye las opciones de todos los sitios',
  })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  todos?: boolean;
}

export class CreateCampoAtributoDto {
  @ApiProperty()
  @IsUUID()
  campoId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  etiqueta: string;

  @ApiProperty({ enum: ['TEXTO', 'NUMERO'] })
  @IsIn(['TEXTO', 'NUMERO'])
  tipo: 'TEXTO' | 'NUMERO';
}
