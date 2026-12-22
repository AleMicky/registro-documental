import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateCmmModelDto {
  @ApiProperty({ example: 'endeExtras' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-zA-Z][a-zA-Z0-9_-]{1,63}$/, {
    message: 'El nombre del modelo debe ser alfanumérico sin espacios.',
  })
  name: string;

  @ApiProperty({ example: 'http://www.ende.bo/model/extras/1.0' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  namespaceUri: string;

  @ApiProperty({ example: 'endeext' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-z][a-z0-9]{1,20}$/, {
    message: 'El prefijo debe iniciar con letra minúscula y solo contener letras o números.',
  })
  namespacePrefix: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class UpdateCmmModelStatusDto {
  @ApiProperty({ enum: ['ACTIVE', 'DRAFT'] })
  @IsIn(['ACTIVE', 'DRAFT'])
  status: 'ACTIVE' | 'DRAFT';
}
