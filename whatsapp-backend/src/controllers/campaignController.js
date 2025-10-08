/**
 * Controlador para gerenciamento de campanhas
 * Responsável por processar requisições relacionadas às campanhas
 */

import Campaign from '../models/Campaign.js';
import Contact from '../models/Contact.js';
import { validationResult } from 'express-validator';

class CampaignController {
  /**
   * Lista todas as campanhas
   * GET /api/campaigns
   */
  static async index(req, res) {
    try {
      const { status, type, search, limit, page = 1 } = req.query;
      
      const filters = {
        status,
        type,
        search,
        limit: limit ? parseInt(limit) : undefined,
        offset: limit ? (parseInt(page) - 1) * parseInt(limit) : undefined
      };

      const campaigns = await Campaign.findAll(filters);
      
      // Buscar estatísticas para cada campanha
      const campaignsWithStats = await Promise.all(
        campaigns.map(async (campaign) => {
          const stats = await Campaign.getStats(campaign.id);
          return { ...campaign, stats };
        })
      );

      res.json({
        success: true,
        data: campaignsWithStats,
        pagination: {
          page: parseInt(page),
          limit: limit ? parseInt(limit) : null,
          total: campaignsWithStats.length
        }
      });
    } catch (error) {
      console.error('Erro ao listar campanhas:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Busca uma campanha específica
   * GET /api/campaigns/:id
   */
  static async show(req, res) {
    try {
      const { id } = req.params;
      const campaign = await Campaign.findById(id);

      if (!campaign) {
        return res.status(404).json({
          success: false,
          message: 'Campanha não encontrada'
        });
      }

      // Buscar estatísticas da campanha
      const stats = await Campaign.getStats(id);
      
      res.json({
        success: true,
        data: { ...campaign, stats }
      });
    } catch (error) {
      console.error('Erro ao buscar campanha:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Cria uma nova campanha
   * POST /api/campaigns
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

      const campaignData = req.body;
      const campaign = await Campaign.create(campaignData);

      res.status(201).json({
        success: true,
        message: 'Campanha criada com sucesso',
        data: campaign
      });
    } catch (error) {
      console.error('Erro ao criar campanha:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Atualiza uma campanha
   * PUT /api/campaigns/:id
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

      const campaign = await Campaign.update(id, updateData);

      if (!campaign) {
        return res.status(404).json({
          success: false,
          message: 'Campanha não encontrada'
        });
      }

      res.json({
        success: true,
        message: 'Campanha atualizada com sucesso',
        data: campaign
      });
    } catch (error) {
      console.error('Erro ao atualizar campanha:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Exclui uma campanha
   * DELETE /api/campaigns/:id
   */
  static async delete(req, res) {
    try {
      const { id } = req.params;
      const deleted = await Campaign.delete(id);

      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: 'Campanha não encontrada'
        });
      }

      res.json({
        success: true,
        message: 'Campanha excluída com sucesso'
      });
    } catch (error) {
      console.error('Erro ao excluir campanha:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Inicia uma campanha
   * POST /api/campaigns/:id/start
   */
  static async start(req, res) {
    try {
      const { id } = req.params;
      const campaign = await Campaign.start(id);

      res.json({
        success: true,
        message: 'Campanha iniciada com sucesso',
        data: campaign
      });
    } catch (error) {
      console.error('Erro ao iniciar campanha:', error);
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * Pausa uma campanha
   * POST /api/campaigns/:id/pause
   */
  static async pause(req, res) {
    try {
      const { id } = req.params;
      const campaign = await Campaign.pause(id);

      res.json({
        success: true,
        message: 'Campanha pausada com sucesso',
        data: campaign
      });
    } catch (error) {
      console.error('Erro ao pausar campanha:', error);
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * Retoma uma campanha pausada
   * POST /api/campaigns/:id/resume
   */
  static async resume(req, res) {
    try {
      const { id } = req.params;
      const campaign = await Campaign.resume(id);

      res.json({
        success: true,
        message: 'Campanha retomada com sucesso',
        data: campaign
      });
    } catch (error) {
      console.error('Erro ao retomar campanha:', error);
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * Cancela uma campanha
   * POST /api/campaigns/:id/cancel
   */
  static async cancel(req, res) {
    try {
      const { id } = req.params;
      const campaign = await Campaign.cancel(id);

      res.json({
        success: true,
        message: 'Campanha cancelada com sucesso',
        data: campaign
      });
    } catch (error) {
      console.error('Erro ao cancelar campanha:', error);
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * Adiciona contatos a uma campanha
   * POST /api/campaigns/:id/contacts
   */
  static async addContacts(req, res) {
    try {
      const { id } = req.params;
      const { contact_ids, phone_numbers, tags } = req.body;

      let contactIds = [];

      // Se foram fornecidos IDs de contatos
      if (contact_ids && contact_ids.length > 0) {
        contactIds = contact_ids;
      }

      // Se foram fornecidos números de telefone
      if (phone_numbers && phone_numbers.length > 0) {
        for (const phone of phone_numbers) {
          let contact = await Contact.findByPhone(phone);
          if (!contact) {
            // Criar contato se não existir
            contact = await Contact.create({ phone });
          }
          contactIds.push(contact.id);
        }
      }

      // Se foram fornecidas tags, buscar contatos por tags
      if (tags && tags.length > 0) {
        const contactsByTags = await Contact.findByTags(tags, 'OR');
        const tagContactIds = contactsByTags.map(c => c.id);
        contactIds = [...new Set([...contactIds, ...tagContactIds])];
      }

      if (contactIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Nenhum contato válido fornecido'
        });
      }

      const addedCount = await Campaign.addContacts(id, contactIds);

      res.json({
        success: true,
        message: `${addedCount} contatos adicionados à campanha`,
        data: { added_count: addedCount }
      });
    } catch (error) {
      console.error('Erro ao adicionar contatos à campanha:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Remove contatos de uma campanha
   * DELETE /api/campaigns/:id/contacts
   */
  static async removeContacts(req, res) {
    try {
      const { id } = req.params;
      const { contact_ids } = req.body;

      if (!contact_ids || contact_ids.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'IDs de contatos são obrigatórios'
        });
      }

      const removedCount = await Campaign.removeContacts(id, contact_ids);

      res.json({
        success: true,
        message: `${removedCount} contatos removidos da campanha`,
        data: { removed_count: removedCount }
      });
    } catch (error) {
      console.error('Erro ao remover contatos da campanha:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Lista contatos de uma campanha
   * GET /api/campaigns/:id/contacts
   */
  static async getContacts(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.query;

      const contacts = await Campaign.getContacts(id, { status });

      res.json({
        success: true,
        data: contacts
      });
    } catch (error) {
      console.error('Erro ao buscar contatos da campanha:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Obtém estatísticas de uma campanha
   * GET /api/campaigns/:id/stats
   */
  static async getStats(req, res) {
    try {
      const { id } = req.params;
      const stats = await Campaign.getStats(id);

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Erro ao buscar estatísticas da campanha:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Duplica uma campanha
   * POST /api/campaigns/:id/duplicate
   */
  static async duplicate(req, res) {
    try {
      const { id } = req.params;
      const { name } = req.body;

      const originalCampaign = await Campaign.findById(id);
      if (!originalCampaign) {
        return res.status(404).json({
          success: false,
          message: 'Campanha não encontrada'
        });
      }

      // Criar nova campanha baseada na original
      const newCampaignData = {
        name: name || `${originalCampaign.name} (Cópia)`,
        description: originalCampaign.description,
        message: originalCampaign.message,
        type: originalCampaign.type,
        interval_min: originalCampaign.interval_min,
        interval_max: originalCampaign.interval_max,
        max_messages_per_minute: originalCampaign.max_messages_per_minute
      };

      const newCampaign = await Campaign.create(newCampaignData);

      // Copiar contatos da campanha original
      const originalContacts = await Campaign.getContacts(id);
      if (originalContacts.length > 0) {
        const contactIds = originalContacts.map(c => c.id);
        await Campaign.addContacts(newCampaign.id, contactIds);
      }

      res.status(201).json({
        success: true,
        message: 'Campanha duplicada com sucesso',
        data: newCampaign
      });
    } catch (error) {
      console.error('Erro ao duplicar campanha:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Exporta dados de uma campanha
   * GET /api/campaigns/:id/export
   */
  static async export(req, res) {
    try {
      const { id } = req.params;
      const { format = 'json' } = req.query;

      const campaign = await Campaign.findById(id);
      if (!campaign) {
        return res.status(404).json({
          success: false,
          message: 'Campanha não encontrada'
        });
      }

      const contacts = await Campaign.getContacts(id);
      const stats = await Campaign.getStats(id);

      const exportData = {
        campaign,
        contacts,
        stats,
        exported_at: new Date().toISOString()
      };

      if (format === 'csv') {
        // Implementar exportação CSV se necessário
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="campaign_${id}.csv"`);
        // Aqui você implementaria a conversão para CSV
        res.send('CSV export not implemented yet');
      } else {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="campaign_${id}.json"`);
        res.json(exportData);
      }
    } catch (error) {
      console.error('Erro ao exportar campanha:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }
}

export default CampaignController;
