import { Column, Entity } from 'typeorm';
import { AuditableEntity } from '../../../common';

export enum PalabraClaveEstado {
  ACTIVO = 'ACTIVO',
  PENDIENTE = 'PENDIENTE',
  INACTIVO = 'INACTIVO',
}

@Entity({ name: 'cat_palabras_clave' })
export class CatPalabraClave extends AuditableEntity {
  @Column({ type: 'varchar', length: 40, unique: true })
  codigo: string;

  @Column({ name: 'nombre_normalizado', type: 'varchar', length: 120, unique: true })
  nombreNormalizado: string;

  @Column({ type: 'varchar', length: 80 })
  categoria: string;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  sinonimos: string[];

  @Column({
    type: 'varchar',
    length: 20,
    default: PalabraClaveEstado.ACTIVO,
  })
  estado: PalabraClaveEstado;

  @Column({ type: 'text', nullable: true })
  observaciones: string | null;

  @Column({ type: 'boolean', default: true })
  activo: boolean;
}
