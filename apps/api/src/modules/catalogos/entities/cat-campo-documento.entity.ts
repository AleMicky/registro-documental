import { Column, Entity } from 'typeorm';
import { AuditableEntity } from '../../../common';

@Entity({ name: 'cat_campos_documento' })
export class CatCampoDocumento extends AuditableEntity {
  /** null = global; con valor, el campo solo existe en ese sitio. */
  @Column({ name: 'site_id', type: 'varchar', length: 120, nullable: true })
  siteId: string | null;

  @Column({ type: 'varchar', length: 60, unique: true })
  clave: string;

  @Column({ type: 'varchar', length: 120 })
  etiqueta: string;

  @Column({ name: 'alfresco_propiedad', type: 'varchar', length: 120 })
  alfrescoPropiedad: string;

  @Column({ type: 'varchar', length: 30, default: 'DOCUMENTO' })
  ambito: string;

  @Column({
    name: 'tipo_control',
    type: 'varchar',
    length: 30,
    default: 'TEXTO',
  })
  tipoControl: string;

  @Column({
    name: 'catalogo_fuente',
    type: 'varchar',
    length: 60,
    nullable: true,
  })
  catalogoFuente: string | null;

  @Column({ type: 'varchar', length: 160, nullable: true })
  placeholder: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  descripcion: string | null;

  @Column({ type: 'varchar', length: 40, default: 'METADATOS' })
  grupo: string;

  @Column({ name: 'visible_por_defecto', type: 'boolean', default: true })
  visiblePorDefecto: boolean;

  @Column({ name: 'obligatorio_por_defecto', type: 'boolean', default: false })
  obligatorioPorDefecto: boolean;

  @Column({ type: 'int', default: 0 })
  orden: number;

  @Column({ name: 'es_sistema', type: 'boolean', default: false })
  esSistema: boolean;

  @Column({ type: 'boolean', default: true })
  activo: boolean;
}
