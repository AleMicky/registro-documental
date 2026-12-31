import { Module } from '@nestjs/common';
import { TextoDocumentoService } from './texto-documento.service';

@Module({
  providers: [TextoDocumentoService],
  exports: [TextoDocumentoService],
})
export class TextoDocumentoModule {}
