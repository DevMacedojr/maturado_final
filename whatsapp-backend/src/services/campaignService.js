const Campaign = require('../models/Campaign');
const Contact = require('../models/Contact');
const Message = require('../models/Message');
const whatsappService = require('./whatsappService');
const websocketService = require('./websocketService');
const queueService = require('./queueService');

/**
 * Serviço de gerenciamento de campanhas
 * Responsável pela lógica de negócios das campanhas de mensagens
 */
class CampaignService {
  constructor() {
    this.activeCampaigns = new Map(); // Campanhas ativas em execução
    this.campaignStats = new Map(); // Estatísticas das campanhas
    this.isProcessing = false;
  }

  /**
   * Inicia uma nova campanha
   */
  async startCampaign(campaignData) {
    try {
      const { campaignId, type, numbers, messages, settings } = campaignData;

      console.log(`🚀 Iniciando campanha ${campaignId} (${type})`);

      // Verificar se já está rodando
      if (this.activeCampaigns.has(campaignId)) {
        throw new Error('Campanha já está em execução');
      }

      // Verificar se WhatsApp está conectado
      if (!whatsappService.isConnected()) {
        // Tentar conectar automaticamente
        await whatsappService.initialize();
      }

      // Processar números e remover duplicatas se necessário
      let processedNumbers = [...numbers];
      if (settings.ignoreDuplicates) {
        processedNumbers = [...new Set(numbers)];
      }

      // Filtrar apenas números verificados se necessário
      if (settings.useVerifiedNumbers) {
        // Por enquanto, assumir que todos os números são válidos
        // Em uma implementação real, verificaria no banco de dados
      }

      // Criar dados da campanha
      const campaignInfo = {
        id: campaignId,
        type,
        numbers: processedNumbers,
        messages,
        settings,
        status: 'running',
        startedAt: new Date(),
        currentIndex: 0,
        totalNumbers: processedNumbers.length,
        totalMessages: messages.length
      };

      // Adicionar à lista de campanhas ativas
      this.activeCampaigns.set(campaignId, campaignInfo);

      // Inicializar estatísticas
      this.campaignStats.set(campaignId, {
        total: processedNumbers.length,
        sent: 0,
        completed: 0,
        failed: 0,
        successRate: 0
      });

      // Notificar via WebSocket
      websocketService.notifyLog({
        id: Date.now().toString(),
        timestamp: new Date(),
        campaignId,
        phoneNumber: '',
        status: 'success',
        message: `Campanha ${type} iniciada com ${processedNumbers.length} números`
      });

      // Iniciar processamento
      this.processCampaign(campaignId);

      return {
        success: true,
        campaignId,
        totalNumbers: processedNumbers.length,
        totalMessages: messages.length
      };

    } catch (error) {
      console.error(`❌ Erro ao iniciar campanha:`, error);
      throw error;
    }
  }

  /**
   * Processa uma campanha enviando mensagens
   */
  async processCampaign(campaignId) {
    const campaign = this.activeCampaigns.get(campaignId);
    if (!campaign) return;

    try {
      const { numbers, messages, settings, currentIndex } = campaign;
      
      if (currentIndex >= numbers.length) {
        // Campanha concluída
        await this.completeCampaign(campaignId);
        return;
      }

      const phoneNumber = numbers[currentIndex];
      
      // Enviar todas as mensagens para este número
      for (let msgIndex = 0; msgIndex < messages.length; msgIndex++) {
        const message = messages[msgIndex];
        
        try {
          // Enviar mensagem via WhatsApp
          await whatsappService.sendMessage(phoneNumber, message);
          
          // Atualizar estatísticas
          this.updateCampaignStats(campaignId, 'sent');
          
          // Notificar via WebSocket
          websocketService.notifyLog({
            id: Date.now().toString(),
            timestamp: new Date(),
            campaignId,
            phoneNumber,
            status: 'success',
            message: `Mensagem ${msgIndex + 1}/${messages.length} enviada`
          });

          // Aguardar intervalo entre mensagens (se houver múltiplas mensagens)
          if (msgIndex < messages.length - 1) {
            await this.sleep(1000); // 1 segundo entre mensagens do mesmo número
          }

        } catch (error) {
          console.error(`❌ Erro ao enviar mensagem para ${phoneNumber}:`, error);
          
          // Atualizar estatísticas
          this.updateCampaignStats(campaignId, 'failed');
          
          // Notificar via WebSocket
          websocketService.notifyLog({
            id: Date.now().toString(),
            timestamp: new Date(),
            campaignId,
            phoneNumber,
            status: 'failed',
            message: `Erro ao enviar mensagem`,
            error: error.message
          });

          // Tentar novamente se configurado
          if (settings.retries > 1) {
            // Implementar lógica de retry aqui
          }
        }
      }

      // Atualizar índice atual
      campaign.currentIndex++;
      
      // Agendar próximo número
      if (campaign.currentIndex < numbers.length) {
        setTimeout(() => {
          if (this.activeCampaigns.has(campaignId)) {
            this.processCampaign(campaignId);
          }
        }, settings.intervalMs);
      } else {
        // Campanha concluída
        await this.completeCampaign(campaignId);
      }

    } catch (error) {
      console.error(`❌ Erro ao processar campanha ${campaignId}:`, error);
      await this.stopCampaign(campaignId);
    }
  }

