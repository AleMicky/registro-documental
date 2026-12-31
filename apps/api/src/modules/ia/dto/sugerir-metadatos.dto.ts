import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class SugerirMetadatosDto {
  @ApiPropertyOptional({
    description: 'Expediente donde se subirá el documento',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID('4', { message: 'El ID de expediente debe ser un UUID válido.' })
  expedienteId?: string;

  @ApiPropertyOptional({
    description:
      'Carpeta de Alfresco donde se subirá (se ignora si se envía expedienteId)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  parentFolderId?: string;
}
