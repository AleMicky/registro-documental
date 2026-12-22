import { Column, Entity } from 'typeorm';
import { AuditableEntity } from '../../../common';

@Entity({ name: 'cat_especialidades' })
export class CatEspecialidad extends AuditableEntity {
  @Column({ type: 'varchar', length: 20, unique: true })
  codigo: string;

  @Column({ type: 'varchar', length: 120, unique: true })
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @Column({ type: 'int', default: 0 })
  orden: number;

  @Column({ type: 'boolean', default: true })
  activo: boolean;
}
