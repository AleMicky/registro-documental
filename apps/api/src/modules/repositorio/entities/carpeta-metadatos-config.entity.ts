import { Column, Entity, Index } from 'typeorm';
import { AuditableEntity } from '../../../common';

@Entity({ name: 'repo_carpeta_metadatos_config' })
export class CarpetaMetadatosConfig extends AuditableEntity {
  @Index({ unique: true })
  @Column({ name: 'alfresco_node_id', type: 'varchar', length: 120, unique: true })
  alfrescoNodeId: string;

  @Column({ name: 'alfresco_path', type: 'text', nullable: true })
  alfrescoPath: string | null;

  @Column({ name: 'nombre_carpeta', type: 'varchar', length: 255, nullable: true })
  nombreCarpeta: string | null;

  @Column({ name: 'heredar_a_subcarpetas', type: 'boolean', default: true })
  heredarASubcarpetas: boolean;

  @Column({
    name: 'default_tipo_documental',
    type: 'varchar',
    length: 80,
    nullable: true,
  })
  defaultTipoDocumental: string | null;

  @Column({
    name: 'default_especialidad_codigo',
    type: 'varchar',
    length: 40,
    nullable: true,
  })
  defaultEspecialidadCodigo: string | null;

  @Column({
    name: 'default_etapa_codigo',
    type: 'varchar',
    length: 40,
    nullable: true,
  })
  defaultEtapaCodigo: string | null;

  @Column({
    name: 'default_confidencialidad',
    type: 'varchar',
    length: 40,
    nullable: true,
  })
  defaultConfidencialidad: string | null;

  @Column({
    name: 'default_estado',
    type: 'varchar',
    length: 40,
    nullable: true,
  })
  defaultEstado: string | null;

  @Column({
    name: 'default_responsable',
    type: 'varchar',
    length: 160,
    nullable: true,
  })
  defaultResponsable: string | null;

  @Column({
    name: 'default_palabras_clave',
    type: 'jsonb',
    default: () => "'[]'::jsonb",
  })
  defaultPalabrasClave: string[];

  @Column({
    name: 'campos_obligatorios',
    type: 'jsonb',
    default: () => "'[]'::jsonb",
  })
  camposObligatorios: string[];

  @Column({
    name: 'campos_visibles',
    type: 'jsonb',
    default: () => "'[]'::jsonb",
  })
  camposVisibles: string[];

  @Column({
    name: 'valores_por_defecto',
    type: 'jsonb',
    default: () => "'{}'::jsonb",
  })
  valoresPorDefecto: Record<string, unknown>;

  @Column({
    name: 'esquema_codificacion_id',
    type: 'uuid',
    nullable: true,
  })
  esquemaCodificacionId: string | null;
}
