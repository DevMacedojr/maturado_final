/**
 * Arquivo principal de rotas
 * Combina todas as rotas da aplicação
 */

const express = require('express');
const campaignRoutes = require('./campaigns');
const contactRoutes = require('./contacts');
const messageRoutes = require('./messages');
const maturadorRoutes = require('./maturador');
const disparadorRoutes = require('./disparador');

const router = express.Router();

// Middleware para log de requisições da API
router.use((req, res, next) => {
  console.log(`[API] ${req.method} ${req.originalUrl} - ${new Date().toISOString()}`);
  next();
});

// Rota de health check
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API funcionando corretamente',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Rota de informações da API
router.get('/info', (req, res) => {
  res.json({
    success: true,
    data: {
      name: 'WhatsApp Backend API',
      version: '1.0.0',
      description: 'Backend completo para sistema de Maturador e Disparador de WhatsApp',
      author: 'Manus AI',
      endpoints: {
        maturador: '/api/maturador',
        disparador: '/api/disparador',
        campaigns: '/api/campaigns',
        contacts: '/api/contacts',
        messages: '/api/messages'
      },
      documentation: '/api/docs'
    }
  });
});

// Registrar rotas específicas
router.use('/maturador', maturadorRoutes);
router.use('/disparador', disparadorRoutes);
router.use('/campaigns', campaignRoutes);
router.use('/contacts', contactRoutes);
router.use('/messages', messageRoutes);

// Middleware para rotas não encontradas
router.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint não encontrado',
    path: req.originalUrl,
    method: req.method,
    available_endpoints: [
      'GET /api/health',
      'GET /api/info',
      'POST /api/maturador/start',
      'POST /api/maturador/pause',
      'POST /api/maturador/stop',
      'POST /api/disparador/start',
      'POST /api/disparador/pause',
      'POST /api/disparador/stop',
      'GET /api/campaigns',
      'GET /api/contacts',
      'GET /api/messages'
    ]
  });
});

module.exports = router;
