import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Client } = pg;

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return;

  const content = readFileSync(filePath, 'utf-8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    if (!key || key in process.env) continue;

    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
  }
}

async function run() {
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const apiRoot = resolve(scriptDir, '..');
  const repoRoot = resolve(apiRoot, '..', '..');
  loadEnvFile(join(repoRoot, '.env.local'));
  loadEnvFile(join(repoRoot, '.env'));
  loadEnvFile(join(apiRoot, '.env'));

  const isStatusOnly = process.argv.includes('--status');

  const config = {
    host: process.env.DATABASE_HOST ?? 'localhost',
    port: Number(process.env.DATABASE_PORT ?? 5434),
    user: process.env.DATABASE_USER ?? 'registro_app',
    password: process.env.DATABASE_PASSWORD ?? 'registro_dev_2026',
    database: process.env.DATABASE_NAME ?? 'registro_documental',
    ssl:
      process.env.DATABASE_SSL === 'no-verify'
        ? { rejectUnauthorized: false }
        : process.env.DATABASE_SSL === 'true',
  };

  const dbDir = join(apiRoot, 'src', 'database');
  const migrationsDir = join(dbDir, 'migrations');
  const initSchemaPath = join(dbDir, 'init-schema.sql');

  const migrationFiles = existsSync(migrationsDir)
    ? readdirSync(migrationsDir)
        .filter((file) => file.endsWith('.sql'))
        .sort((a, b) => a.localeCompare(b))
    : [];

  const client = new Client(config);

  console.log(
    `Conectando a PostgreSQL (${config.user}@${config.host}:${config.port}/${config.database})...`,
  );

  await client.connect();

  try {
    const baseCheck = await client.query(
      `SELECT to_regclass('public.documentos') IS NOT NULL AS exists`,
    );

    if (!baseCheck.rows[0]?.exists && !isStatusOnly) {
      if (existsSync(initSchemaPath)) {
        console.log('Esquema base no detectado. Aplicando init-schema.sql...');
        const initSql = readFileSync(initSchemaPath, 'utf-8');
        await client.query('BEGIN');
        try {
          await client.query(initSql);
          await client.query('COMMIT');
          console.log('✓ init-schema.sql aplicado correctamente.');
        } catch (error) {
          await client.query('ROLLBACK');
          throw error;
        }
      }
    }

    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename VARCHAR(255) PRIMARY KEY,
        executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const appliedResult = await client.query(
      'SELECT filename, executed_at FROM schema_migrations ORDER BY filename ASC',
    );

    const appliedMap = new Map(
      appliedResult.rows.map((row) => [row.filename, row.executed_at]),
    );

    if (isStatusOnly) {
      console.log('\nEstado de migraciones:');
      if (migrationFiles.length === 0) {
        console.log('  (Sin archivos de migración)');
      } else {
        for (const file of migrationFiles) {
          const executedAt = appliedMap.get(file);
          const status = executedAt
            ? `APLICADA (${new Date(executedAt).toISOString()})`
            : 'PENDIENTE';
          console.log(`  - ${file}: ${status}`);
        }
      }
      return;
    }

    const pending = migrationFiles.filter((file) => !appliedMap.has(file));

    if (pending.length === 0) {
      console.log('✓ Base de datos al día. No hay migraciones pendientes.');
      return;
    }

    for (const file of pending) {
      const sql = readFileSync(join(migrationsDir, file), 'utf-8');
      console.log(`Aplicando migración: ${file}...`);

      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query(
          'INSERT INTO schema_migrations (filename) VALUES ($1)',
          [file],
        );
        await client.query('COMMIT');
        console.log(`✓ ${file} aplicada correctamente.`);
      } catch (error) {
        await client.query('ROLLBACK');
        console.error(`✗ Error al aplicar ${file}. Transacción revertida.`);
        throw error;
      }
    }

    console.log(
      `\n✓ ${pending.length} migración(es) aplicada(s) exitosamente.`,
    );
  } finally {
    await client.end();
  }
}

run().catch((error) => {
  console.error(
    'Error ejecutando migraciones:',
    error instanceof Error ? error.message : String(error),
  );
  process.exit(1);
});
