import {
  BeforeInsert,
  BeforeUpdate,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import {
  AuditableEntity,
  bigintToNumberTransformer,
  extensionDeArchivo,
} from '../../../common';
import { Expediente } from '../../expedientes/entities/expediente.entity';

export enum DocumentoConfidencialidad {
  PUBLICA = 'PUBLICA',
  INTERNA = 'INTERNA',
  CONFIDENCIAL = 'CONFIDENCIAL',
  RESERVADA = 'RESERVADA',
  PUBLICO = 'PUBLICO',
  INTERNO = 'INTERNO',
  RESTRINGIDO = 'RESTRINGIDO',
}

@Entity({ name: 'documentos' })
export class Documento extends AuditableEntity {
  @Column({ name: 'expediente_id', type: 'uuid', nullable: true })
  expedienteId: string | null;

  @ManyToOne(() => Expediente, (expediente) => expediente.documentos, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'expediente_id' })
  expediente: Expediente | null;

  @Column({ type: 'varchar', length: 80, unique: true, nullable: true })
  codigo: string | null;

  @Column({ name: 'codigo_base', type: 'varchar', length: 80, nullable: true })
  codigoBase: string | null;

  @Column({ type: 'varchar', length: 10, default: 'RV00' })
  revision: string;

  @Column({
    name: 'codigo_origen',
    type: 'varchar',
    length: 120,
    nullable: true,
  })
  codigoOrigen: string | null;

  @Column({ type: 'varchar', length: 255 })
  titulo: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @Column({
    name: 'tipo_documental',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  tipoDocumental: string | null;

  @Column({
    name: 'especialidad_codigo',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  especialidadCodigo: string | null;

  @Column({
    name: 'etapa_codigo',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  etapaCodigo: string | null;

  @Column({
    type: 'varchar',
    length: 40,
    nullable: true,
  })
  confidencialidad: DocumentoConfidencialidad | string | null;

  @Column({ name: 'fecha_documento', type: 'date', nullable: true })
  fechaDocumento: string | null;

  /** true = la última sincronización de la ficha con Alfresco falló. */
  @Column({
    name: 'alfresco_sync_pendiente',
    type: 'boolean',
    default: false,
  })
  alfrescoSyncPendiente: boolean;

  @Column({ name: 'fecha_no_identificada', type: 'boolean', default: false })
  fechaNoIdentificada: boolean;

  @Column({
    name: 'fecha_ultima_revision',
    type: 'timestamptz',
    nullable: true,
  })
  fechaUltimaRevision: Date | null;

  @Column({ name: 'fecha_aprobacion', type: 'timestamptz', nullable: true })
  fechaAprobacion: Date | null;

  @Column({ type: 'varchar', length: 160, nullable: true })
  responsable: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  elaboro: string | null;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  reviso: string[];

  @Column({ type: 'varchar', length: 160, nullable: true })
  aprobo: string | null;

  @Column({ name: 'evidencia_aprobacion', type: 'text', nullable: true })
  evidenciaAprobacion: string | null;

  @Column({
    name: 'formato_extension',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  formatoExtension: string | null;

  /** Metadato automático: sigue al archivo al subir, versionar o renombrar. */
  @BeforeInsert()
  @BeforeUpdate()
  actualizarFormato(): void {
    if (this.nombreArchivo) {
      this.formatoExtension = extensionDeArchivo(this.nombreArchivo);
    }
  }

  @Column({ name: 'palabras_clave', type: 'jsonb', default: () => "'[]'::jsonb" })
  palabrasClave: string[];

  @Column({
    name: 'proyectos_relacionados',
    type: 'jsonb',
    default: () => "'[]'::jsonb",
  })
  proyectosRelacionados: string[];

  @Column({
    name: 'metadatos_extra',
    type: 'jsonb',
    default: () => "'{}'::jsonb",
  })
  metadatosExtra: Record<string, unknown>;

  @Column({
    name: 'alfresco_consulta_node_id',
    type: 'varchar',
    length: 128,
    nullable: true,
  })
  alfrescoConsultaNodeId: string | null;

  @Column({ name: 'nombre_archivo', type: 'varchar', length: 255 })
  nombreArchivo: string;

  @Column({ name: 'mime_type', type: 'varchar', length: 150 })
  mimeType: string;

  @Column({
    name: 'tamano_bytes',
    type: 'bigint',
    default: 0,
    transformer: bigintToNumberTransformer,
  })
  tamanoBytes: number;

  @Column({
    name: 'alfresco_node_id',
    type: 'varchar',
    length: 128,
    unique: true,
  })
  alfrescoNodeId: string;

  @Column({
    name: 'alfresco_path',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  alfrescoPath: string | null;

  @Column({
    name: 'version_label',
    type: 'varchar',
    length: 20,
    default: '1.0',
  })
  versionLabel: string;

  @Column({
    type: 'varchar',
    length: 40
  })
  estado: string;
}
