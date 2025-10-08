const WebSocket = require('ws');
const EventEmitter = require('events');

/**
 * Serviço de WebSocket para comunicação em tempo real
 * Gerencia conexões WebSocket e broadcasting de mensagens
 */
class WebSocketService extends EventEmitter {
  constructor() {
    super();
    this.wss = null;
    this.clients = new Set();
  }

  /**
   * Inicializa o servidor WebSocket com servidor HTTP existente
   */
  initialize(server) {
    this.wss = new WebSocket.Server({ 
      server,
      path: '/ws'
    });

    console.log('🔌 Servidor WebSocket iniciado na rota /ws');

    this.wss.on('connection', (ws, request) => {
      console.log('✅ Nova conexão WebSocket estabelecida');
      this.clients.add(ws);

      // Enviar mensagem de status de conexão
      this.sendMessage(ws, {
        type: 'status',
        data: { connected: true }
      });

      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          console.log('📨 Mensagem recebida:', message);
          this.handleMessage(ws, message);
        } catch (error) {
          console.error('❌ Erro ao processar mensagem WebSocket:', error);
        }
      });

      ws.on('close', () => {
        console.log('❌ Conexão WebSocket fechada');
        this.clients.delete(ws);
      });

      ws.on('error', (error) => {
        console.error('❌ Erro na conexão WebSocket:', error);
        this.clients.delete(ws);
      });
    });

    this.wss.on('error', (error) => {
      console.error('❌ Erro no servidor WebSocket:', error);
    });
  }

  /**
   * Manipula mensagens recebidas dos clientes
   */
  handleMessage(ws, message) {
    switch (message.type) {
      case 'ping':
        this.sendMessage(ws, { type: 'pong' });
        break;
      
      case 'subscribe':
        // Cliente se inscrevendo para receber atualizações
        console.log('📢 Cliente inscrito para atualizações');
        break;
      
      default:
        console.log('❓ Tipo de mensagem não reconhecido:', message.type);
    }
  }

  /**
   * Envia mensagem para um cliente específico
   */
  sendMessage(ws, message) {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify({
          ...message,
          timestamp: new Date().toISOString()
        }));
      } catch (error) {
        console.error('❌ Erro ao enviar mensagem WebSocket:', error);
      }
    }
  }

  /**
   * Envia mensagem para todos os clientes conectados
   */
  broadcast(message) {
    const messageWithTimestamp = {
      ...message,
      timestamp: new Date().toISOString()
    };

    this.clients.forEach(ws => {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(JSON.stringify(messageWithTimestamp));
        } catch (error) {
          console.error('❌ Erro ao fazer broadcast:', error);
          this.clients.delete(ws);
        }
      } else {
        this.clients.delete(ws);
      }
    });

    console.log(`📡 Mensagem enviada para ${this.clients.size} clientes`);
  }

  /**
   * Notifica sobre mudança de status de conexão WhatsApp
   */
  notifyConnectionStatus(connected) {
    this.broadcast({
      type: 'status',
      data: { connected }
    });
  }

  /**
   * Notifica sobre novo log de campanha
   */
  notifyLog(logData) {
    this.broadcast({
      type: 'log',
      data: {
        id: logData.id || Date.now().toString(),
        timestamp: logData.timestamp || new Date(),
        campaignId: logData.campaignId,
        phoneNumber: logData.phoneNumber,
        status: logData.status,
        message: logData.message,
        error: logData.error
      }
    });
  }

  /**
   * Notifica sobre estatísticas atualizadas
   */
  notifyStats(statsData) {
    this.broadcast({
      type: 'stats',
      data: {
        total: statsData.total || 0,
        sent: statsData.sent || 0,
        completed: statsData.completed || 0,
        failed: statsData.failed || 0,
        successRate: statsData.successRate || 0
      }
    });
  }

  /**
   * Notifica sobre QR Code do WhatsApp
   */
  notifyQRCode(qrCode) {
    this.broadcast({
      type: 'qr_code',
      data: { qrCode }
    });
  }

  /**
   * Notifica sobre progresso de campanha
   */
  notifyCampaignProgress(campaignId, progress) {
    this.broadcast({
      type: 'campaign_progress',
      data: {
        campaignId,
        progress: {
          current: progress.current || 0,
          total: progress.total || 0,
          percentage: progress.percentage || 0
        }
      }
    });
  }

  /**
   * Obtém número de clientes conectados
   */
  getConnectedClientsCount() {
    return this.clients.size;
  }

  /**
   * Fecha o servidor WebSocket
   */
  close() {
    if (this.wss) {
      console.log('🔌 Fechando servidor WebSocket...');
      this.wss.close();
      this.clients.clear();
    }
  }
}

module.exports = new WebSocketService();
