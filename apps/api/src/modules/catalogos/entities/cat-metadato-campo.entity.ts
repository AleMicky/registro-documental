import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CatTipoDocumental } from './cat-tipo-documental.entity';

export enum MetadatoTipoDato {
  TEXTO = 'TEXTO',
  TEXTAREA = 'TEXTAREA',
  NUMERO = 'NUMERO',
  MONEDA = 'MONEDA',
  FECHA = 'FECHA',
  BOOLEANO = 'BOOLEANO',
  SELECCION = 'SELECCION',
}

@Entity({ name: 'cat_metadatos_campos' })
export class CatMetadatoCampo {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tipo_documental_id', type: 'uuid', nullable: true })
  tipoDocumentalId: string | null;

  @ManyToOne(() => CatTipoDocumental, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'tipo_documental_id' })
  tipoDocumental?: CatTipoDocumental | null;

  @Column({ type: 'varchar', length: 64 })
  clave: string;

  @Column({ type: 'varchar', length: 120 })
  etiqueta: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  descripcion: string | null;

  @Column({
    name: 'tipo_dato',
    type: 'varchar',
    length: 30,
    default: MetadatoTipoDato.TEXTO,
  })
  tipoDato: MetadatoTipoDato;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  opciones: string[];

  @Column({ type: 'boolean', default: false })
  obligatorio: boolean;

  @Column({ type: 'boolean', default: true })
  filtrable: boolean;

  @Column({ name: 'visible_en_tabla', type: 'boolean', default: false })
  visibleEnTabla: boolean;

  @Column({ type: 'int', default: 0 })
  orden: number;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
