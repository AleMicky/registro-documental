import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Expediente } from '../../expedientes/entities/expediente.entity';

export enum DocumentoEstado {
  ACTIVO = 'ACTIVO',
  ARCHIVADO = 'ARCHIVADO',
  ANULADO = 'ANULADO',
}

const bigintTransformer = {
  to: (value: number | null | undefined) => value,
  from: (value: string | number | null) =>
    value === null || value === undefined ? 0 : Number(value),
};

@Entity({ name: 'documentos' })
export class Documento {
  @PrimaryGeneratedColumn('uuid')
  id: string;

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

  @Column({ name: 'nombre_archivo', type: 'varchar', length: 255 })
  nombreArchivo: string;

  @Column({ name: 'mime_type', type: 'varchar', length: 150 })
  mimeType: string;

  @Column({
    name: 'tamano_bytes',
    type: 'bigint',
    default: 0,
    transformer: bigintTransformer,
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

  @Column({ name: 'creado_por', type: 'varchar', length: 120 })
  creadoPor: string;

  @Column({
    name: 'actualizado_por',
    type: 'varchar',
    length: 120,
    nullable: true,
  })
  actualizadoPor: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
