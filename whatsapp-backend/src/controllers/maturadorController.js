const Campaign = require('../models/Campaign');
const campaignService = require('../services/campaignService');
const { validationResult } = require('express-validator');

/**
 * Controlador para operações do Maturador
 * Gerencia campanhas de maturação de números WhatsApp
 */
class MaturadorController {
  /**
   * Inicia uma campanha de maturação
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
        name: `Campanha Maturador - ${new Date().toLocaleString()}`,
        type: 'maturador',
        status: 'running',
        settings: JSON.stringify(settings),
        scheduledAt: scheduleAt ? new Date(scheduleAt) : null
      });

      // Iniciar processamento da campanha
      await campaignService.startCampaign({
        campaignId,
        type: 'maturador',
        numbers,
        messages,
        settings
      });

      res.json({
        success: true,
        message: 'Campanha de maturação iniciada com sucesso',
        data: {
          campaignId,
          status: 'running',
          createdAt: campaign.createdAt
        }
      });

    } catch (error) {
      console.error('Erro ao iniciar maturador:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Pausa uma campanha de maturação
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
      console.error('Erro ao pausar maturador:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Para uma campanha de maturação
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
      console.error('Erro ao parar maturador:', error);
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
      console.error('Erro ao obter status do maturador:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }
}

module.exports = new MaturadorController();
