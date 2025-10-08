const Campaign = require('../models/Campaign');
const campaignService = require('../services/campaignService');
const { validationResult } = require('express-validator');

/**
 * Controlador para operações do Disparador
 * Gerencia campanhas de disparo em massa de mensagens WhatsApp
 */
class DisparadorController {
  /**
   * Inicia uma campanha de disparo
   */
  async start(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Dados inválidos',
          errors: errors.array()
        });
      }

      const { campaignId, numbers, messages, settings, scheduleAt } = req.body;

      // Criar campanha no banco
      const campaign = await Campaign.create({
        id: campaignId,
        name: `Campanha Disparador - ${new Date().toLocaleString()}`,
        type: 'disparador',
        status: 'running',
        settings: JSON.stringify(settings),
        scheduledAt: scheduleAt ? new Date(scheduleAt) : null
      });

      // Iniciar processamento da campanha
      await campaignService.startCampaign({
        campaignId,
        type: 'disparador',
        numbers,
        messages,
        settings
      });

      res.json({
        success: true,
        message: 'Campanha de disparo iniciada com sucesso',
        data: {
          campaignId,
          status: 'running',
          createdAt: campaign.createdAt
        }
      });

    } catch (error) {
      console.error('Erro ao iniciar disparador:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Pausa uma campanha de disparo
   */
  async pause(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Dados inválidos',
          errors: errors.array()
        });
      }

      const { campaignId } = req.body;

      // Pausar campanha
      await campaignService.pauseCampaign(campaignId);
      
      // Atualizar status no banco
      await Campaign.updateStatus(campaignId, 'paused');

      res.json({
        success: true,
        message: 'Campanha pausada com sucesso',
        data: {
          campaignId,
          status: 'paused'
        }
      });

    } catch (error) {
      console.error('Erro ao pausar disparador:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Para uma campanha de disparo
   */
  async stop(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Dados inválidos',
          errors: errors.array()
        });
      }

      const { campaignId } = req.body;

      // Parar campanha
      await campaignService.stopCampaign(campaignId);
      
      // Atualizar status no banco
      await Campaign.updateStatus(campaignId, 'stopped');

      res.json({
        success: true,
        message: 'Campanha parada com sucesso',
        data: {
          campaignId,
          status: 'stopped'
        }
      });

    } catch (error) {
      console.error('Erro ao parar disparador:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Obtém o status atual de uma campanha
   */
  async getStatus(req, res) {
    try {
      const { campaignId } = req.params;
      
      const campaign = await Campaign.findById(campaignId);
      if (!campaign) {
        return res.status(404).json({
          success: false,
          message: 'Campanha não encontrada'
        });
      }

      const stats = await campaignService.getCampaignStats(campaignId);

      res.json({
        success: true,
        data: {
          campaign,
          stats
        }
      });

    } catch (error) {
      console.error('Erro ao obter status do disparador:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Agenda uma campanha para execução futura
   */
  async schedule(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Dados inválidos',
          errors: errors.array()
        });
      }

      const { campaignId, numbers, messages, settings, scheduleAt } = req.body;

      if (!scheduleAt) {
        return res.status(400).json({
          success: false,
          message: 'Data de agendamento é obrigatória'
        });
      }

      // Criar campanha agendada no banco
      const campaign = await Campaign.create({
        id: campaignId,
        name: `Campanha Disparador Agendada - ${new Date().toLocaleString()}`,
        type: 'disparador',
        status: 'scheduled',
        settings: JSON.stringify(settings),
        scheduledAt: new Date(scheduleAt)
      });

      // Agendar campanha
      await campaignService.scheduleCampaign({
        campaignId,
        type: 'disparador',
        numbers,
        messages,
        settings,
        scheduleAt: new Date(scheduleAt)
      });

      res.json({
        success: true,
        message: 'Campanha agendada com sucesso',
        data: {
          campaignId,
          status: 'scheduled',
          scheduledAt: campaign.scheduledAt,
          createdAt: campaign.createdAt
        }
      });

    } catch (error) {
      console.error('Erro ao agendar disparador:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }
}

module.exports = new DisparadorController();
