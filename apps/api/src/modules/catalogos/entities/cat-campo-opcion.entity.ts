import { Column, Entity } from 'typeorm';
import { AuditableEntity } from '../../../common';

@Entity({ name: 'cat_campo_opciones' })
export class CatCampoOpcion extends AuditableEntity {
  @Column({ name: 'campo_id', type: 'uuid' })
  campoId: string;

  @Column({ name: 'site_id', type: 'varchar', length: 120, nullable: true })
  siteId: string | null;

  @Column({ name: 'codigo', type: 'varchar', length: 60 })
  codigo: string;

  @Column({ name: 'valor', type: 'varchar', length: 160 })
  valor: string;
}
