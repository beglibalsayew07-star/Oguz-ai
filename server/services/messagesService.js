import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { pool } from '../config/database.js';

const migrationUrl = new URL('../models/migrations/20261126_add_direct_messaging.sql', import.meta.url);

export async function initializeMessagesSchema() {
  const migration = await readFile(fileURLToPath(migrationUrl), 'utf8');
  const statements = migration
    .split(';')
    .map((statement) => statement.trim())
    .filter(Boolean);

  for (const statement of statements) {
    await pool.query(statement);
  }
}

export async function findConversationParticipant(conversationId, userId) {
  const [rows] = await pool.execute(
    `SELECT conversation_id
    FROM dm_conversation_participants
    WHERE conversation_id = ? AND user_id = ?
    LIMIT 1`,
    [conversationId, userId]
  );
  return rows[0] || null;
}

export async function listConversations(userId, search = '') {
  const searchPattern = `%${search}%`;
  const [rows] = await pool.execute(
    `SELECT
      conversation.id,
      conversation.updated_at AS updatedAt,
      partner.id AS partnerId,
      partner.name AS partnerName,
      partner.profile_picture AS partnerProfilePicture,
      (presence.last_seen >= DATE_SUB(NOW(), INTERVAL 60 SECOND)) AS isOnline,
      presence.last_seen AS lastSeen,
      latest.id AS lastMessageId,
      latest.message_text AS lastMessageText,
      latest.sender_id AS lastMessageSenderId,
      latest.created_at AS lastMessageAt,
      latest.is_read AS lastMessageRead,
      (SELECT COUNT(*)
        FROM dm_messages AS unread
        WHERE unread.conversation_id = conversation.id
          AND unread.sender_id <> ?
          AND unread.is_read = 0) AS unreadCount
    FROM dm_conversations AS conversation
    INNER JOIN dm_conversation_participants AS mine
      ON mine.conversation_id = conversation.id AND mine.user_id = ?
    INNER JOIN dm_conversation_participants AS theirs
      ON theirs.conversation_id = conversation.id AND theirs.user_id <> ?
    INNER JOIN users AS partner ON partner.id = theirs.user_id
    LEFT JOIN dm_student_presence AS presence ON presence.user_id = partner.id
    LEFT JOIN dm_messages AS latest
      ON latest.id = (
        SELECT message.id
        FROM dm_messages AS message
        WHERE message.conversation_id = conversation.id
        ORDER BY message.id DESC
        LIMIT 1
      )
    WHERE (
      ? = ''
      OR partner.name LIKE ?
      OR EXISTS (
        SELECT 1 FROM dm_messages AS matching
        WHERE matching.conversation_id = conversation.id
          AND matching.message_text LIKE ?
      )
    )
    ORDER BY COALESCE(latest.created_at, conversation.updated_at) DESC, conversation.id DESC`,
    [userId, userId, userId, search, searchPattern, searchPattern]
  );

  return rows.map((row) => ({
    id: row.id,
    updatedAt: row.updatedAt,
    partner: {
      id: row.partnerId,
      name: row.partnerName,
      profilePicture: row.partnerProfilePicture,
      isOnline: Boolean(row.isOnline),
      lastSeen: row.lastSeen,
    },
    lastMessage: row.lastMessageId
      ? {
          id: row.lastMessageId,
          text: row.lastMessageText,
          senderId: row.lastMessageSenderId,
          createdAt: row.lastMessageAt,
          isRead: Boolean(row.lastMessageRead),
        }
      : null,
    unreadCount: Number(row.unreadCount || 0),
  }));
}

export async function listStudents(userId, search = '') {
  const searchPattern = `%${search}%`;
  const [rows] = await pool.execute(
    `SELECT
      student.id,
      student.name,
      student.profile_picture AS profilePicture,
      student.faculty,
      student.department,
      (presence.last_seen >= DATE_SUB(NOW(), INTERVAL 60 SECOND)) AS isOnline,
      presence.last_seen AS lastSeen
    FROM users AS student
    LEFT JOIN dm_student_presence AS presence ON presence.user_id = student.id
    WHERE UPPER(student.role) = 'STUDENT'
      AND student.id <> ?
      AND (? = '' OR student.name LIKE ? OR student.email LIKE ?)
    ORDER BY student.name
    LIMIT 100`,
    [userId, search, searchPattern, searchPattern]
  );

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    profilePicture: row.profilePicture,
    faculty: row.faculty,
    department: row.department,
    isOnline: Boolean(row.isOnline),
    lastSeen: row.lastSeen,
  }));
}

