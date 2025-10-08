#!/usr/bin/env node

/**
 * Script de inicialização do servidor WhatsApp Backend
 * Este script inicializa o servidor com configurações adequadas
 */

import whatsappBackend from './src/app.js';

// Configurar variáveis de ambiente se não estiverem definidas
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'development';
}

if (!process.env.PORT) {
  process.env.PORT = '3001';
}

if (!process.env.WEBSOCKET_PORT) {
  process.env.WEBSOCKET_PORT = '3002';
}

// Inicializar o servidor
whatsappBackend.start().catch((error) => {
  console.error('❌ Falha ao iniciar o servidor:', error);
  process.exit(1);
});
