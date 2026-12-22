import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { AuditableEntity } from '../../../common';
import { Expediente } from './expediente.entity';

@Entity({ name: 'proyectos_historial_nombres' })
export class ProyectoHistorialNombre extends AuditableEntity {
  @Column({ name: 'expediente_id', type: 'uuid' })
  expedienteId: string;

  @ManyToOne(() => Expediente, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'expediente_id' })
  expediente: Expediente;

  @Column({ name: 'nombre_anterior', type: 'varchar', length: 255 })
  nombreAnterior: string;

  @Column({ name: 'nombre_nuevo', type: 'varchar', length: 255 })
  nombreNuevo: string;

  @Column({ type: 'text', nullable: true })
  motivo: string | null;
}
