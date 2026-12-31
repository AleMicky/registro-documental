import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class FragmentosBusquedaQueryDto {
  @ApiProperty({ description: 'Texto buscado' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  q: string;

  @ApiProperty({
    description: 'Nodos de la página de resultados, separados por comas',
  })
  @Matches(/^[\w-]{1,64}(,[\w-]{1,64}){0,99}$/, {
    message: 'La lista de documentos no es válida.',
  })
  nodos: string;
}
