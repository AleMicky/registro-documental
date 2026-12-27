/**
 * Reenvía a Alfresco la ficha de todos los documentos registrados.
 * Requiere haber compilado la API. Con --dry-run solo los lista.
 */
const { join } = require('node:path');
const dist = join(__dirname, '..', 'dist');
require('reflect-metadata');
const { NestFactory } = require('@nestjs/core');
const { getRepositoryToken } = require('@nestjs/typeorm');
const { AppModule } = require(join(dist, 'app.module'));
const { Documento } = require(
  join(dist, 'modules/documentos/entities/documento.entity'),
);
const { AlfrescoMetadatosSyncService } = require(
  join(dist, 'modules/documentos/services/alfresco-metadatos-sync.service'),
);

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  try {
    const repo = app.get(getRepositoryToken(Documento), { strict: false });
    const sync = app.get(AlfrescoMetadatosSyncService, { strict: false });
    const documentos = await repo.find({
      relations: { expediente: true },
      order: { createdAt: 'ASC' },
    });
    console.log(`Documentos registrados: ${documentos.length}`);

    const fallidos = [];
    for (const doc of documentos) {
      if (dryRun) {
        console.log(`- ${doc.codigo ?? doc.id}: ${doc.titulo}`);
      } else if (!(await sync.syncDocumentoFicha(doc, doc.expediente))) {
        fallidos.push(`${doc.codigo ?? doc.id}: ${doc.titulo}`);
      }
    }

    if (dryRun) return;
    console.log(`Sincronizados: ${documentos.length - fallidos.length}`);
    console.log(`Fallidos: ${fallidos.length}`);
    for (const fallido of fallidos) console.log(`- ${fallido}`);
    if (fallidos.length) process.exitCode = 1;
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
