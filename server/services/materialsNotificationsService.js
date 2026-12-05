import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { pool } from '../config/database.js';

const migrationUrl = new URL('../models/migrations/20261202_add_study_materials_and_notifications.sql', import.meta.url);

export async function initializeMaterialsNotificationsSchema() {
  const migration = await readFile(fileURLToPath(migrationUrl), 'utf8');
  const statements = migration
    .split(';')
    .map((statement) => statement.trim())
    .filter(Boolean);

  for (const statement of statements) {
    const columnAddition = statement.match(
      /^ALTER TABLE\s+`?study_materials`?\s+ADD COLUMN\s+`?([a-z_]+)`?/i
    );
    if (columnAddition) {
      const [[existingColumn]] = await pool.execute(
        `SELECT COLUMN_NAME
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'study_materials' AND COLUMN_NAME = ?`,
        [columnAddition[1]]
      );
      if (existingColumn) continue;
    }
    await pool.query(statement);
  }
}

export async function createBroadcastNotifications(connection, {
  type,
  title,
  message,
  relatedType,
  relatedId,
}) {
  await connection.execute(
    `INSERT INTO notifications
      (user_id, type, title, message, related_type, related_id, dedupe_key)
    SELECT student.id, ?, ?, ?, ?, ?,
      CONCAT(?, ':', student.id)
    FROM users AS student
    WHERE UPPER(student.role) = 'STUDENT'
    ON DUPLICATE KEY UPDATE dedupe_key = VALUES(dedupe_key)`,
    [
      type,
      title,
      message,
      relatedType,
      relatedId,
      `${type}:${relatedId}`,
    ]
  );
}

export async function listNotifications(req, res) {
  try {
    const [notifications] = await pool.execute(
      `SELECT id, type, title, message, related_type AS relatedType,
        related_id AS relatedId, created_at AS createdAt, read_at AS readAt
      FROM notifications
      WHERE user_id = ?
      ORDER BY created_at DESC, id DESC
      LIMIT 50`,
      [req.user.id]
    );
    const [[unread]] = await pool.execute(
      'SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND read_at IS NULL',
      [req.user.id]
    );
    return res.json({
      notifications,
      unreadCount: Number(unread.count || 0),
    });
  } catch (error) {
    console.error('LOAD NOTIFICATIONS ERROR:', { code: error.code || null });
    return res.status(500).json({ message: 'Duýduryşlar ýüklenmedi.' });
  }
}

export async function markNotificationRead(req, res) {
  const notificationId = Number(req.params.id);
  if (!Number.isSafeInteger(notificationId) || notificationId < 1) {
    return res.status(400).json({ message: 'Duýduryş belgisi nädogry.' });
  }

  try {
    const [result] = await pool.execute(
      'UPDATE notifications SET read_at = COALESCE(read_at, CURRENT_TIMESTAMP) WHERE id = ? AND user_id = ?',
      [notificationId, req.user.id]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ message: 'Duýduryş tapylmady.' });
    }
    return res.status(204).end();
  } catch (error) {
    console.error('MARK NOTIFICATION READ ERROR:', { code: error.code || null });
    return res.status(500).json({ message: 'Duýduryşy okalan diýip bellemek başartmady.' });
  }
}

export async function markAllNotificationsRead(req, res) {
  try {
    await pool.execute(
      'UPDATE notifications SET read_at = CURRENT_TIMESTAMP WHERE user_id = ? AND read_at IS NULL',
      [req.user.id]
    );
    return res.status(204).end();
  } catch (error) {
    console.error('MARK ALL NOTIFICATIONS READ ERROR:', { code: error.code || null });
    return res.status(500).json({ message: 'Duýduryşlary okalan diýip bellemek başartmady.' });
  }
}

export async function getNotificationDelivery(req, res) {
  try {
    const [deliveries] = await pool.execute(
      `SELECT notification.id, notification.type, notification.title, notification.message,
        notification.created_at AS createdAt, notification.read_at AS readAt,
        student.id AS studentId, student.name AS studentName,
        student.student_id AS universityStudentId
      FROM notifications AS notification
      INNER JOIN users AS student ON student.id = notification.user_id
      WHERE UPPER(student.role) = 'STUDENT'
      ORDER BY notification.created_at DESC, notification.id DESC
      LIMIT 200`
    );
    return res.json({ deliveries });
  } catch (error) {
    console.error('LOAD NOTIFICATION DELIVERY ERROR:', { code: error.code || null });
    return res.status(500).json({ message: 'Duýduryşlaryň ýagdaýy ýüklenmedi.' });
  }
}

export async function broadcastAdminNotification(req, res) {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const requestId = typeof req.body?.requestId === 'string' ? req.body.requestId.trim() : '';
    const validRequestId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId);
    if (!title || title.length > 200 || !message || message.length > 2000 || !validRequestId) {
      return res.status(400).json({ message: 'Ady, mazmuny we bildiriş belgisi nädogry.' });
    }

    let connection;
    try {
      connection = await pool.getConnection();
      await connection.beginTransaction();
      const [result] = await connection.execute(
        `INSERT INTO notifications
          (user_id, type, title, message, related_type, related_id, dedupe_key)
        SELECT student.id, 'admin_message', ?, ?, NULL, NULL, CONCAT(?, ':', student.id)
        FROM users AS student
        WHERE UPPER(student.role) = 'STUDENT'
        ON DUPLICATE KEY UPDATE id = id`,
        [title, message, requestId]
      );
      await connection.commit();
      return res.status(201).json({
        message: 'Duýduryş ähli talyplara iberildi.',
        deliveredCount: result.affectedRows,
      });
    } catch (error) {
      if (connection) await connection.rollback();
      console.error('BROADCAST ADMIN NOTIFICATION ERROR:', { code: error.code || null });
      return res.status(500).json({ message: 'Duýduryşy ibermek başartmady.' });
    } finally {
      connection?.release();
  }
}
