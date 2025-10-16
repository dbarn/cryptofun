import fs from 'fs';
import path from 'path';
import { prisma } from '../../src/db/client';

const STATEMENT_SPLIT_REGEX = /;\s*(?:\n|$)/;

export async function applyMigrations() {
  const migrationsDir = path.join(__dirname, '../../prisma/migrations');
  const migrationFolders = fs
    .readdirSync(migrationsDir, { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory())
    .map((dirent) => dirent.name)
    .sort();

  for (const folder of migrationFolders) {
    const migrationPath = path.join(migrationsDir, folder, 'migration.sql');
    if (!fs.existsSync(migrationPath)) {
      continue;
    }
    const sqlRaw = fs.readFileSync(migrationPath, 'utf-8');
    const statements = sqlRaw
      .split(STATEMENT_SPLIT_REGEX)
      .map((statement) => statement.trim())
      .filter((statement) => statement.length > 0);

    for (const statement of statements) {
      await prisma.$executeRawUnsafe(`${statement};`);
    }
  }
}

export async function resetDatabase() {
  const tables = await prisma.$queryRaw<Array<{ name: string }>>`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%';`;
  for (const table of tables) {
    await prisma.$executeRawUnsafe(`DELETE FROM "${table.name}";`);
  }
}
