import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { AuditableEntity } from '../../../common';
import { CatTipoRelacionDocumento } from './cat-tipo-relacion-documento.entity';
import { Documento } from './documento.entity';

@Entity({ name: 'documento_relaciones' })
export class DocumentoRelacion extends AuditableEntity {
  @Column({ name: 'origen_id', type: 'uuid' })
  origenId: string;

  @ManyToOne(() => Documento, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'origen_id' })
  origen: Documento;

  @Column({ name: 'destino_id', type: 'uuid' })
  destinoId: string;

  @ManyToOne(() => Documento, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'destino_id' })
  destino: Documento;

  @Column({ name: 'tipo_id', type: 'uuid' })
  tipoId: string;

  @ManyToOne(() => CatTipoRelacionDocumento)
  @JoinColumn({ name: 'tipo_id' })
  tipo: CatTipoRelacionDocumento;

  @Column({ type: 'varchar', length: 500, nullable: true })
  observacion: string | null;

  @Column({ name: 'alfresco_sync_pendiente', type: 'boolean', default: true })
  alfrescoSyncPendiente: boolean;
}
