import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { AuditableEntity, bigintToNumberTransformer } from '../../../common';
import { Expediente } from '../../expedientes/entities/expediente.entity';

export enum DocumentoEstado {
  ACTIVO = 'ACTIVO',
  ARCHIVADO = 'ARCHIVADO',
  ANULADO = 'ANULADO',
}

export enum DocumentoConfidencialidad {
  PUBLICA = 'PUBLICA',
  INTERNA = 'INTERNA',
  CONFIDENCIAL = 'CONFIDENCIAL',
  RESERVADA = 'RESERVADA',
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
    type: 'varchar',
    length: 120,
    nullable: true,
  })
  area: string | null;

  @Column({
    type: 'varchar',
    length: 40,
    nullable: true,
  })
  confidencialidad: DocumentoConfidencialidad | null;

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
    length: 30,
    default: DocumentoEstado.ACTIVO,
  })
  estado: DocumentoEstado;

  @Column({ type: 'jsonb', default: () => "'{}'::jsonb" })
  metadatos: Record<string, unknown>;
}
