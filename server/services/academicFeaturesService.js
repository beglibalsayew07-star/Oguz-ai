import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { pool } from '../config/database.js';

const migrationUrl = new URL('../models/migrations/20261130_add_attendance_announcements.sql', import.meta.url);

export async function initializeAcademicFeaturesSchema() {
  const migration = await readFile(fileURLToPath(migrationUrl), 'utf8');
  const statements = migration
    .split(';')
    .map((statement) => statement.trim())
    .filter(Boolean);

  for (const statement of statements) {
    const columnAddition = statement.match(
      /^ALTER TABLE\s+`?announcements`?\s+ADD COLUMN\s+`?([a-z_]+)`?/i
    );
    if (columnAddition) {
      const [[existingColumn]] = await pool.execute(
        `SELECT COLUMN_NAME
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'announcements' AND COLUMN_NAME = ?`,
        [columnAddition[1]]
      );
      if (existingColumn) continue;
    }
    await pool.query(statement);
  }
}

export async function isAdmin(userId) {
  const [rows] = await pool.execute(
    "SELECT id FROM users WHERE id = ? AND UPPER(role) = 'SUPER_ADMIN' LIMIT 1",
    [userId]
  );
  return rows.length > 0;
}
