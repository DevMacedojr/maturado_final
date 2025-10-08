/**
 * Serviço de filas para gerenciamento de mensagens
 * Responsável por gerenciar filas de mensagens e controlar taxa de envio
 */

import database from '../config/database.js';
import websocketService from './websocketService.js';

class QueueService {
  constructor() {
    this.isProcessing = false;
    this.processingInterval = null;
    this.rateLimiter = {
      messagesPerMinute: 10,
      currentMinute: new Date().getMinutes(),
      messageCount: 0,
      lastReset: new Date()
    };
    
    // Configurações padrão
    this.config = {
      processingInterval: 5000, // Verificar fila a cada 5 segundos
      maxRetries: 3,
      retryDelay: 60000, // 1 minuto entre tentativas
      batchSize: 5 // Processar até 5 mensagens por vez
    };

    this.startQueueProcessor();
  }

  /**
   * Adiciona mensagem à fila
   * @param {Object} messageData - Dados da mensagem
   * @returns {Promise<Object>} Mensagem adicionada à fila
   */
  async addToQueue(messageData) {
    try {
      const {
        campaign_id,
        contact_id,
        phone,
        message,
        priority = 1,
        scheduled_for = null,
        max_attempts = this.config.maxRetries
      } = messageData;

      const result = await database.run(`
        INSERT INTO message_queue (
          campaign_id, contact_id, phone, message, priority, 
          scheduled_for, max_attempts, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        campaign_id,
        contact_id,
        phone,
        message,
        priority,
        scheduled_for,
        max_attempts,
        new Date().toISOString()
      ]);

      const queueItem = await this.getQueueItem(result.id);

      console.log(`📥 Mensagem adicionada à fila: ID ${result.id} para ${phone}`);

      // Notificar via WebSocket
      websocketService.broadcast({
        type: 'queue_item_added',
        data: queueItem
      });

      return queueItem;

    } catch (error) {
      console.error('❌ Erro ao adicionar mensagem à fila:', error);
      throw error;
    }
  }

  /**
   * Busca item da fila por ID
   * @param {number} id - ID do item
   * @returns {Promise<Object|null>} Item da fila
   */
  async getQueueItem(id) {
    return await database.get(`
      SELECT mq.*, c.name as contact_name, camp.name as campaign_name
      FROM message_queue mq
      LEFT JOIN contacts c ON mq.contact_id = c.id
      LEFT JOIN campaigns camp ON mq.campaign_id = camp.id
      WHERE mq.id = ?
    `, [id]);
  }

  /**
   * Busca próximas mensagens da fila para processamento
   * @param {number} limit - Limite de mensagens
   * @returns {Promise<Array>} Lista de mensagens
   */
  async getNextMessages(limit = this.config.batchSize) {
    try {
      // Verificar rate limit
      const availableSlots = this.getRemainingSlots();
      const actualLimit = Math.min(limit, availableSlots);

      if (actualLimit <= 0) {
        return [];
      }

      return await database.all(`
        SELECT mq.*, c.name as contact_name, camp.name as campaign_name
        FROM message_queue mq
        LEFT JOIN contacts c ON mq.contact_id = c.id
        LEFT JOIN campaigns camp ON mq.campaign_id = camp.id
        WHERE mq.status = 'queued'
        AND (mq.scheduled_for IS NULL OR mq.scheduled_for <= datetime('now'))
        AND mq.attempts < mq.max_attempts
        ORDER BY mq.priority DESC, mq.created_at ASC
        LIMIT ?
      `, [actualLimit]);

    } catch (error) {
      console.error('❌ Erro ao buscar próximas mensagens:', error);
      return [];
    }
  }

  /**
   * Marca mensagem como processando
   * @param {number} id - ID da mensagem
   * @returns {Promise<void>}
   */
  async markAsProcessing(id) {
    await database.run(`
      UPDATE message_queue 
      SET status = 'processing', updated_at = ?
      WHERE id = ?
    `, [new Date().toISOString(), id]);
  }

  /**
   * Marca mensagem como enviada
   * @param {number} id - ID da mensagem
   * @param {string} whatsappMessageId - ID da mensagem no WhatsApp
   * @returns {Promise<void>}
   */
  async markAsSent(id, whatsappMessageId = null) {
    await database.run(`
      UPDATE message_queue 
      SET status = 'sent', updated_at = ?
      WHERE id = ?
    `, [new Date().toISOString(), id]);

    // Incrementar contador de rate limit
    this.incrementMessageCount();

    console.log(`✅ Mensagem da fila ${id} marcada como enviada`);
  }

  /**
   * Marca mensagem como falhada
   * @param {number} id - ID da mensagem
   * @param {string} errorMessage - Mensagem de erro
   * @returns {Promise<void>}
   */
  async markAsFailed(id, errorMessage) {
    const queueItem = await this.getQueueItem(id);
    if (!queueItem) return;

    const newAttempts = queueItem.attempts + 1;
    const status = newAttempts >= queueItem.max_attempts ? 'failed' : 'queued';

    await database.run(`
      UPDATE message_queue 
      SET status = ?, attempts = ?, error_message = ?, updated_at = ?
      WHERE id = ?
    `, [status, newAttempts, errorMessage, new Date().toISOString(), id]);

    if (status === 'failed') {
      console.log(`❌ Mensagem da fila ${id} marcada como falhada após ${newAttempts} tentativas`);
    } else {
      console.log(`🔄 Mensagem da fila ${id} será tentada novamente (tentativa ${newAttempts}/${queueItem.max_attempts})`);
    }
  }

  /**
   * Cancela mensagem da fila
   * @param {number} id - ID da mensagem
   * @returns {Promise<void>}
   */
  async cancelMessage(id) {
    await database.run(`
      UPDATE message_queue 
      SET status = 'cancelled', updated_at = ?
      WHERE id = ?
    `, [new Date().toISOString(), id]);

    console.log(`🛑 Mensagem da fila ${id} cancelada`);
  }

  /**
   * Inicia o processador da fila
   */
  startQueueProcessor() {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
    }

    this.processingInterval = setInterval(async () => {
      if (!this.isProcessing) {
        await this.processQueue();
      }
    }, this.config.processingInterval);

    console.log('🔄 Processador de fila iniciado');
  }

  /**
   * Para o processador da fila
   */
  stopQueueProcessor() {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = null;
    }

    console.log('⏹️ Processador de fila parado');
  }

  /**
   * Processa a fila de mensagens
   */
  async processQueue() {
    if (this.isProcessing) return;

    this.isProcessing = true;

    try {
      // Buscar próximas mensagens
      const messages = await this.getNextMessages();

      if (messages.length === 0) {
        return;
      }

      console.log(`🔄 Processando ${messages.length} mensagens da fila`);

      // Processar cada mensagem
      for (const message of messages) {
        try {
          await this.processMessage(message);
        } catch (error) {
          console.error(`❌ Erro ao processar mensagem ${message.id}:`, error);
          await this.markAsFailed(message.id, error.message);
        }
      }

    } catch (error) {
      console.error('❌ Erro no processamento da fila:', error);
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Processa uma mensagem individual
   * @param {Object} message - Dados da mensagem
   */
  async processMessage(message) {
    try {
      // Marcar como processando
      await this.markAsProcessing(message.id);

      // Aqui você integraria com o serviço de WhatsApp
      // Por enquanto, vamos simular o envio
      const success = await this.simulateMessageSending(message);

      if (success) {
        await this.markAsSent(message.id);
        
        // Notificar sucesso via WebSocket
        websocketService.notifyMessageSent({
          queue_id: message.id,
          campaign_id: message.campaign_id,
          contact_id: message.contact_id,
          phone: message.phone,
          status: 'sent',
          success: true
        });

      } else {
        throw new Error('Falha simulada no envio');
      }

    } catch (error) {
      await this.markAsFailed(message.id, error.message);
      
      // Notificar falha via WebSocket
      websocketService.notifyMessageSent({
        queue_id: message.id,
        campaign_id: message.campaign_id,
        contact_id: message.contact_id,
        phone: message.phone,
        status: 'failed',
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Simula envio de mensagem (substituir pela integração real)
   * @param {Object} message - Dados da mensagem
   * @returns {Promise<boolean>} Sucesso do envio
   */
  async simulateMessageSending(message) {
    // Simular delay de envio
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));
    
    // Simular 90% de sucesso
    return Math.random() > 0.1;
  }

  /**
   * Gerencia rate limiting
   */
  getRemainingSlots() {
    const currentMinute = new Date().getMinutes();
    
    // Reset contador se mudou de minuto
    if (currentMinute !== this.rateLimiter.currentMinute) {
      this.rateLimiter.currentMinute = currentMinute;
      this.rateLimiter.messageCount = 0;
      this.rateLimiter.lastReset = new Date();
    }

    return Math.max(0, this.rateLimiter.messagesPerMinute - this.rateLimiter.messageCount);
  }

  /**
   * Incrementa contador de mensagens
   */
  incrementMessageCount() {
    this.rateLimiter.messageCount++;
  }

  /**
   * Atualiza configuração de rate limit
   * @param {number} messagesPerMinute - Mensagens por minuto
   */
  setRateLimit(messagesPerMinute) {
    this.rateLimiter.messagesPerMinute = messagesPerMinute;
    console.log(`⚙️ Rate limit atualizado para ${messagesPerMinute} mensagens por minuto`);
  }

  /**
   * Obtém estatísticas da fila
   * @returns {Promise<Object>} Estatísticas
   */
  async getQueueStats() {
    try {
      const stats = await database.get(`
        SELECT 
          COUNT(*) as total_messages,
          SUM(CASE WHEN status = 'queued' THEN 1 ELSE 0 END) as queued_count,
          SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) as processing_count,
          SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent_count,
          SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed_count,
          SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_count
        FROM message_queue
      `);

      return {
        ...stats,
        rate_limit: {
          messages_per_minute: this.rateLimiter.messagesPerMinute,
          current_count: this.rateLimiter.messageCount,
          remaining_slots: this.getRemainingSlots(),
          last_reset: this.rateLimiter.lastReset
        },
        is_processing: this.isProcessing
      };

    } catch (error) {
      console.error('❌ Erro ao obter estatísticas da fila:', error);
      return null;
    }
  }

  /**
   * Lista mensagens da fila com filtros
   * @param {Object} filters - Filtros de busca
   * @returns {Promise<Array>} Lista de mensagens
   */
  async getQueueMessages(filters = {}) {
    try {
      let sql = `
        SELECT mq.*, c.name as contact_name, camp.name as campaign_name
        FROM message_queue mq
        LEFT JOIN contacts c ON mq.contact_id = c.id
        LEFT JOIN campaigns camp ON mq.campaign_id = camp.id
        WHERE 1=1
      `;
      const params = [];

      if (filters.status) {
        sql += ' AND mq.status = ?';
        params.push(filters.status);
      }

      if (filters.campaign_id) {
        sql += ' AND mq.campaign_id = ?';
        params.push(filters.campaign_id);
      }

      if (filters.contact_id) {
        sql += ' AND mq.contact_id = ?';
        params.push(filters.contact_id);
      }

      if (filters.phone) {
        sql += ' AND mq.phone LIKE ?';
        params.push(`%${filters.phone}%`);
      }

      sql += ' ORDER BY mq.priority DESC, mq.created_at ASC';

      if (filters.limit) {
        sql += ' LIMIT ?';
        params.push(filters.limit);
      }

      return await database.all(sql, params);

    } catch (error) {
      console.error('❌ Erro ao listar mensagens da fila:', error);
      return [];
    }
  }

  /**
   * Limpa mensagens antigas da fila
   * @param {number} daysOld - Dias de antiguidade
   * @returns {Promise<number>} Número de mensagens removidas
   */
  async cleanupOldMessages(daysOld = 7) {
    try {
      const result = await database.run(`
        DELETE FROM message_queue 
        WHERE created_at < datetime('now', '-${daysOld} days')
        AND status IN ('sent', 'failed', 'cancelled')
      `);

      console.log(`🧹 ${result.changes} mensagens antigas removidas da fila`);
      return result.changes;

    } catch (error) {
      console.error('❌ Erro ao limpar mensagens antigas:', error);
      return 0;
    }
  }

  /**
   * Reprocessa mensagens falhadas
   * @param {number} maxAge - Idade máxima em minutos
   * @returns {Promise<number>} Número de mensagens reprocessadas
   */
  async retryFailedMessages(maxAge = 60) {
    try {
      const result = await database.run(`
        UPDATE message_queue 
        SET status = 'queued', attempts = 0, error_message = NULL, updated_at = ?
        WHERE status = 'failed' 
        AND updated_at > datetime('now', '-${maxAge} minutes')
        AND attempts < max_attempts
      `, [new Date().toISOString()]);

      console.log(`🔄 ${result.changes} mensagens falhadas recolocadas na fila`);
      return result.changes;

    } catch (error) {
      console.error('❌ Erro ao reprocessar mensagens falhadas:', error);
      return 0;
    }
  }

  /**
   * Pausa processamento da fila
   */
  pauseProcessing() {
    this.stopQueueProcessor();
    console.log('⏸️ Processamento da fila pausado');
  }

  /**
   * Retoma processamento da fila
   */
  resumeProcessing() {
    this.startQueueProcessor();
    console.log('▶️ Processamento da fila retomado');
  }

  /**
   * Limpa todos os recursos
   */
  cleanup() {
    console.log('🧹 Limpando recursos do serviço de filas...');
    this.stopQueueProcessor();
  }
}

// Instância singleton do serviço de filas
const queueService = new QueueService();

export default queueService;