export async function getConversationMessages(conversationId) {
  const [rows] = await pool.execute(
    `SELECT
      message.id,
      message.conversation_id AS conversationId,
      message.sender_id AS senderId,
      message.message_text AS messageText,
      message.created_at AS createdAt,
      message.is_read AS isRead,
      sender.name AS senderName,
      sender.profile_picture AS senderProfilePicture
    FROM dm_messages AS message
    INNER JOIN users AS sender ON sender.id = message.sender_id
    WHERE message.conversation_id = ?
    ORDER BY message.id ASC`,
    [conversationId]
  );

  return rows.map((row) => ({
    ...row,
    isRead: Boolean(row.isRead),
  }));
}

export async function createDirectConversation(currentUserId, otherUserId) {
  const userOneId = Math.min(currentUserId, otherUserId);
  const userTwoId = Math.max(currentUserId, otherUserId);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [userRows] = await connection.execute(
      'SELECT id, role FROM users WHERE id IN (?, ?)',
      [userOneId, userTwoId]
    );
    if (
      userRows.length !== 2
      || !userRows.some((user) => user.id === otherUserId && user.role?.toUpperCase() === 'STUDENT')
    ) {
      await connection.rollback();
      return { missingUser: true };
    }

    await connection.execute(
      `INSERT INTO dm_conversations (user_one_id, user_two_id)
      VALUES (?, ?)
      ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
      [userOneId, userTwoId]
    );
    const [conversationRows] = await connection.execute(
      'SELECT id FROM dm_conversations WHERE user_one_id = ? AND user_two_id = ? LIMIT 1',
      [userOneId, userTwoId]
    );
    const conversationId = conversationRows[0].id;

    await connection.execute(
      `INSERT IGNORE INTO dm_conversation_participants (conversation_id, user_id)
      VALUES (?, ?), (?, ?)`,
      [conversationId, userOneId, conversationId, userTwoId]
    );
    await connection.commit();
    return { conversationId };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function saveMessage(conversationId, senderId, messageText) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute(
      `INSERT INTO dm_messages (conversation_id, sender_id, message_text)
      VALUES (?, ?, ?)`,
      [conversationId, senderId, messageText]
    );
    await connection.execute(
      'UPDATE dm_conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [conversationId]
    );
    await connection.commit();
    return result.insertId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function markConversationMessagesRead(conversationId, readerId) {
  await pool.execute(
    `UPDATE dm_messages
    SET is_read = 1
    WHERE conversation_id = ? AND sender_id <> ? AND is_read = 0`,
    [conversationId, readerId]
  );
}

export async function getMessageById(messageId) {
  const [rows] = await pool.execute(
    `SELECT id, conversation_id AS conversationId, sender_id AS senderId,
      message_text AS messageText, created_at AS createdAt, is_read AS isRead
    FROM dm_messages WHERE id = ? LIMIT 1`,
    [messageId]
  );
  return rows[0] || null;
}

export async function updatePresence(userId) {
  await pool.execute(
    `INSERT INTO dm_student_presence (user_id, last_seen)
    VALUES (?, CURRENT_TIMESTAMP)
    ON DUPLICATE KEY UPDATE last_seen = CURRENT_TIMESTAMP`,
    [userId]
  );
}

export async function getAdminMessageStats() {
  const [[totals]] = await pool.execute(
    `SELECT
      (SELECT COUNT(*) FROM dm_conversations) AS totalConversations,
      (SELECT COUNT(*) FROM dm_messages) AS totalMessages,
      (SELECT COUNT(*) FROM dm_conversations
        WHERE updated_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) AS activeConversations`
  );
  const [students] = await pool.execute(
    `SELECT student.id, student.name, student.profile_picture AS profilePicture,
      COUNT(DISTINCT participant.conversation_id) AS conversationCount,
      COUNT(DISTINCT message.id) AS messageCount
    FROM users AS student
    INNER JOIN dm_conversation_participants AS participant ON participant.user_id = student.id
    LEFT JOIN dm_messages AS message ON message.conversation_id = participant.conversation_id
    WHERE UPPER(student.role) = 'STUDENT'
    GROUP BY student.id, student.name, student.profile_picture
    ORDER BY messageCount DESC, student.name
    LIMIT 20`
  );

  return {
    totalConversations: Number(totals.totalConversations || 0),
    totalMessages: Number(totals.totalMessages || 0),
    activeConversations: Number(totals.activeConversations || 0),
    students: students.map((student) => ({
      id: student.id,
      name: student.name,
      profilePicture: student.profilePicture,
      conversationCount: Number(student.conversationCount || 0),
      messageCount: Number(student.messageCount || 0),
    })),
  };
}

export async function isAdmin(userId) {
  const [rows] = await pool.execute(
    "SELECT id FROM users WHERE id = ? AND UPPER(role) = 'SUPER_ADMIN' LIMIT 1",
    [userId]
  );
  return rows.length > 0;
}
