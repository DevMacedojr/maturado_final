/**
 * Modelo para gerenciamento de contatos
 * Responsável por todas as operações relacionadas aos contatos
 */

import database from '../config/database.js';

class Contact {
  /**
   * Cria um novo contato
   * @param {Object} contactData - Dados do contato
   * @returns {Promise<Object>} Contato criado
   */
  static async create(contactData) {
    const { phone, name, email, tags = [] } = contactData;

    // Validar e formatar número de telefone
    const formattedPhone = this.formatPhone(phone);
    
    const result = await database.run(`
      INSERT INTO contacts (phone, name, email, tags)
      VALUES (?, ?, ?, ?)
    `, [formattedPhone, name, email, JSON.stringify(tags)]);

    return await this.findById(result.id);
  }

  /**
   * Busca contato por ID
   * @param {number} id - ID do contato
   * @returns {Promise<Object|null>} Contato encontrado
   */
  static async findById(id) {
    const contact = await database.get('SELECT * FROM contacts WHERE id = ?', [id]);
    if (contact && contact.tags) {
      contact.tags = JSON.parse(contact.tags);
    }
    return contact;
  }

  /**
   * Busca contato por telefone
   * @param {string} phone - Número de telefone
   * @returns {Promise<Object|null>} Contato encontrado
   */
  static async findByPhone(phone) {
    const formattedPhone = this.formatPhone(phone);
    const contact = await database.get('SELECT * FROM contacts WHERE phone = ?', [formattedPhone]);
    if (contact && contact.tags) {
      contact.tags = JSON.parse(contact.tags);
    }
    return contact;
  }

  /**
   * Lista todos os contatos com filtros opcionais
   * @param {Object} filters - Filtros de busca
   * @returns {Promise<Array>} Lista de contatos
   */
  static async findAll(filters = {}) {
    let sql = 'SELECT * FROM contacts WHERE 1=1';
    const params = [];

    if (filters.is_active !== undefined) {
      sql += ' AND is_active = ?';
      params.push(filters.is_active ? 1 : 0);
    }

    if (filters.search) {
      sql += ' AND (name LIKE ? OR phone LIKE ? OR email LIKE ?)';
      const searchTerm = `%${filters.search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    if (filters.tag) {
      sql += ' AND tags LIKE ?';
      params.push(`%"${filters.tag}"%`);
    }

    sql += ' ORDER BY created_at DESC';

    if (filters.limit) {
      sql += ' LIMIT ?';
      params.push(filters.limit);
    }

    if (filters.offset) {
      sql += ' OFFSET ?';
      params.push(filters.offset);
    }

    const contacts = await database.all(sql, params);
    return contacts.map(contact => {
      if (contact.tags) {
        contact.tags = JSON.parse(contact.tags);
      }
      return contact;
    });
  }

  /**
   * Atualiza um contato
   * @param {number} id - ID do contato
   * @param {Object} updateData - Dados para atualização
   * @returns {Promise<Object|null>} Contato atualizado
   */
  static async update(id, updateData) {
    const allowedFields = ['phone', 'name', 'email', 'tags', 'is_active'];
    const fields = [];
    const values = [];

    Object.keys(updateData).forEach(key => {
      if (allowedFields.includes(key)) {
        if (key === 'phone') {
          fields.push(`${key} = ?`);
          values.push(this.formatPhone(updateData[key]));
        } else if (key === 'tags') {
          fields.push(`${key} = ?`);
          values.push(JSON.stringify(updateData[key]));
        } else {
          fields.push(`${key} = ?`);
          values.push(updateData[key]);
        }
      }
    });

    if (fields.length === 0) {
      throw new Error('Nenhum campo válido para atualização');
    }

    // Adicionar updated_at
    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const sql = `UPDATE contacts SET ${fields.join(', ')} WHERE id = ?`;
    await database.run(sql, values);

    return await this.findById(id);
  }

  /**
   * Exclui um contato
   * @param {number} id - ID do contato
   * @returns {Promise<boolean>} Sucesso da operação
   */
  static async delete(id) {
    const result = await database.run('DELETE FROM contacts WHERE id = ?', [id]);
    return result.changes > 0;
  }

  /**
   * Importa múltiplos contatos
   * @param {Array} contactsData - Array de dados de contatos
   * @returns {Promise<Object>} Resultado da importação
   */
  static async bulkImport(contactsData) {
    const results = {
      imported: 0,
      updated: 0,
      errors: []
    };

    for (const contactData of contactsData) {
      try {
        const { phone, name, email, tags = [] } = contactData;
        const formattedPhone = this.formatPhone(phone);

        // Verificar se o contato já existe
        const existing = await this.findByPhone(formattedPhone);

        if (existing) {
          // Atualizar contato existente
          await this.update(existing.id, { name, email, tags });
          results.updated++;
        } else {
          // Criar novo contato
          await this.create({ phone: formattedPhone, name, email, tags });
          results.imported++;
        }
      } catch (error) {
        results.errors.push({
          contact: contactData,
          error: error.message
        });
      }
    }

    return results;
  }

  /**
   * Adiciona tags a um contato
   * @param {number} id - ID do contato
   * @param {Array} newTags - Tags para adicionar
   * @returns {Promise<Object|null>} Contato atualizado
   */
  static async addTags(id, newTags) {
    const contact = await this.findById(id);
    if (!contact) {
      throw new Error('Contato não encontrado');
    }

    const currentTags = contact.tags || [];
    const uniqueTags = [...new Set([...currentTags, ...newTags])];

    return await this.update(id, { tags: uniqueTags });
  }

  /**
   * Remove tags de um contato
   * @param {number} id - ID do contato
   * @param {Array} tagsToRemove - Tags para remover
   * @returns {Promise<Object|null>} Contato atualizado
   */
  static async removeTags(id, tagsToRemove) {
    const contact = await this.findById(id);
    if (!contact) {
      throw new Error('Contato não encontrado');
    }

    const currentTags = contact.tags || [];
    const filteredTags = currentTags.filter(tag => !tagsToRemove.includes(tag));

    return await this.update(id, { tags: filteredTags });
  }

  /**
   * Busca contatos por tags
   * @param {Array} tags - Tags para buscar
   * @param {string} operator - Operador lógico ('AND' ou 'OR')
   * @returns {Promise<Array>} Lista de contatos
   */
  static async findByTags(tags, operator = 'OR') {
    let sql = 'SELECT * FROM contacts WHERE is_active = 1';
    const params = [];

    if (operator === 'AND') {
      // Todos as tags devem estar presentes
      for (const tag of tags) {
        sql += ' AND tags LIKE ?';
        params.push(`%"${tag}"%`);
      }
    } else {
      // Pelo menos uma tag deve estar presente
      const tagConditions = tags.map(() => 'tags LIKE ?').join(' OR ');
      sql += ` AND (${tagConditions})`;
      tags.forEach(tag => params.push(`%"${tag}"%`));
    }

    sql += ' ORDER BY name ASC';

    const contacts = await database.all(sql, params);
    return contacts.map(contact => {
      if (contact.tags) {
        contact.tags = JSON.parse(contact.tags);
      }
      return contact;
    });
  }

  /**
   * Obtém todas as tags únicas
   * @returns {Promise<Array>} Lista de tags
   */
  static async getAllTags() {
    const contacts = await database.all('SELECT tags FROM contacts WHERE tags IS NOT NULL AND tags != "[]"');
    const allTags = new Set();

    contacts.forEach(contact => {
      try {
        const tags = JSON.parse(contact.tags);
        tags.forEach(tag => allTags.add(tag));
      } catch (error) {
        // Ignorar tags inválidas
      }
    });

    return Array.from(allTags).sort();
  }

  /**
   * Atualiza a data da última mensagem
   * @param {number} id - ID do contato
   * @returns {Promise<void>}
   */
  static async updateLastMessage(id) {
    await database.run(`
      UPDATE contacts 
      SET last_message_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [id]);
  }

