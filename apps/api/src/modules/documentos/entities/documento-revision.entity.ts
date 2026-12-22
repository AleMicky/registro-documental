import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { AuditableEntity } from '../../../common';
import { Documento } from './documento.entity';

@Entity({ name: 'documento_revisiones' })
export class DocumentoRevision extends AuditableEntity {
  @Column({ name: 'documento_id', type: 'uuid' })
  documentoId: string;

  @ManyToOne(() => Documento, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'documento_id' })
  documento: Documento;

  @Column({ type: 'varchar', length: 10 })
  revision: string;

  @Column({
    name: 'alfresco_version_id',
    type: 'varchar',
    length: 40,
    nullable: true,
  })
  alfrescoVersionId: string | null;

  @Column({ name: 'nombre_archivo', type: 'varchar', length: 255 })
  nombreArchivo: string;

  @Column({ type: 'varchar', length: 40 })
  estado: string;

  @Column({ name: 'motivo_cambio', type: 'text', nullable: true })
  motivoCambio: string | null;

  @Column({ type: 'varchar', length: 160, nullable: true })
  responsable: string | null;

  @Column({ name: 'evidencia_aprobacion', type: 'text', nullable: true })
  evidenciaAprobacion: string | null;

  @Column({ name: 'es_vigente', type: 'boolean', default: false })
  esVigente: boolean;
}