  /**
   * Pausa uma campanha
   */
  async pauseCampaign(campaignId) {
    try {
      const campaign = this.activeCampaigns.get(campaignId);
      if (!campaign) {
        throw new Error('Campanha não encontrada');
      }

      campaign.status = 'paused';
      console.log(`⏸️ Campanha ${campaignId} pausada`);

      // Notificar via WebSocket
      websocketService.notifyLog({
        id: Date.now().toString(),
        timestamp: new Date(),
        campaignId,
        phoneNumber: '',
        status: 'success',
        message: 'Campanha pausada'
      });

      return { success: true };

    } catch (error) {
      console.error(`❌ Erro ao pausar campanha ${campaignId}:`, error);
      throw error;
    }
  }

  /**
   * Para uma campanha
   */
  async stopCampaign(campaignId) {
    try {
      const campaign = this.activeCampaigns.get(campaignId);
      if (!campaign) {
        throw new Error('Campanha não encontrada');
      }

      // Remover da lista de campanhas ativas
      this.activeCampaigns.delete(campaignId);
      
      console.log(`🛑 Campanha ${campaignId} parada`);

      // Notificar via WebSocket
      websocketService.notifyLog({
        id: Date.now().toString(),
        timestamp: new Date(),
        campaignId,
        phoneNumber: '',
        status: 'success',
        message: 'Campanha parada'
      });

      return { success: true };

    } catch (error) {
      console.error(`❌ Erro ao parar campanha ${campaignId}:`, error);
      throw error;
    }
  }

  /**
   * Completa uma campanha
   */
  async completeCampaign(campaignId) {
    try {
      const campaign = this.activeCampaigns.get(campaignId);
      if (!campaign) return;

      campaign.status = 'completed';
      campaign.completedAt = new Date();

      // Atualizar estatísticas finais
      const stats = this.campaignStats.get(campaignId);
      if (stats) {
        stats.completed = stats.sent;
        stats.successRate = stats.total > 0 ? (stats.sent / stats.total) * 100 : 0;
        
        // Notificar estatísticas finais
        websocketService.notifyStats(stats);
      }

      console.log(`✅ Campanha ${campaignId} concluída`);

      // Notificar via WebSocket
      websocketService.notifyLog({
        id: Date.now().toString(),
        timestamp: new Date(),
        campaignId,
        phoneNumber: '',
        status: 'success',
        message: 'Campanha concluída com sucesso'
      });

      // Remover da lista de campanhas ativas após um tempo
      setTimeout(() => {
        this.activeCampaigns.delete(campaignId);
        this.campaignStats.delete(campaignId);
      }, 60000); // 1 minuto

    } catch (error) {
      console.error(`❌ Erro ao completar campanha ${campaignId}:`, error);
    }
  }

  /**
   * Atualiza estatísticas da campanha
   */
  updateCampaignStats(campaignId, type) {
    const stats = this.campaignStats.get(campaignId);
    if (!stats) return;

    switch (type) {
      case 'sent':
        stats.sent++;
        break;
      case 'failed':
        stats.failed++;
        break;
    }

    // Calcular taxa de sucesso
    const processed = stats.sent + stats.failed;
    stats.successRate = processed > 0 ? (stats.sent / processed) * 100 : 0;

    // Notificar via WebSocket
    websocketService.notifyStats(stats);
  }

  /**
   * Obtém estatísticas de uma campanha
   */
  async getCampaignStats(campaignId) {
    return this.campaignStats.get(campaignId) || {
      total: 0,
      sent: 0,
      completed: 0,
      failed: 0,
      successRate: 0
    };
  }

  /**
   * Obtém campanhas ativas
   */
  getActiveCampaigns() {
    return Array.from(this.activeCampaigns.values());
  }

  /**
   * Para todas as campanhas
   */
  async stopAllCampaigns() {
    const campaignIds = Array.from(this.activeCampaigns.keys());
    
    for (const campaignId of campaignIds) {
      try {
        await this.stopCampaign(campaignId);
      } catch (error) {
        console.error(`❌ Erro ao parar campanha ${campaignId}:`, error);
      }
    }
  }

  /**
   * Agenda uma campanha para execução futura
   */
  async scheduleCampaign(campaignData) {
    const { scheduleAt } = campaignData;
    const delay = new Date(scheduleAt).getTime() - Date.now();

    if (delay <= 0) {
      throw new Error('Data de agendamento deve ser no futuro');
    }

    setTimeout(async () => {
      try {
        await this.startCampaign(campaignData);
      } catch (error) {
        console.error('❌ Erro ao executar campanha agendada:', error);
      }
    }, delay);

    console.log(`📅 Campanha ${campaignData.campaignId} agendada para ${scheduleAt}`);
    
    return { success: true, scheduledAt: scheduleAt };
  }

  /**
   * Função auxiliar para aguardar
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Cleanup do serviço
   */
  cleanup() {
    this.activeCampaigns.clear();
    this.campaignStats.clear();
  }
}

module.exports = new CampaignService();
