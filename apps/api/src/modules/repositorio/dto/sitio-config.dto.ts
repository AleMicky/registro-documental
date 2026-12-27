import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpsertSitioConfigDto {
  @ApiPropertyOptional({
    description: 'UUID del esquema de codificación asignado al sitio',
    nullable: true,
  })
  @IsOptional()
  @IsUUID()
  esquemaCodificacionId?: string | null;

  @ApiPropertyOptional({
    description: 'Activar notificaciones por correo para este sitio',
  })
  @IsOptional()
  @IsBoolean()
  notificacionesActivas?: boolean;

  @ApiPropertyOptional({
    description: 'Correo remitente o buzón responsable del sitio',
    maxLength: 180,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  correoRemitente?: string | null;

  @ApiPropertyOptional({
    description: 'Lista de correos destinatarios de alertas del sitio',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsEmail({}, { each: true })
  correosNotificacion?: string[];

  @ApiPropertyOptional({
    description: 'Enviar alertas de vencimiento de retención para el sitio',
  })
  @IsOptional()
  @IsBoolean()
  alertasRetencionActivas?: boolean;

  @ApiPropertyOptional({
    description: 'Días de anticipación para alertas de retención',
    minimum: 1,
    maximum: 365,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(365)
  diasAvisoRetencion?: number;

  @ApiPropertyOptional({
    description: 'Notificar al subir un documento nuevo al sitio',
  })
  @IsOptional()
  @IsBoolean()
  notificarSubida?: boolean;

  @ApiPropertyOptional({
    description: 'Notificar cuando un documento pasa a revisión',
  })
  @IsOptional()
  @IsBoolean()
  notificarRevision?: boolean;

  @ApiPropertyOptional({
    description: 'Notificar cuando un documento es aprobado o rechazado',
  })
  @IsOptional()
  @IsBoolean()
  notificarAprobacion?: boolean;
}
