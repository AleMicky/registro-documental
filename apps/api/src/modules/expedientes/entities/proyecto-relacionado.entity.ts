import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { AuditableEntity } from '../../../common';
import { Expediente } from './expediente.entity';

@Entity({ name: 'proyectos_relacionados' })
export class ProyectoRelacionado extends AuditableEntity {
  @Column({ name: 'proyecto_id', type: 'uuid' })
  proyectoId: string;

  @ManyToOne(() => Expediente, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'proyecto_id' })
  proyecto: Expediente;

  @Column({ name: 'proyecto_relacionado_id', type: 'uuid' })
  proyectoRelacionadoId: string;

  @ManyToOne(() => Expediente, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'proyecto_relacionado_id' })
  proyectoRelacionado: Expediente;

  @Column({ name: 'tipo_relacion', type: 'varchar', length: 60, nullable: true })
  tipoRelacion: string | null;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;
}
