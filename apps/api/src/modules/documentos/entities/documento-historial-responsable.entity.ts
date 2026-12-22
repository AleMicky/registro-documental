import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { AuditableEntity } from '../../../common';
import { Documento } from './documento.entity';

@Entity({ name: 'documento_historial_responsables' })
export class DocumentoHistorialResponsable extends AuditableEntity {
  @Column({ name: 'documento_id', type: 'uuid' })
  documentoId: string;

  @ManyToOne(() => Documento, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'documento_id' })
  documento: Documento;

  @Column({
    name: 'responsable_anterior',
    type: 'varchar',
    length: 160,
    nullable: true,
  })
  responsableAnterior: string | null;

  @Column({ name: 'responsable_nuevo', type: 'varchar', length: 160 })
  responsableNuevo: string;

  @Column({ type: 'text', nullable: true })
  motivo: string | null;
}