  /**
   * Obtém estatísticas dos contatos
   * @returns {Promise<Object>} Estatísticas
   */
  static async getStats() {
    const stats = await database.get(`
      SELECT 
        COUNT(*) as total_contacts,
        SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_contacts,
        SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as inactive_contacts,
        COUNT(DISTINCT CASE WHEN last_message_at IS NOT NULL THEN id END) as contacted_count
      FROM contacts
    `);

    return {
      total_contacts: stats.total_contacts || 0,
      active_contacts: stats.active_contacts || 0,
      inactive_contacts: stats.inactive_contacts || 0,
      contacted_count: stats.contacted_count || 0
    };
  }

  /**
   * Formata número de telefone para padrão brasileiro
   * @param {string} phone - Número de telefone
   * @returns {string} Número formatado
   */
  static formatPhone(phone) {
    if (!phone) return null;

    // Remove todos os caracteres não numéricos
    let cleaned = phone.replace(/\D/g, '');

    // Se começar com 55 (código do Brasil), remove
    if (cleaned.startsWith('55') && cleaned.length > 11) {
      cleaned = cleaned.substring(2);
    }

    // Se não tem 11 dígitos, adiciona 9 no início (celular)
    if (cleaned.length === 10 && !cleaned.startsWith('11')) {
      cleaned = cleaned.substring(0, 2) + '9' + cleaned.substring(2);
    }

    // Validar formato brasileiro (11 dígitos)
    if (cleaned.length !== 11) {
      throw new Error('Número de telefone inválido. Use o formato: (XX) 9XXXX-XXXX');
    }

    return cleaned;
  }

  /**
   * Valida formato de telefone
   * @param {string} phone - Número de telefone
   * @returns {boolean} Válido ou não
   */
  static isValidPhone(phone) {
    try {
      this.formatPhone(phone);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Desativa contatos em lote
   * @param {Array} ids - IDs dos contatos
   * @returns {Promise<number>} Número de contatos desativados
   */
  static async bulkDeactivate(ids) {
    const placeholders = ids.map(() => '?').join(',');
    const result = await database.run(`
      UPDATE contacts 
      SET is_active = 0, updated_at = CURRENT_TIMESTAMP
      WHERE id IN (${placeholders})
    `, ids);

    return result.changes;
  }

  /**
   * Ativa contatos em lote
   * @param {Array} ids - IDs dos contatos
   * @returns {Promise<number>} Número de contatos ativados
   */
  static async bulkActivate(ids) {
    const placeholders = ids.map(() => '?').join(',');
    const result = await database.run(`
      UPDATE contacts 
      SET is_active = 1, updated_at = CURRENT_TIMESTAMP
      WHERE id IN (${placeholders})
    `, ids);

    return result.changes;
  }
}

export default Contact;
