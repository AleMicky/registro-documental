import { Column, Entity } from 'typeorm';
import { AuditableEntity } from '../../../common';

@Entity({ name: 'cat_tipos_relacion_documento' })
export class CatTipoRelacionDocumento extends AuditableEntity {
  @Column({ type: 'varchar', length: 40, unique: true })
  codigo: string;

  @Column({ type: 'varchar', length: 80 })
  nombre: string;

  /** Cómo se lee la relación desde el documento destino. */
  @Column({ name: 'nombre_inverso', type: 'varchar', length: 80 })
  nombreInverso: string;

  @Column({ type: 'boolean', default: true })
  activo: boolean;
}
