import { Column, Entity, Index } from 'typeorm';
import { AuditableEntity } from '../../../common';

@Entity({ name: 'repo_sitio_config' })
export class SitioConfig extends AuditableEntity {
  @Index({ unique: true })
  @Column({ name: 'site_id', type: 'varchar', length: 120, unique: true })
  siteId: string;

  @Column({
    name: 'document_library_node_id',
    type: 'varchar',
    length: 120,
    nullable: true,
  })
  documentLibraryNodeId: string | null;

  @Column({
    name: 'esquema_codificacion_id',
    type: 'uuid',
    nullable: true,
  })
  esquemaCodificacionId: string | null;

  @Column({
    name: 'correlativo_por_sitio',
    type: 'boolean',
    default: false,
  })
  correlativoPorSitio: boolean;

  @Column({
    name: 'prefijo_sitio',
    type: 'varchar',
    length: 40,
    nullable: true,
  })
  prefijoSitio: string | null;

  @Column({
    name: 'prefijo_revision_override',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  prefijoRevisionOverride: string | null;

  @Column({
    name: 'digitos_correlativo_override',
    type: 'int',
    nullable: true,
  })
  digitosCorrelativoOverride: number | null;

  @Column({
    name: 'parametros_override',
    type: 'jsonb',
    default: () => "'{}'::jsonb",
  })
  parametrosOverride: Record<string, string>;

  @Column({
    name: 'notificaciones_activas',
    type: 'boolean',
    default: false,
  })
  notificacionesActivas: boolean;

  @Column({
    name: 'correo_remitente',
    type: 'varchar',
    length: 180,
    nullable: true,
  })
  correoRemitente: string | null;

  @Column({
    name: 'correos_notificacion',
    type: 'jsonb',
    default: () => "'[]'::jsonb",
  })
  correosNotificacion: string[];

  @Column({
    name: 'alertas_retencion_activas',
    type: 'boolean',
    default: true,
  })
  alertasRetencionActivas: boolean;

  @Column({
    name: 'dias_aviso_retencion',
    type: 'int',
    default: 30,
  })
  diasAvisoRetencion: number;

  @Column({
    name: 'notificar_subida',
    type: 'boolean',
    default: false,
  })
  notificarSubida: boolean;

  @Column({
    name: 'notificar_revision',
    type: 'boolean',
    default: true,
  })
  notificarRevision: boolean;

  @Column({
    name: 'notificar_aprobacion',
    type: 'boolean',
    default: true,
  })
  notificarAprobacion: boolean;
}
