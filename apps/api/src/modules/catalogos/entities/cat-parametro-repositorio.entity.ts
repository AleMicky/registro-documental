import { Column, Entity } from 'typeorm';
import { AuditableEntity } from '../../../common';

@Entity({ name: 'cat_parametros_repositorio' })
export class CatParametroRepositorio extends AuditableEntity {
  @Column({ type: 'varchar', length: 80, unique: true })
  clave: string;

  @Column({ type: 'varchar', length: 255 })
  valor: string;

  @Column({ type: 'varchar', length: 60, default: 'GENERAL' })
  categoria: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @Column({ type: 'boolean', default: true })
  activo: boolean;
}
