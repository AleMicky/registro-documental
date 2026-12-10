import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Documento } from '../../documentos/entities/documento.entity';

export enum ExpedienteEstado {
  BORRADOR = 'BORRADOR',
  EN_TRAMITE = 'EN_TRAMITE',
  ARCHIVADO = 'ARCHIVADO',
  CERRADO = 'CERRADO',
}

@Entity({ name: 'expedientes' })
export class Expediente {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 80, unique: true })
  codigo: string;

  @Column({ type: 'varchar', length: 255 })
  titulo: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @Column({
    type: 'varchar',
    length: 30,
    default: ExpedienteEstado.BORRADOR,
  })
  estado: ExpedienteEstado;

  @Column({
    name: 'alfresco_folder_id',
    type: 'varchar',
    length: 128,
    unique: true,
    nullable: true,
  })
  alfrescoFolderId: string | null;

  @Column({
    name: 'alfresco_path',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  alfrescoPath: string | null;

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

  @OneToMany(() => Documento, (documento) => documento.expediente)
  documentos: Documento[];
}
