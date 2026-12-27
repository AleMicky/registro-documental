import { Column, Entity } from 'typeorm';
import { AuditableEntity } from '../../../common';

export type SegmentoCodificacionTipo =
  | 'PREFIJO_FIJO'
  | 'METADATO'
  | 'GESTION'
  | 'CORRELATIVO'
  | 'REVISION';

export const FORMATOS_FECHA = ['AAAA', 'AA', 'AAMM', 'AAAAMMDD'] as const;
export type FormatoFecha = (typeof FORMATOS_FECHA)[number];

export interface SegmentoCodificacion {
  orden: number;
  tipo: SegmentoCodificacionTipo;
  etiqueta: string;
  valorFijo?: string | null;
  campoClave?: string | null;
  /** En campos de selección: el código usa el nombre de la opción. */
  usarNombre?: boolean;
  /** Segmentos GESTION: cómo se escribe la fecha del documento. */
  formatoFecha?: FormatoFecha | null;
  usaEnCorrelativo: boolean;
  obligatorio: boolean;
}

@Entity({ name: 'cat_esquemas_codificacion' })
export class CatEsquemaCodificacion extends AuditableEntity {
  @Column({ type: 'varchar', length: 60, unique: true })
  codigo: string;

  @Column({ type: 'varchar', length: 120 })
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;

  @Column({ type: 'varchar', length: 5, default: '-' })
  separador: string;

  @Column({ name: 'digitos_correlativo', type: 'int', default: 3 })
  digitosCorrelativo: number;

  @Column({
    name: 'prefijo_revision',
    type: 'varchar',
    length: 20,
    default: 'RV',
  })
  prefijoRevision: string;

  @Column({ name: 'digitos_revision', type: 'int', default: 2 })
  digitosRevision: number;

  @Column({ name: 'correlativo_por_carpeta', type: 'boolean', default: false })
  correlativoPorCarpeta: boolean;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  segmentos: SegmentoCodificacion[];

  @Column({ name: 'site_id', type: 'varchar', length: 120, nullable: true })
  siteId: string | null;

  @Column({ name: 'es_predeterminado', type: 'boolean', default: false })
  esPredeterminado: boolean;

  @Column({ type: 'boolean', default: true })
  activo: boolean;
}
