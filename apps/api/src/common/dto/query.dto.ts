import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { TransformOptionalBoolean } from '../transformers/boolean.transformer';

export class DeletePermanentQueryDto {
  @ApiPropertyOptional({
    default: false,
    description: 'true para eliminar permanentemente en Alfresco sin papelera',
  })
  @IsOptional()
  @TransformOptionalBoolean()
  @IsBoolean()
  permanent?: boolean;
}

export class DownloadAttachmentQueryDto {
  @ApiPropertyOptional({
    default: true,
    description: 'true para descarga (attachment), false para vista en línea',
  })
  @IsOptional()
  @TransformOptionalBoolean()
  @IsBoolean()
  attachment?: boolean;
}
