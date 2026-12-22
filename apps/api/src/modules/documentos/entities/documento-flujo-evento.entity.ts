import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { AuditableEntity } from '../../../common';
import { Documento } from './documento.entity';

@Entity({ name: 'documento_flujo_eventos' })
export class DocumentoFlujoEvento extends AuditableEntity {
  @Column({ name: 'documento_id', type: 'uuid' })
  documentoId: string;

  @ManyToOne(() => Documento, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'documento_id' })
  documento: Documento;

  @Column({ type: 'varchar', length: 10, default: 'RV00' })
  revision: string;

  @Column({ name: 'estado_anterior', type: 'varchar', length: 40 })
  estadoAnterior: string;

  @Column({ name: 'estado_nuevo', type: 'varchar', length: 40 })
  estadoNuevo: string;

  @Column({ type: 'varchar', length: 80 })
  accion: string;

  @Column({ type: 'text', nullable: true })
  comentario: string | null;

  @Column({ type: 'text', nullable: true })
  evidencia: string | null;
}
