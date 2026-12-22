import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { AuditableEntity, bigintToNumberTransformer } from '../../../common';
import { Documento } from './documento.entity';

@Entity({ name: 'documento_adjuntos' })
export class DocumentoAdjunto extends AuditableEntity {
  @Column({ name: 'documento_id', type: 'uuid' })
  documentoId: string;

  @ManyToOne(() => Documento, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'documento_id' })
  documento: Documento;

  @Column({ name: 'nombre_archivo', type: 'varchar', length: 255 })
  nombreArchivo: string;

  @Column({ name: 'formato_extension', type: 'varchar', length: 20 })
  formatoExtension: string;

  @Column({ name: 'mime_type', type: 'varchar', length: 150 })
  mimeType: string;

  @Column({
    name: 'tamano_bytes',
    type: 'bigint',
    default: 0,
    transformer: bigintToNumberTransformer,
  })
  tamanoBytes: number;

  @Column({
    name: 'alfresco_node_id',
    type: 'varchar',
    length: 128,
    unique: true,
  })
  alfrescoNodeId: string;

  @Column({ name: 'es_copia_consulta', type: 'boolean', default: false })
  esCopiaConsulta: boolean;

  @Column({ type: 'text', nullable: true })
  descripcion: string | null;
}
