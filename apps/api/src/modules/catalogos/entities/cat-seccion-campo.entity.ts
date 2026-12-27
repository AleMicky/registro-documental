import { Column, Entity } from 'typeorm';
import { AuditableEntity } from '../../../common';

@Entity({ name: 'cat_secciones_campo' })
export class CatSeccionCampo extends AuditableEntity {
  @Column({ name: 'site_id', type: 'varchar', length: 120 })
  siteId: string;

  @Column({ type: 'varchar', length: 40 })
  nombre: string;
}
