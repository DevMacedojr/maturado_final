/**
 * Modelo para gerenciamento de mensagens
 * Responsável por todas as operações relacionadas às mensagens enviadas
 */

import database from '../config/database.js';

class Message {
  /**
   * Cria uma nova mensagem
   * @param {Object} messageData - Dados da mensagem
   * @returns {Promise<Object>} Mensagem criada
   */
  static async create(messageData) {
    const {
      campaign_id,
      contact_id,
      phone,
      message,
      status = 'pending'
    } = messageData;

    const result = await database.run(`
      INSERT INTO messages (campaign_id, contact_id, phone, message, status)
      VALUES (?, ?, ?, ?, ?)
    `, [campaign_id, contact_id, phone, message, status]);

    return await this.findById(result.id);
  }

  /**
   * Busca mensagem por ID
   * @param {number} id - ID da mensagem
   * @returns {Promise<Object|null>} Mensagem encontrada
   */
  static async findById(id) {
    return await database.get('SELECT * FROM messages WHERE id = ?', [id]);
  }

  /**
   * Lista todas as mensagens com filtros opcionais
   * @param {Object} filters - Filtros de busca
   * @returns {Promise<Array>} Lista de mensagens
   */
  static async findAll(filters = {}) {
    let sql = `
      SELECT m.*, c.name as contact_name, camp.name as campaign_name
      FROM messages m
      LEFT JOIN contacts c ON m.contact_id = c.id
      LEFT JOIN campaigns camp ON m.campaign_id = camp.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.campaign_id) {
      sql += ' AND m.campaign_id = ?';
      params.push(filters.campaign_id);
    }

    if (filters.contact_id) {
      sql += ' AND m.contact_id = ?';
      params.push(filters.contact_id);
    }

    if (filters.status) {
      sql += ' AND m.status = ?';
      params.push(filters.status);
    }

    if (filters.phone) {
      sql += ' AND m.phone LIKE ?';
      params.push(`%${filters.phone}%`);
    }

    if (filters.date_from) {
      sql += ' AND m.created_at >= ?';
      params.push(filters.date_from);
    }

    if (filters.date_to) {
      sql += ' AND m.created_at <= ?';
      params.push(filters.date_to);
    }

    sql += ' ORDER BY m.created_at DESC';

    if (filters.limit) {
      sql += ' LIMIT ?';
      params.push(filters.limit);
    }

    if (filters.offset) {
      sql += ' OFFSET ?';
      params.push(filters.offset);
    }

    return await database.all(sql, params);
  }

  /**
   * Atualiza uma mensagem
   * @param {number} id - ID da mensagem
   * @param {Object} updateData - Dados para atualização
   * @returns {Promise<Object|null>} Mensagem atualizada
   */
  static async update(id, updateData) {
    const allowedFields = [
      'status', 'whatsapp_message_id', 'sent_at', 'delivered_at', 
      'error_message', 'retry_count'
    ];

    const fields = [];
    const values = [];

    Object.keys(updateData).forEach(key => {
      if (allowedFields.includes(key)) {
        fields.push(`${key} = ?`);
        values.push(updateData[key]);
      }
    });

    if (fields.length === 0) {
      throw new Error('Nenhum campo válido para atualização');
    }

    // Adicionar updated_at
    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const sql = `UPDATE messages SET ${fields.join(', ')} WHERE id = ?`;
    await database.run(sql, values);

    return await this.findById(id);
  }

  /**
   * Marca mensagem como enviada
   * @param {number} id - ID da mensagem
   * @param {string} whatsappMessageId - ID da mensagem no WhatsApp
   * @returns {Promise<Object|null>} Mensagem atualizada
   */
  static async markAsSent(id, whatsappMessageId = null) {
    return await this.update(id, {
      status: 'sent',
      whatsapp_message_id: whatsappMessageId,
      sent_at: new Date().toISOString()
    });
  }

  /**
   * Marca mensagem como entregue
   * @param {number} id - ID da mensagem
   * @returns {Promise<Object|null>} Mensagem atualizada
   */
  static async markAsDelivered(id) {
    return await this.update(id, {
      status: 'delivered',
      delivered_at: new Date().toISOString()
    });
  }

  /**
   * Marca mensagem como falhada
   * @param {number} id - ID da mensagem
   * @param {string} errorMessage - Mensagem de erro
   * @returns {Promise<Object|null>} Mensagem atualizada
   */
  static async markAsFailed(id, errorMessage) {
    const message = await this.findById(id);
    const retryCount = (message?.retry_count || 0) + 1;

    return await this.update(id, {
      status: 'failed',
      error_message: errorMessage,
      retry_count: retryCount
    });
  }

  /**
   * Busca mensagens pendentes para envio
   * @param {number} limit - Limite de mensagens
   * @returns {Promise<Array>} Lista de mensagens pendentes
   */
  static async findPendingMessages(limit = 10) {
    return await database.all(`
      SELECT m.*, c.name as contact_name
      FROM messages m
      LEFT JOIN contacts c ON m.contact_id = c.id
      WHERE m.status = 'pending'
      ORDER BY m.created_at ASC
      LIMIT ?
    `, [limit]);
  }

  /**
   * Busca mensagens falhadas que podem ser reenviadas
   * @param {number} maxRetries - Número máximo de tentativas
   * @param {number} limit - Limite de mensagens
   * @returns {Promise<Array>} Lista de mensagens para retry
   */
  static async findMessagesForRetry(maxRetries = 3, limit = 10) {
    return await database.all(`
      SELECT m.*, c.name as contact_name
      FROM messages m
      LEFT JOIN contacts c ON m.contact_id = c.id
      WHERE m.status = 'failed' 
      AND m.retry_count < ?
      ORDER BY m.updated_at ASC
      LIMIT ?
    `, [maxRetries, limit]);
  }

  /**
   * Obtém estatísticas de mensagens
   * @param {Object} filters - Filtros para estatísticas
   * @returns {Promise<Object>} Estatísticas
   */
  static async getStats(filters = {}) {
    let sql = `
      SELECT 
        COUNT(*) as total_messages,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count,
        SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent_count,
        SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as delivered_count,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed_count
      FROM messages
      WHERE 1=1
    `;
    const params = [];

    if (filters.campaign_id) {
      sql += ' AND campaign_id = ?';
      params.push(filters.campaign_id);
    }

    if (filters.date_from) {
      sql += ' AND created_at >= ?';
      params.push(filters.date_from);
    }

    if (filters.date_to) {
      sql += ' AND created_at <= ?';
      params.push(filters.date_to);
    }

    const stats = await database.get(sql, params);

    return {
      total_messages: stats.total_messages || 0,
      pending_count: stats.pending_count || 0,
      sent_count: stats.sent_count || 0,
      delivered_count: stats.delivered_count || 0,
      failed_count: stats.failed_count || 0,
      success_rate: stats.total_messages > 0 
        ? ((stats.delivered_count || 0) / stats.total_messages * 100).toFixed(2)
        : 0,
      delivery_rate: stats.sent_count > 0
        ? ((stats.delivered_count || 0) / stats.sent_count * 100).toFixed(2)
        : 0
    };
  }

  /**
   * Obtém estatísticas por período
   * @param {string} period - Período ('day', 'week', 'month')
   * @param {number} limit - Limite de períodos
   * @returns {Promise<Array>} Estatísticas por período
   */
  static async getStatsByPeriod(period = 'day', limit = 30) {
    let dateFormat;
    switch (period) {
      case 'hour':
        dateFormat = '%Y-%m-%d %H:00:00';
        break;
      case 'day':
        dateFormat = '%Y-%m-%d';
        break;
      case 'week':
        dateFormat = '%Y-%W';
        break;
      case 'month':
        dateFormat = '%Y-%m';
        break;
      default:
        dateFormat = '%Y-%m-%d';
    }

    return await database.all(`
      SELECT 
        strftime('${dateFormat}', created_at) as period,
        COUNT(*) as total_messages,
        SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent_count,
        SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as delivered_count,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed_count
      FROM messages
      WHERE created_at >= datetime('now', '-${limit} ${period}s')
      GROUP BY strftime('${dateFormat}', created_at)
      ORDER BY period DESC
    `);
  }

  /**
   * Exclui mensagens antigas
   * @param {number} daysOld - Dias de antiguidade
   * @returns {Promise<number>} Número de mensagens excluídas
   */
  static async deleteOldMessages(daysOld = 90) {
    const result = await database.run(`
      DELETE FROM messages 
      WHERE created_at < datetime('now', '-${daysOld} days')
      AND status IN ('delivered', 'failed')
    `);

    return result.changes;
  }

  /**
   * Busca mensagens por campanha
   * @param {number} campaignId - ID da campanha
   * @param {Object} filters - Filtros adicionais
   * @returns {Promise<Array>} Lista de mensagens da campanha
   */
  static async findByCampaign(campaignId, filters = {}) {
    let sql = `
      SELECT m.*, c.name as contact_name, c.phone as contact_phone
      FROM messages m
      LEFT JOIN contacts c ON m.contact_id = c.id
      WHERE m.campaign_id = ?
    `;
    const params = [campaignId];

    if (filters.status) {
      sql += ' AND m.status = ?';
      params.push(filters.status);
    }

    sql += ' ORDER BY m.created_at DESC';

    if (filters.limit) {
      sql += ' LIMIT ?';
      params.push(filters.limit);
    }

    return await database.all(sql, params);
  }

  /**
   * Busca mensagens por contato
   * @param {number} contactId - ID do contato
   * @param {Object} filters - Filtros adicionais
   * @returns {Promise<Array>} Lista de mensagens do contato
   */
  static async findByContact(contactId, filters = {}) {
    let sql = `
      SELECT m.*, camp.name as campaign_name
      FROM messages m
      LEFT JOIN campaigns camp ON m.campaign_id = camp.id
      WHERE m.contact_id = ?
    `;
    const params = [contactId];

    if (filters.status) {
      sql += ' AND m.status = ?';
      params.push(filters.status);
    }

    sql += ' ORDER BY m.created_at DESC';

    if (filters.limit) {
      sql += ' LIMIT ?';
      params.push(filters.limit);
    }

    return await database.all(sql, params);
  }

  /**
   * Conta mensagens por status
   * @param {Object} filters - Filtros para contagem
   * @returns {Promise<Object>} Contagem por status
   */
  static async countByStatus(filters = {}) {
    let sql = 'SELECT status, COUNT(*) as count FROM messages WHERE 1=1';
    const params = [];

    if (filters.campaign_id) {
      sql += ' AND campaign_id = ?';
      params.push(filters.campaign_id);
    }

    if (filters.date_from) {
      sql += ' AND created_at >= ?';
      params.push(filters.date_from);
    }

    if (filters.date_to) {
      sql += ' AND created_at <= ?';
      params.push(filters.date_to);
    }

    sql += ' GROUP BY status';

    const results = await database.all(sql, params);
    const counts = {};

    results.forEach(row => {
      counts[row.status] = row.count;
    });

    return counts;
  }

  /**
   * Busca últimas mensagens enviadas
   * @param {number} limit - Limite de mensagens
   * @returns {Promise<Array>} Últimas mensagens
   */
  static async findRecentMessages(limit = 50) {
    return await database.all(`
      SELECT m.*, c.name as contact_name, camp.name as campaign_name
      FROM messages m
      LEFT JOIN contacts c ON m.contact_id = c.id
      LEFT JOIN campaigns camp ON m.campaign_id = camp.id
      WHERE m.status IN ('sent', 'delivered', 'failed')
      ORDER BY m.updated_at DESC
      LIMIT ?
    `, [limit]);
  }
}

export default Message;
