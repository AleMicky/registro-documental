import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CatCorrelativoSerie } from './cat-correlativo-serie.entity';

@Entity({ name: 'cat_correlativos_contadores' })
export class CatCorrelativoContador {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'serie_id', type: 'uuid' })
  serieId: string;

  @ManyToOne(() => CatCorrelativoSerie, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'serie_id' })
  serie?: CatCorrelativoSerie;

  @Column({ type: 'int', default: 0 })
  periodo: number;

  @Column({ name: 'ultimo_numero', type: 'int', default: 0 })
  ultimoNumero: number;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
