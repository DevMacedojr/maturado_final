const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const dotenv = require('dotenv');
const path = require('path');
const http = require('http');

// Carregar variáveis de ambiente
dotenv.config();

// Importar configurações e serviços
const database = require('./config/database');
const { initializeDatabase } = require('./config/initDatabase');

// Importar rotas
const apiRoutes = require('./routes/index');

// Importar middlewares
const {
  globalErrorHandler,
  notFoundHandler,
  apiRateLimit,
  validateJsonContentType,
  sanitizeInput,
  requestLogger,
  corsHandler
} = require('./middleware/validation');

// Importar serviços
const websocketService = require('./services/websocketService');
const whatsappService = require('./services/whatsappService');
const campaignService = require('./services/campaignService');
const queueService = require('./services/queueService');

class WhatsAppBackend {
  constructor() {
    this.app = express();
    this.server = null;
    this.isShuttingDown = false;
    
    // Configurações
    this.config = {
      port: process.env.PORT || 3000,
      nodeEnv: process.env.NODE_ENV || 'development'
    };
  }

  /**
   * Configura middlewares da aplicação
   */
  setupMiddlewares() {
    // Middleware de segurança
    this.app.use(helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false
    }));

    // CORS
    this.app.use(cors({
      origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
      credentials: true
    }));

    // Rate limiting
    this.app.use('/api', apiRateLimit);

    // Logging de requisições
    if (this.config.nodeEnv === 'development') {
      this.app.use(morgan('dev'));
    }

    // Parsing de JSON
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Servir arquivos estáticos
    this.app.use('/static', express.static(path.join(__dirname, '../public')));
  }

  /**
   * Configura rotas da aplicação
   */
  setupRoutes() {
    // Rota raiz
    this.app.get('/', (req, res) => {
      res.json({
        success: true,
        message: 'WhatsApp Backend API',
        version: '1.0.0',
        status: 'running',
        timestamp: new Date().toISOString(),
        endpoints: {
          api: '/api',
          health: '/api/health',
          websocket: '/ws'
        }
      });
    });

    // Rotas da API
    this.app.use('/api', apiRoutes);

    // Rota para status dos serviços
    this.app.get('/status', async (req, res) => {
      try {
        const whatsappStatus = whatsappService.getStatus();
        const websocketClients = websocketService.getConnectedClientsCount();

        res.json({
          success: true,
          data: {
            whatsapp: whatsappStatus,
            websocket: {
              connected_clients: websocketClients
            },
            uptime: process.uptime(),
            memory: process.memoryUsage(),
            timestamp: new Date().toISOString()
          }
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: 'Erro ao obter status dos serviços',
          error: error.message
        });
      }
    });

    // Middleware para rotas não encontradas
    this.app.use('*', (req, res) => {
      res.status(404).json({
        success: false,
        message: 'Endpoint não encontrado',
        path: req.originalUrl
      });
    });

    // Middleware global de tratamento de erros
    this.app.use((error, req, res, next) => {
      console.error('❌ Erro na aplicação:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: this.config.nodeEnv === 'development' ? error.message : 'Internal Server Error'
      });
    });
  }

  /**
   * Inicializa o banco de dados
   */
  async initializeDatabase() {
    try {
      console.log('🗄️ Inicializando banco de dados...');
      await database.connect();
      await initializeDatabase();
      console.log('✅ Banco de dados inicializado com sucesso');
    } catch (error) {
      console.error('❌ Erro ao inicializar banco de dados:', error);
      throw error;
    }
  }

  /**
   * Inicializa todos os serviços
   */
  async initializeServices() {
    try {
      console.log('🚀 Inicializando serviços...');

      // Inicializar WebSocket com o servidor HTTP
      websocketService.initialize(this.server);

      // Inicializar WhatsApp (opcional)
      if (process.env.AUTO_START_WHATSAPP === 'true') {
        console.log('📱 Inicializando WhatsApp automaticamente...');
        await whatsappService.initialize();
      }

      console.log('✅ Serviços inicializados com sucesso');
    } catch (error) {
      console.error('❌ Erro ao inicializar serviços:', error);
    }
  }

  /**
   * Configura handlers para shutdown graceful
   */
  setupGracefulShutdown() {
    const shutdown = async (signal) => {
      if (this.isShuttingDown) return;
      
      console.log(`\\n🛑 Recebido sinal ${signal}, iniciando shutdown graceful...`);
      this.isShuttingDown = true;

      try {
        // Parar serviços
        console.log('🧹 Limpando serviços...');
        
        await campaignService.stopAllCampaigns();
        await whatsappService.cleanup();
        websocketService.close();
        await database.close();

        // Fechar servidor
        if (this.server) {
          this.server.close(() => {
            console.log('✅ Shutdown graceful concluído');
            process.exit(0);
          });
        } else {
          process.exit(0);
        }

      } catch (error) {
        console.error('❌ Erro durante shutdown:', error);
        process.exit(1);
      }
    };

    // Capturar sinais de sistema
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
    
    // Capturar erros não tratados
    process.on('uncaughtException', (error) => {
      console.error('❌ Erro não capturado:', error);
      shutdown('uncaughtException');
    });

    process.on('unhandledRejection', (reason, promise) => {
      console.error('❌ Promise rejeitada não tratada:', reason);
      shutdown('unhandledRejection');
    });
  }

  /**
   * Inicia o servidor
   */
  async start() {
    try {
      console.log('🚀 Iniciando WhatsApp Backend...');
      console.log(`📊 Ambiente: ${this.config.nodeEnv}`);
      console.log(`🔧 Porta: ${this.config.port}`);

      // Configurar aplicação
      this.setupMiddlewares();
      this.setupRoutes();
      this.setupGracefulShutdown();

      // Criar servidor HTTP
      this.server = http.createServer(this.app);

      // Inicializar banco de dados
      await this.initializeDatabase();

      // Inicializar serviços (incluindo WebSocket)
      await this.initializeServices();

      // Iniciar servidor
      this.server.listen(this.config.port, () => {
        console.log(`🌐 Servidor rodando na porta ${this.config.port}`);
        console.log(`🎯 API disponível em: http://localhost:${this.config.port}/api`);
        console.log(`🔌 WebSocket disponível em: ws://localhost:${this.config.port}/ws`);
        console.log(`📊 Status em: http://localhost:${this.config.port}/status`);
        console.log('✅ WhatsApp Backend iniciado com sucesso!');
      });

      // Configurar timeout do servidor
      this.server.timeout = 30000;

    } catch (error) {
      console.error('❌ Erro ao iniciar servidor:', error);
      process.exit(1);
    }
  }

  /**
   * Para o servidor
   */
  async stop() {
    if (this.server) {
      this.server.close();
    }
  }
}

// Criar e exportar instância da aplicação
const whatsappBackend = new WhatsAppBackend();

// Iniciar servidor se este arquivo for executado diretamente
if (require.main === module) {
  whatsappBackend.start();
}

module.exports = whatsappBackend;
