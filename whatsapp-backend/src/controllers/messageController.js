/**
 * Controlador para gerenciamento de mensagens
 * Responsável por processar requisições relacionadas às mensagens
 */

import Message from '../models/Message.js';
import { validationResult } from 'express-validator';

class MessageController {
  /**
   * Lista todas as mensagens
   * GET /api/messages
   */
  static async index(req, res) {
    try {
      const { 
        campaign_id,
        contact_id,
        status,
        phone,
        date_from,
        date_to,
        limit,
        page = 1 
      } = req.query;
      
      const filters = {
        campaign_id: campaign_id ? parseInt(campaign_id) : undefined,
        contact_id: contact_id ? parseInt(contact_id) : undefined,
        status,
        phone,
        date_from,
        date_to,
        limit: limit ? parseInt(limit) : undefined,
        offset: limit ? (parseInt(page) - 1) * parseInt(limit) : undefined
      };

      const messages = await Message.findAll(filters);

      res.json({
        success: true,
        data: messages,
        pagination: {
          page: parseInt(page),
          limit: limit ? parseInt(limit) : null,
          total: messages.length
        }
      });
    } catch (error) {
      console.error('Erro ao listar mensagens:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Busca uma mensagem específica
   * GET /api/messages/:id
   */
  static async show(req, res) {
    try {
      const { id } = req.params;
      const message = await Message.findById(id);

      if (!message) {
        return res.status(404).json({
          success: false,
          message: 'Mensagem não encontrada'
        });
      }

      res.json({
        success: true,
        data: message
      });
    } catch (error) {
      console.error('Erro ao buscar mensagem:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Cria uma nova mensagem
   * POST /api/messages
   */
  static async create(req, res) {
    try {
      // Verificar erros de validação
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Dados inválidos',
          errors: errors.array()
        });
      }

      const messageData = req.body;
      const message = await Message.create(messageData);

      res.status(201).json({
        success: true,
        message: 'Mensagem criada com sucesso',
        data: message
      });
    } catch (error) {
      console.error('Erro ao criar mensagem:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Atualiza uma mensagem
   * PUT /api/messages/:id
   */
  static async update(req, res) {
    try {
      // Verificar erros de validação
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Dados inválidos',
          errors: errors.array()
        });
      }

      const { id } = req.params;
      const updateData = req.body;

      const message = await Message.update(id, updateData);

      if (!message) {
        return res.status(404).json({
          success: false,
          message: 'Mensagem não encontrada'
        });
      }

      res.json({
        success: true,
        message: 'Mensagem atualizada com sucesso',
        data: message
      });
    } catch (error) {
      console.error('Erro ao atualizar mensagem:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Marca mensagem como enviada
   * POST /api/messages/:id/mark-sent
   */
  static async markAsSent(req, res) {
    try {
      const { id } = req.params;
      const { whatsapp_message_id } = req.body;

      const message = await Message.markAsSent(id, whatsapp_message_id);

      if (!message) {
        return res.status(404).json({
          success: false,
          message: 'Mensagem não encontrada'
        });
      }

      res.json({
        success: true,
        message: 'Mensagem marcada como enviada',
        data: message
      });
    } catch (error) {
      console.error('Erro ao marcar mensagem como enviada:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Marca mensagem como entregue
   * POST /api/messages/:id/mark-delivered
   */
  static async markAsDelivered(req, res) {
    try {
      const { id } = req.params;
      const message = await Message.markAsDelivered(id);

      if (!message) {
        return res.status(404).json({
          success: false,
          message: 'Mensagem não encontrada'
        });
      }

      res.json({
        success: true,
        message: 'Mensagem marcada como entregue',
        data: message
      });
    } catch (error) {
      console.error('Erro ao marcar mensagem como entregue:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Marca mensagem como falhada
   * POST /api/messages/:id/mark-failed
   */
  static async markAsFailed(req, res) {
    try {
      const { id } = req.params;
      const { error_message } = req.body;

      if (!error_message) {
        return res.status(400).json({
          success: false,
          message: 'Mensagem de erro é obrigatória'
        });
      }

      const message = await Message.markAsFailed(id, error_message);

      if (!message) {
        return res.status(404).json({
          success: false,
          message: 'Mensagem não encontrada'
        });
      }

      res.json({
        success: true,
        message: 'Mensagem marcada como falhada',
        data: message
      });
    } catch (error) {
      console.error('Erro ao marcar mensagem como falhada:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Lista mensagens pendentes
   * GET /api/messages/pending
   */
  static async getPendingMessages(req, res) {
    try {
      const { limit = 50 } = req.query;
      const messages = await Message.findPendingMessages(parseInt(limit));

      res.json({
        success: true,
        data: messages
      });
    } catch (error) {
      console.error('Erro ao buscar mensagens pendentes:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Lista mensagens para retry
   * GET /api/messages/retry
   */
  static async getMessagesForRetry(req, res) {
    try {
      const { max_retries = 3, limit = 50 } = req.query;
      const messages = await Message.findMessagesForRetry(
        parseInt(max_retries), 
        parseInt(limit)
      );

      res.json({
        success: true,
        data: messages
      });
    } catch (error) {
      console.error('Erro ao buscar mensagens para retry:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Obtém estatísticas de mensagens
   * GET /api/messages/stats
   */
  static async getStats(req, res) {
    try {
      const { campaign_id, date_from, date_to } = req.query;
      
      const filters = {
        campaign_id: campaign_id ? parseInt(campaign_id) : undefined,
        date_from,
        date_to
      };

      const stats = await Message.getStats(filters);

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Erro ao buscar estatísticas de mensagens:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Obtém estatísticas por período
   * GET /api/messages/stats/by-period
   */
  static async getStatsByPeriod(req, res) {
    try {
      const { period = 'day', limit = 30 } = req.query;
      const stats = await Message.getStatsByPeriod(period, parseInt(limit));

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Erro ao buscar estatísticas por período:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Lista mensagens por campanha
   * GET /api/messages/by-campaign/:campaignId
   */
  static async getByCampaign(req, res) {
    try {
      const { campaignId } = req.params;
      const { status, limit } = req.query;

      const filters = {
        status,
        limit: limit ? parseInt(limit) : undefined
      };

      const messages = await Message.findByCampaign(parseInt(campaignId), filters);

      res.json({
        success: true,
        data: messages
      });
    } catch (error) {
      console.error('Erro ao buscar mensagens por campanha:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Lista mensagens por contato
   * GET /api/messages/by-contact/:contactId
   */
  static async getByContact(req, res) {
    try {
      const { contactId } = req.params;
      const { status, limit } = req.query;

      const filters = {
        status,
        limit: limit ? parseInt(limit) : undefined
      };

      const messages = await Message.findByContact(parseInt(contactId), filters);

      res.json({
        success: true,
        data: messages
      });
    } catch (error) {
      console.error('Erro ao buscar mensagens por contato:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Conta mensagens por status
   * GET /api/messages/count-by-status
   */
  static async countByStatus(req, res) {
    try {
      const { campaign_id, date_from, date_to } = req.query;
      
      const filters = {
        campaign_id: campaign_id ? parseInt(campaign_id) : undefined,
        date_from,
        date_to
      };

      const counts = await Message.countByStatus(filters);

      res.json({
        success: true,
        data: counts
      });
    } catch (error) {
      console.error('Erro ao contar mensagens por status:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Lista mensagens recentes
   * GET /api/messages/recent
   */
  static async getRecentMessages(req, res) {
    try {
      const { limit = 50 } = req.query;
      const messages = await Message.findRecentMessages(parseInt(limit));

      res.json({
        success: true,
        data: messages
      });
    } catch (error) {
      console.error('Erro ao buscar mensagens recentes:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Limpa mensagens antigas
   * DELETE /api/messages/cleanup
   */
  static async cleanup(req, res) {
    try {
      const { days_old = 90 } = req.query;
      const deletedCount = await Message.deleteOldMessages(parseInt(days_old));

      res.json({
        success: true,
        message: `${deletedCount} mensagens antigas foram excluídas`,
        data: { deleted_count: deletedCount }
      });
    } catch (error) {
      console.error('Erro ao limpar mensagens antigas:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Exporta mensagens
   * GET /api/messages/export
   */
  static async export(req, res) {
    try {
      const { format = 'json', ...filters } = req.query;
      
      // Converter parâmetros numéricos
      if (filters.campaign_id) filters.campaign_id = parseInt(filters.campaign_id);
      if (filters.contact_id) filters.contact_id = parseInt(filters.contact_id);
      if (filters.limit) filters.limit = parseInt(filters.limit);

      const messages = await Message.findAll(filters);

      if (format === 'csv') {
        // Implementar exportação CSV se necessário
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="messages.csv"');
        res.send('CSV export not implemented yet');
      } else {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename="messages.json"');
        res.json({
          messages,
          exported_at: new Date().toISOString(),
          total: messages.length,
          filters
        });
      }
    } catch (error) {
      console.error('Erro ao exportar mensagens:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }
}

export default MessageController;
