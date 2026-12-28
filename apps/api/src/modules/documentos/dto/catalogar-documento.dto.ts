import { ApiProperty, ApiPropertyOptional, OmitType } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { CreateDocumentoDto } from './create-documento.dto';

/** Mismos metadatos que al subir, sin lo que solo aplica a un archivo nuevo. */
export class CatalogarDocumentoDto extends OmitType(CreateDocumentoDto, [
  'revision',
  'nombreArchivo',
  'parentFolderId',
  'comment',
] as const) {
  @ApiProperty({
    description: 'ID del nodo ya existente en Alfresco',
    example: '8f2105b4-daaf-4874-9e8a-2152569d109b',
  })
  @IsString()
  @IsNotEmpty({ message: 'El ID del nodo en Alfresco es obligatorio.' })
  @MaxLength(128)
  alfrescoNodeId: string;
}

export class MoveDocumentoDto {
  @ApiPropertyOptional({
    description: 'UUID del expediente destino (si se mueve a un expediente)',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID('4', {
    message: 'El ID de expediente destino debe ser un UUID válido.',
  })
  expedienteId?: string;

  @ApiPropertyOptional({
    description:
      'ID de la carpeta destino en Alfresco (si no se envía expedienteId)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  targetFolderId?: string;
}
