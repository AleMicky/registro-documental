import { Column, Entity } from 'typeorm';
import { AuditableEntity } from '../../../common';

@Entity({ name: 'cat_estados_documentales' })
export class CatEstadoDocumental extends AuditableEntity {
  @Column({ type: 'varchar', length: 40, unique: true })
  codigo: string;

  @Column({ type: 'varchar', length: 80, unique: true })
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @Column({ type: 'int', default: 0 })
  orden: number;

  @Column({ name: 'es_inicial', type: 'boolean', default: false })
  esInicial: boolean;

  @Column({ name: 'es_vigente', type: 'boolean', default: false })
  esVigente: boolean;

  @Column({ name: 'bloquea_edicion', type: 'boolean', default: false })
  bloqueaEdicion: boolean;

  /** Archivado o anulado: solo lectura y sin nuevas revisiones. */
  @Column({ name: 'es_retirado', type: 'boolean', default: false })
  esRetirado: boolean;

  @Column({ name: 'color_variant', type: 'varchar', length: 30, default: 'secondary' })
  colorVariant: string;

  @Column({ type: 'boolean', default: true })
  activo: boolean;
}
