/**
 * Serviço de integração com WhatsApp Web usando Puppeteer
 * Responsável por automatizar o WhatsApp Web para envio de mensagens
 */

import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import websocketService from './websocketService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class WhatsAppService {
  constructor() {
    this.browser = null;
    this.page = null;
    this.isConnected = false;
    this.isInitializing = false;
    this.sessionPath = path.join(__dirname, '../../sessions');
    this.qrCode = null;
    this.connectionStatus = 'disconnected'; // disconnected, connecting, connected, error
    this.lastActivity = null;
    this.messageQueue = [];
    this.isProcessingQueue = false;
    
    // Configurações
    this.config = {
      headless: process.env.NODE_ENV === 'production',
      timeout: 30000,
      maxRetries: 3,
      messageDelay: {
        min: 2000,
        max: 5000
      }
    };

    // Criar diretório de sessões se não existir
    if (!fs.existsSync(this.sessionPath)) {
      fs.mkdirSync(this.sessionPath, { recursive: true });
    }
  }

  /**
   * Inicializa o WhatsApp Web
   * @returns {Promise<boolean>} Sucesso da inicialização
   */
  async initialize() {
    if (this.isInitializing) {
      console.log('⏳ WhatsApp já está sendo inicializado...');
      return false;
    }

    this.isInitializing = true;
    this.updateStatus('connecting');

    try {
      console.log('🚀 Inicializando WhatsApp Web...');

      // Configurações do Puppeteer
      const browserOptions = {
        headless: this.config.headless,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu',
          '--disable-web-security',
          '--disable-features=VizDisplayCompositor'
        ],
        userDataDir: this.sessionPath
      };

      // Inicializar browser
      this.browser = await puppeteer.launch(browserOptions);
      this.page = await this.browser.newPage();

      // Configurar página
      await this.page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
      await this.page.setViewport({ width: 1366, height: 768 });

      // Navegar para WhatsApp Web
      await this.page.goto('https://web.whatsapp.com', { 
        waitUntil: 'networkidle2',
        timeout: this.config.timeout 
      });

      console.log('📱 Página do WhatsApp Web carregada');

      // Verificar se já está logado ou precisa escanear QR
      await this.checkLoginStatus();

      this.isInitializing = false;
      return true;

    } catch (error) {
      console.error('❌ Erro ao inicializar WhatsApp:', error);
      this.updateStatus('error', error.message);
      this.isInitializing = false;
      await this.cleanup();
      return false;
    }
  }

  /**
   * Verifica o status de login do WhatsApp
   */
  async checkLoginStatus() {
    try {
      // Aguardar um dos elementos aparecer
      const result = await Promise.race([
        // QR Code (não logado)
        this.page.waitForSelector('canvas[aria-label="Scan me!"]', { timeout: 10000 }).then(() => 'qr'),
        // Chat list (já logado)
        this.page.waitForSelector('[data-testid="chat-list"]', { timeout: 10000 }).then(() => 'logged'),
        // Erro de conexão
        this.page.waitForSelector('[data-testid="alert-phone-connection"]', { timeout: 10000 }).then(() => 'phone_error')
      ]).catch(() => 'unknown');

      switch (result) {
        case 'qr':
          await this.handleQRCode();
          break;
        case 'logged':
          await this.handleLoggedIn();
          break;
        case 'phone_error':
          throw new Error('Erro de conexão com o telefone');
        default:
          throw new Error('Status de login desconhecido');
      }
    } catch (error) {
      console.error('❌ Erro ao verificar status de login:', error);
      throw error;
    }
  }

  /**
   * Manipula o QR Code quando não está logado
   */
  async handleQRCode() {
    try {
      console.log('📱 QR Code detectado, aguardando scan...');
      this.updateStatus('qr_code');

      // Capturar QR Code
      const qrElement = await this.page.$('canvas[aria-label="Scan me!"]');
      if (qrElement) {
        const qrImage = await qrElement.screenshot({ encoding: 'base64' });
        this.qrCode = `data:image/png;base64,${qrImage}`;
        
        // Notificar via WebSocket
        websocketService.notifyWhatsAppStatus({
          status: 'qr_code',
          qr_code: this.qrCode,
          message: 'Escaneie o QR Code com seu WhatsApp'
        });
      }

      // Aguardar login
      await this.page.waitForSelector('[data-testid="chat-list"]', { timeout: 120000 });
      await this.handleLoggedIn();

    } catch (error) {
      if (error.name === 'TimeoutError') {
        throw new Error('Timeout aguardando scan do QR Code');
      }
      throw error;
    }
  }

  /**
   * Manipula quando já está logado
   */
  async handleLoggedIn() {
    console.log('✅ WhatsApp conectado com sucesso!');
    this.isConnected = true;
    this.qrCode = null;
    this.updateStatus('connected');
    this.lastActivity = new Date();

    // Configurar listeners para eventos
    await this.setupEventListeners();

    // Iniciar processamento da fila de mensagens
    this.startQueueProcessor();

    // Notificar via WebSocket
    websocketService.notifyWhatsAppStatus({
      status: 'connected',
      message: 'WhatsApp conectado com sucesso'
    });
  }

  /**
   * Configura listeners para eventos do WhatsApp
   */
  async setupEventListeners() {
    try {
      // Listener para desconexão
      await this.page.evaluate(() => {
        const observer = new MutationObserver((mutations) => {
          mutations.forEach((mutation) => {
            if (mutation.type === 'childList') {
              // Verificar se apareceu mensagem de desconexão
              const disconnectElements = document.querySelectorAll('[data-testid="alert-phone-connection"]');
              if (disconnectElements.length > 0) {
                window.whatsappDisconnected = true;
              }
            }
          });
        });

        observer.observe(document.body, {
          childList: true,
          subtree: true
        });
      });

      // Verificar periodicamente se ainda está conectado
      this.connectionChecker = setInterval(async () => {
        await this.checkConnection();
      }, 30000); // Verificar a cada 30 segundos

    } catch (error) {
      console.error('❌ Erro ao configurar listeners:', error);
    }
  }

  /**
   * Verifica se ainda está conectado
   */
  async checkConnection() {
    try {
      if (!this.page || this.page.isClosed()) {
        this.handleDisconnection('Página fechada');
        return;
      }

      // Verificar se há elementos de desconexão
      const isDisconnected = await this.page.evaluate(() => {
        return window.whatsappDisconnected || 
               document.querySelectorAll('[data-testid="alert-phone-connection"]').length > 0 ||
               !document.querySelector('[data-testid="chat-list"]');
      });

      if (isDisconnected) {
        this.handleDisconnection('Conexão perdida');
      } else {
        this.lastActivity = new Date();
      }

    } catch (error) {
      console.error('❌ Erro ao verificar conexão:', error);
      this.handleDisconnection('Erro na verificação de conexão');
    }
  }

  /**
   * Manipula desconexão
   * @param {string} reason - Razão da desconexão
   */
  handleDisconnection(reason) {
    console.log(`❌ WhatsApp desconectado: ${reason}`);
    this.isConnected = false;
    this.updateStatus('disconnected', reason);

    // Limpar interval de verificação
    if (this.connectionChecker) {
      clearInterval(this.connectionChecker);
      this.connectionChecker = null;
    }

    // Notificar via WebSocket
    websocketService.notifyWhatsAppStatus({
      status: 'disconnected',
      message: `Desconectado: ${reason}`
    });
  }

  /**
   * Envia uma mensagem
   * @param {string} phone - Número de telefone
   * @param {string} message - Mensagem a ser enviada
   * @returns {Promise<Object>} Resultado do envio
   */
  async sendMessage(phone, message) {
    if (!this.isConnected) {
      throw new Error('WhatsApp não está conectado');
    }

    try {
      console.log(`📤 Enviando mensagem para ${phone}`);

      // Formatar número de telefone
      const formattedPhone = this.formatPhoneNumber(phone);
      
      // Navegar para o chat
      const chatUrl = `https://web.whatsapp.com/send?phone=${formattedPhone}`;
      await this.page.goto(chatUrl, { waitUntil: 'networkidle2' });

      // Aguardar carregamento do chat
      await this.page.waitForSelector('[data-testid="conversation-compose-box-input"]', { 
        timeout: this.config.timeout 
      });

      // Aguardar um pouco para garantir que o chat carregou
      await this.delay(2000);

      // Verificar se o número é válido
      const isInvalidNumber = await this.page.$('[data-testid="invalid-phone-confirm"]');
      if (isInvalidNumber) {
        throw new Error('Número de telefone inválido');
      }

      // Digitar mensagem
      const inputSelector = '[data-testid="conversation-compose-box-input"]';
      await this.page.click(inputSelector);
      await this.page.type(inputSelector, message, { delay: 100 });

      // Aguardar um pouco antes de enviar
      await this.delay(1000);

      // Enviar mensagem
      const sendButton = '[data-testid="send"]';
      await this.page.waitForSelector(sendButton);
      await this.page.click(sendButton);

      // Aguardar confirmação de envio
      await this.delay(2000);

      // Verificar se a mensagem foi enviada
      const messageStatus = await this.checkMessageStatus();

      this.lastActivity = new Date();

      console.log(`✅ Mensagem enviada para ${phone} com status: ${messageStatus}`);

      return {
        success: true,
        phone: formattedPhone,
        message,
        status: messageStatus,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error(`❌ Erro ao enviar mensagem para ${phone}:`, error);
      
      return {
        success: false,
        phone,
        message,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Verifica o status da última mensagem enviada
   * @returns {Promise<string>} Status da mensagem
   */
  async checkMessageStatus() {
    try {
      // Aguardar um pouco para o status aparecer
      await this.delay(3000);

      // Buscar pela última mensagem enviada
      const lastMessage = await this.page.$('[data-testid="msg-container"]:last-child');
      if (!lastMessage) {
        return 'unknown';
      }

      // Verificar ícones de status
      const statusIcons = await lastMessage.$$('[data-testid*="msg-check"]');
      
      if (statusIcons.length === 0) {
        return 'sending';
      } else if (statusIcons.length === 1) {
        return 'sent';
      } else if (statusIcons.length === 2) {
        // Verificar se é azul (lida) ou cinza (entregue)
        const isRead = await lastMessage.$('[data-testid="msg-dblcheck-ack"]');
        return isRead ? 'read' : 'delivered';
      }

      return 'sent';

    } catch (error) {
      console.error('❌ Erro ao verificar status da mensagem:', error);
      return 'unknown';
    }
  }

  /**
   * Adiciona mensagem à fila
   * @param {string} phone - Número de telefone
   * @param {string} message - Mensagem
   * @param {Object} options - Opções adicionais
   */
  addToQueue(phone, message, options = {}) {
    const queueItem = {
      id: Date.now() + Math.random(),
      phone,
      message,
      options,
      attempts: 0,
      maxAttempts: options.maxAttempts || this.config.maxRetries,
      addedAt: new Date(),
      ...options
    };

    this.messageQueue.push(queueItem);
    console.log(`📥 Mensagem adicionada à fila: ${phone} (${this.messageQueue.length} na fila)`);

    // Iniciar processamento se não estiver rodando
    if (!this.isProcessingQueue) {
      this.startQueueProcessor();
    }
  }

  /**
   * Inicia o processador da fila de mensagens
   */
  startQueueProcessor() {
    if (this.isProcessingQueue) return;

    this.isProcessingQueue = true;
    console.log('🔄 Iniciando processador da fila de mensagens');

    const processQueue = async () => {
      while (this.messageQueue.length > 0 && this.isConnected) {
        const item = this.messageQueue.shift();
        
        try {
          // Aguardar intervalo entre mensagens
          const delay = Math.random() * (this.config.messageDelay.max - this.config.messageDelay.min) + this.config.messageDelay.min;
          await this.delay(delay);

          // Enviar mensagem
          const result = await this.sendMessage(item.phone, item.message);

          // Notificar resultado via WebSocket
          websocketService.notifyMessageSent({
            ...result,
            queue_id: item.id,
            campaign_id: item.campaign_id,
            contact_id: item.contact_id
          });

          // Callback se fornecido
          if (item.callback) {
            item.callback(result);
          }

        } catch (error) {
          console.error(`❌ Erro ao processar item da fila:`, error);
          
          item.attempts++;
          
          // Tentar novamente se não excedeu o máximo
          if (item.attempts < item.maxAttempts) {
            console.log(`🔄 Tentativa ${item.attempts}/${item.maxAttempts} para ${item.phone}`);
            this.messageQueue.push(item); // Adicionar de volta à fila
          } else {
            console.log(`❌ Máximo de tentativas excedido para ${item.phone}`);
            
            // Notificar falha via WebSocket
            websocketService.notifyMessageSent({
              success: false,
              phone: item.phone,
              message: item.message,
              error: `Máximo de tentativas excedido: ${error.message}`,
              queue_id: item.id,
              campaign_id: item.campaign_id,
              contact_id: item.contact_id
            });

            // Callback de erro se fornecido
            if (item.callback) {
              item.callback({
                success: false,
                error: error.message,
                attempts: item.attempts
              });
            }
          }
        }
      }

      this.isProcessingQueue = false;
      console.log('✅ Processamento da fila concluído');
    };

    processQueue();
  }

  /**
   * Formata número de telefone para WhatsApp
   * @param {string} phone - Número de telefone
   * @returns {string} Número formatado
   */
  formatPhoneNumber(phone) {
    // Remove todos os caracteres não numéricos
    let cleaned = phone.replace(/\D/g, '');

    // Adiciona código do país se não tiver
    if (!cleaned.startsWith('55') && cleaned.length === 11) {
      cleaned = '55' + cleaned;
    }

    return cleaned;
  }

  /**
   * Atualiza status da conexão
   * @param {string} status - Novo status
   * @param {string} message - Mensagem adicional
   */
  updateStatus(status, message = '') {
    this.connectionStatus = status;
    console.log(`📊 Status WhatsApp: ${status} ${message ? `- ${message}` : ''}`);
  }

  /**
   * Obtém informações do status atual
   * @returns {Object} Informações do status
   */
  getStatus() {
    return {
      status: this.connectionStatus,
      isConnected: this.isConnected,
      isInitializing: this.isInitializing,
      qrCode: this.qrCode,
      lastActivity: this.lastActivity,
      queueSize: this.messageQueue.length,
      isProcessingQueue: this.isProcessingQueue
    };
  }

  /**
   * Captura screenshot da página atual
   * @returns {Promise<string>} Screenshot em base64
   */
  async getScreenshot() {
    if (!this.page) {
      throw new Error('Página não inicializada');
    }

    const screenshot = await this.page.screenshot({ 
      encoding: 'base64',
      fullPage: false 
    });
    
    return `data:image/png;base64,${screenshot}`;
  }

  /**
   * Função utilitária para delay
   * @param {number} ms - Milissegundos para aguardar
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Limpa recursos e fecha conexões
   */
  async cleanup() {
    console.log('🧹 Limpando recursos do WhatsApp...');

    this.isConnected = false;
    this.isProcessingQueue = false;
    this.messageQueue = [];

    if (this.connectionChecker) {
      clearInterval(this.connectionChecker);
      this.connectionChecker = null;
    }

    if (this.page && !this.page.isClosed()) {
      await this.page.close();
    }

    if (this.browser) {
      await this.browser.close();
    }

    this.browser = null;
    this.page = null;
    this.updateStatus('disconnected');
  }

  /**
   * Reinicia a conexão
   */
  async restart() {
    console.log('🔄 Reiniciando WhatsApp...');
    await this.cleanup();
    await this.delay(2000);
    return await this.initialize();
  }
}

// Instância singleton do serviço WhatsApp
const whatsappService = new WhatsAppService();

export default whatsappService;
