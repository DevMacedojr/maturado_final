/**
 * Modelo para gerenciamento de campanhas
 * Responsável por todas as operações relacionadas às campanhas de mensagens
 */

import database from '../config/database.js';

class Campaign {
  /**
   * Cria uma nova campanha
   * @param {Object} campaignData - Dados da campanha
   * @returns {Promise<Object>} Campanha criada
   */
  static async create(campaignData) {
    const {
      name,
      description,
      message,
      type = 'maturation',
      scheduled_at,
      interval_min = 6000,
      interval_max = 10000,
      max_messages_per_minute = 10
    } = campaignData;

    const result = await database.run(`
      INSERT INTO campaigns (
        name, description, message, type, scheduled_at,
        interval_min, interval_max, max_messages_per_minute
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      name, description, message, type, scheduled_at,
      interval_min, interval_max, max_messages_per_minute
    ]);

    return await this.findById(result.id);
  }

  /**
   * Busca campanha por ID
   * @param {number} id - ID da campanha
   * @returns {Promise<Object|null>} Campanha encontrada
   */
  static async findById(id) {
    return await database.get('SELECT * FROM campaigns WHERE id = ?', [id]);
  }

  /**
   * Lista todas as campanhas com filtros opcionais
   * @param {Object} filters - Filtros de busca
   * @returns {Promise<Array>} Lista de campanhas
   */
  static async findAll(filters = {}) {
    let sql = 'SELECT * FROM campaigns WHERE 1=1';
    const params = [];

    if (filters.status) {
      sql += ' AND status = ?';
      params.push(filters.status);
    }

    if (filters.type) {
      sql += ' AND type = ?';
      params.push(filters.type);
    }

    if (filters.search) {
      sql += ' AND (name LIKE ? OR description LIKE ?)';
      params.push(`%${filters.search}%`, `%${filters.search}%`);
    }

    sql += ' ORDER BY created_at DESC';

    if (filters.limit) {
      sql += ' LIMIT ?';
      params.push(filters.limit);
    }

    return await database.all(sql, params);
  }

  /**
   * Atualiza uma campanha
   * @param {number} id - ID da campanha
   * @param {Object} updateData - Dados para atualização
   * @returns {Promise<Object|null>} Campanha atualizada
   */
  static async update(id, updateData) {
    const allowedFields = [
      'name', 'description', 'message', 'status', 'scheduled_at',
      'interval_min', 'interval_max', 'max_messages_per_minute'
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

    const sql = `UPDATE campaigns SET ${fields.join(', ')} WHERE id = ?`;
    await database.run(sql, values);

    return await this.findById(id);
  }

  /**
   * Exclui uma campanha
   * @param {number} id - ID da campanha
   * @returns {Promise<boolean>} Sucesso da operação
   */
  static async delete(id) {
    const result = await database.run('DELETE FROM campaigns WHERE id = ?', [id]);
    return result.changes > 0;
  }

  /**
   * Inicia uma campanha
   * @param {number} id - ID da campanha
   * @returns {Promise<Object|null>} Campanha atualizada
   */
  static async start(id) {
    const campaign = await this.findById(id);
    if (!campaign) {
      throw new Error('Campanha não encontrada');
    }

    if (campaign.status !== 'draft' && campaign.status !== 'scheduled') {
      throw new Error('Campanha não pode ser iniciada no status atual');
    }

    return await this.update(id, {
      status: 'running',
      started_at: new Date().toISOString()
    });
  }

  /**
   * Pausa uma campanha
   * @param {number} id - ID da campanha
   * @returns {Promise<Object|null>} Campanha atualizada
   */
  static async pause(id) {
    const campaign = await this.findById(id);
    if (!campaign) {
      throw new Error('Campanha não encontrada');
    }

    if (campaign.status !== 'running') {
      throw new Error('Apenas campanhas em execução podem ser pausadas');
    }

    return await this.update(id, { status: 'paused' });
  }

  /**
   * Retoma uma campanha pausada
   * @param {number} id - ID da campanha
   * @returns {Promise<Object|null>} Campanha atualizada
   */
  static async resume(id) {
    const campaign = await this.findById(id);
    if (!campaign) {
      throw new Error('Campanha não encontrada');
    }

    if (campaign.status !== 'paused') {
      throw new Error('Apenas campanhas pausadas podem ser retomadas');
    }

    return await this.update(id, { status: 'running' });
  }

  /**
   * Cancela uma campanha
   * @param {number} id - ID da campanha
   * @returns {Promise<Object|null>} Campanha atualizada
   */
  static async cancel(id) {
    const campaign = await this.findById(id);
    if (!campaign) {
      throw new Error('Campanha não encontrada');
    }

    if (campaign.status === 'completed' || campaign.status === 'cancelled') {
      throw new Error('Campanha já foi finalizada');
    }

    return await this.update(id, { status: 'cancelled' });
  }

  /**
   * Completa uma campanha
   * @param {number} id - ID da campanha
   * @returns {Promise<Object|null>} Campanha atualizada
   */
  static async complete(id) {
    return await this.update(id, {
      status: 'completed',
      completed_at: new Date().toISOString()
    });
  }

  /**
   * Adiciona contatos a uma campanha
   * @param {number} campaignId - ID da campanha
   * @param {Array} contactIds - IDs dos contatos
   * @returns {Promise<number>} Número de contatos adicionados
   */
  static async addContacts(campaignId, contactIds) {
    const queries = contactIds.map(contactId => ({
      sql: 'INSERT OR IGNORE INTO campaign_contacts (campaign_id, contact_id) VALUES (?, ?)',
      params: [campaignId, contactId]
    }));

    const results = await database.transaction(queries);
    const addedCount = results.reduce((sum, result) => sum + result.changes, 0);

    // Atualizar contador total de contatos na campanha
    await database.run(`
      UPDATE campaigns 
      SET total_contacts = (
        SELECT COUNT(*) FROM campaign_contacts WHERE campaign_id = ?
      )
      WHERE id = ?
    `, [campaignId, campaignId]);

    return addedCount;
  }

  /**
   * Remove contatos de uma campanha
   * @param {number} campaignId - ID da campanha
   * @param {Array} contactIds - IDs dos contatos
   * @returns {Promise<number>} Número de contatos removidos
   */
  static async removeContacts(campaignId, contactIds) {
    const placeholders = contactIds.map(() => '?').join(',');
    const result = await database.run(`
      DELETE FROM campaign_contacts 
      WHERE campaign_id = ? AND contact_id IN (${placeholders})
    `, [campaignId, ...contactIds]);

    // Atualizar contador total de contatos na campanha
    await database.run(`
      UPDATE campaigns 
      SET total_contacts = (
        SELECT COUNT(*) FROM campaign_contacts WHERE campaign_id = ?
      )
      WHERE id = ?
    `, [campaignId, campaignId]);

    return result.changes;
  }

  /**
   * Obtém contatos de uma campanha
   * @param {number} campaignId - ID da campanha
   * @param {Object} filters - Filtros de busca
   * @returns {Promise<Array>} Lista de contatos da campanha
   */
  static async getContacts(campaignId, filters = {}) {
    let sql = `
      SELECT c.*, cc.status as campaign_status, cc.sent_at, cc.delivered_at, cc.error_message
      FROM contacts c
      JOIN campaign_contacts cc ON c.id = cc.contact_id
      WHERE cc.campaign_id = ?
    `;
    const params = [campaignId];

    if (filters.status) {
      sql += ' AND cc.status = ?';
      params.push(filters.status);
    }

    sql += ' ORDER BY cc.created_at DESC';

    return await database.all(sql, params);
  }

  /**
   * Obtém estatísticas de uma campanha
   * @param {number} campaignId - ID da campanha
   * @returns {Promise<Object>} Estatísticas da campanha
   */
  static async getStats(campaignId) {
    const stats = await database.get(`
      SELECT 
        COUNT(*) as total_contacts,
        SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent_count,
        SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as delivered_count,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed_count,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count
      FROM campaign_contacts 
      WHERE campaign_id = ?
    `, [campaignId]);

    return {
      total_contacts: stats.total_contacts || 0,
      sent_count: stats.sent_count || 0,
      delivered_count: stats.delivered_count || 0,
      failed_count: stats.failed_count || 0,
      pending_count: stats.pending_count || 0,
      success_rate: stats.total_contacts > 0 
        ? ((stats.delivered_count || 0) / stats.total_contacts * 100).toFixed(2)
        : 0
    };
  }

  /**
   * Atualiza contadores de uma campanha
   * @param {number} campaignId - ID da campanha
   * @returns {Promise<void>}
   */
  static async updateCounters(campaignId) {
    await database.run(`
      UPDATE campaigns 
      SET 
        sent_count = (SELECT COUNT(*) FROM campaign_contacts WHERE campaign_id = ? AND status = 'sent'),
        delivered_count = (SELECT COUNT(*) FROM campaign_contacts WHERE campaign_id = ? AND status = 'delivered'),
        failed_count = (SELECT COUNT(*) FROM campaign_contacts WHERE campaign_id = ? AND status = 'failed'),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [campaignId, campaignId, campaignId, campaignId]);
  }

  /**
   * Busca campanhas agendadas que devem ser iniciadas
   * @returns {Promise<Array>} Campanhas para iniciar
   */
  static async findScheduledToStart() {
    return await database.all(`
      SELECT * FROM campaigns 
      WHERE status = 'scheduled' 
      AND scheduled_at <= datetime('now')
      ORDER BY scheduled_at ASC
    `);
  }
}

export default Campaign;
