/**
 * Middleware de validação e tratamento de erros
 * Responsável por validar dados de entrada e tratar erros da aplicação
 */

import { validationResult } from 'express-validator';
import rateLimit from 'express-rate-limit';

/**
 * Middleware para tratar erros de validação
 */
export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Dados inválidos',
      errors: errors.array().map(error => ({
        field: error.path || error.param,
        message: error.msg,
        value: error.value
      }))
    });
  }
  
  next();
};

/**
 * Middleware para tratamento global de erros
 */
export const globalErrorHandler = (error, req, res, next) => {
  console.error('❌ Erro na aplicação:', {
    message: error.message,
    stack: error.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString()
  });

  // Erro de validação do banco de dados
  if (error.code === 'SQLITE_CONSTRAINT') {
    return res.status(409).json({
      success: false,
      message: 'Violação de restrição no banco de dados',
      error: 'Dados duplicados ou inválidos'
    });
  }

  // Erro de sintaxe JSON
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({
      success: false,
      message: 'JSON inválido',
      error: 'Formato de dados inválido'
    });
  }

  // Erro de timeout
  if (error.code === 'ETIMEDOUT') {
    return res.status(408).json({
      success: false,
      message: 'Timeout na requisição',
      error: 'Operação demorou muito para ser concluída'
    });
  }

  // Erro de conexão com banco
  if (error.code === 'SQLITE_CANTOPEN') {
    return res.status(503).json({
      success: false,
      message: 'Erro de conexão com banco de dados',
      error: 'Serviço temporariamente indisponível'
    });
  }

  // Erro padrão
  const statusCode = error.statusCode || error.status || 500;
  const message = error.message || 'Erro interno do servidor';

  res.status(statusCode).json({
    success: false,
    message: statusCode === 500 ? 'Erro interno do servidor' : message,
    error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
  });
};

/**
 * Middleware para capturar rotas não encontradas
 */
export const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint não encontrado',
    path: req.originalUrl,
    method: req.method,
    suggestion: 'Verifique a URL e o método HTTP'
  });
};

/**
 * Rate limiting para API
 */
export const apiRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 1000, // Máximo 1000 requisições por IP por janela
  message: {
    success: false,
    message: 'Muitas requisições',
    error: 'Limite de requisições excedido. Tente novamente em 15 minutos.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Pular rate limit para health check
    return req.path === '/api/health';
  }
});

/**
 * Rate limiting mais restritivo para operações sensíveis
 */
export const strictRateLimit = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutos
  max: 10, // Máximo 10 requisições por IP por janela
  message: {
    success: false,
    message: 'Limite de operações excedido',
    error: 'Muitas tentativas. Aguarde 5 minutos antes de tentar novamente.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * Middleware para validar Content-Type JSON
 */
export const validateJsonContentType = (req, res, next) => {
  if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
    const contentType = req.get('Content-Type');
    
    if (!contentType || !contentType.includes('application/json')) {
      return res.status(400).json({
        success: false,
        message: 'Content-Type inválido',
        error: 'Content-Type deve ser application/json'
      });
    }
  }
  
  next();
};

/**
 * Middleware para validar tamanho do body
 */
export const validateBodySize = (maxSize = '10mb') => {
  return (req, res, next) => {
    const contentLength = req.get('Content-Length');
    
    if (contentLength) {
      const sizeInMB = parseInt(contentLength) / (1024 * 1024);
      const maxSizeInMB = parseInt(maxSize);
      
      if (sizeInMB > maxSizeInMB) {
        return res.status(413).json({
          success: false,
          message: 'Payload muito grande',
          error: `Tamanho máximo permitido: ${maxSize}`
        });
      }
    }
    
    next();
  };
};

/**
 * Middleware para sanitizar dados de entrada
 */
export const sanitizeInput = (req, res, next) => {
  // Função para sanitizar recursivamente
  const sanitize = (obj) => {
    if (typeof obj === 'string') {
      // Remove caracteres perigosos
      return obj
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/javascript:/gi, '')
        .replace(/on\w+\s*=/gi, '')
        .trim();
    }
    
    if (Array.isArray(obj)) {
      return obj.map(sanitize);
    }
    
    if (obj && typeof obj === 'object') {
      const sanitized = {};
      for (const [key, value] of Object.entries(obj)) {
        sanitized[key] = sanitize(value);
      }
      return sanitized;
    }
    
    return obj;
  };

  // Sanitizar body, query e params
  if (req.body) {
    req.body = sanitize(req.body);
  }
  
  if (req.query) {
    req.query = sanitize(req.query);
  }
  
  if (req.params) {
    req.params = sanitize(req.params);
  }

  next();
};

/**
 * Middleware para validar números de telefone brasileiros
 */
export const validateBrazilianPhone = (phoneField = 'phone') => {
  return (req, res, next) => {
    const phone = req.body[phoneField];
    
    if (phone) {
      // Remove todos os caracteres não numéricos
      const cleanPhone = phone.replace(/\D/g, '');
      
      // Validar formato brasileiro
      const brazilianPhoneRegex = /^55\d{10,11}$|^\d{10,11}$/;
      
      if (!brazilianPhoneRegex.test(cleanPhone)) {
        return res.status(400).json({
          success: false,
          message: 'Número de telefone inválido',
          error: 'Use o formato brasileiro: (XX) 9XXXX-XXXX ou XX9XXXXXXXX'
        });
      }
      
      // Normalizar o número
      let normalizedPhone = cleanPhone;
      
      // Adicionar código do país se não tiver
      if (!normalizedPhone.startsWith('55') && normalizedPhone.length <= 11) {
        normalizedPhone = '55' + normalizedPhone;
      }
      
      // Adicionar 9 no celular se necessário
      if (normalizedPhone.length === 12 && !normalizedPhone.substring(4, 5).includes('9')) {
        normalizedPhone = normalizedPhone.substring(0, 4) + '9' + normalizedPhone.substring(4);
      }
      
      req.body[phoneField] = normalizedPhone;
    }
    
    next();
  };
};

/**
 * Middleware para validar intervalos de tempo
 */
export const validateTimeInterval = (minField = 'interval_min', maxField = 'interval_max') => {
  return (req, res, next) => {
    const minInterval = req.body[minField];
    const maxInterval = req.body[maxField];
    
    if (minInterval && maxInterval) {
      if (parseInt(minInterval) >= parseInt(maxInterval)) {
        return res.status(400).json({
          success: false,
          message: 'Intervalo inválido',
          error: 'Intervalo mínimo deve ser menor que o máximo'
        });
      }
      
      // Validar valores mínimos para evitar spam
      if (parseInt(minInterval) < 1000) {
        return res.status(400).json({
          success: false,
          message: 'Intervalo muito baixo',
          error: 'Intervalo mínimo deve ser pelo menos 1000ms (1 segundo)'
        });
      }
    }
    
    next();
  };
};

/**
 * Middleware para validar mensagens
 */
export const validateMessage = (messageField = 'message') => {
  return (req, res, next) => {
    const message = req.body[messageField];
    
    if (message) {
      // Verificar tamanho
      if (message.length > 4096) {
        return res.status(400).json({
          success: false,
          message: 'Mensagem muito longa',
          error: 'Mensagem deve ter no máximo 4096 caracteres'
        });
      }
      
      // Verificar se não está vazia após trim
      if (message.trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Mensagem vazia',
          error: 'Mensagem não pode estar vazia'
        });
      }
      
      // Verificar padrões suspeitos (spam)
      const spamPatterns = [
        /(.)\1{10,}/g, // Caracteres repetidos
        /https?:\/\/[^\s]+/gi, // URLs (opcional, dependendo da política)
      ];
      
      for (const pattern of spamPatterns) {
        if (pattern.test(message)) {
          console.warn(`⚠️ Mensagem suspeita detectada: ${message.substring(0, 50)}...`);
          // Não bloquear, apenas logar
          break;
        }
      }
    }
    
    next();
  };
};

/**
 * Middleware para logging de requisições
 */
export const requestLogger = (req, res, next) => {
  const start = Date.now();
  
  // Log da requisição
  console.log(`📥 ${req.method} ${req.originalUrl} - ${req.ip} - ${new Date().toISOString()}`);
  
  // Interceptar resposta para log
  const originalSend = res.send;
  res.send = function(data) {
    const duration = Date.now() - start;
    const statusColor = res.statusCode >= 400 ? '❌' : '✅';
    
    console.log(`📤 ${statusColor} ${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms`);
    
    originalSend.call(this, data);
  };
  
  next();
};

/**
 * Middleware para CORS personalizado
 */
export const corsHandler = (req, res, next) => {
  const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:3001'
  ];
  
  const origin = req.headers.origin;
  
  if (allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Max-Age', '86400'); // 24 horas
  
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }
  
  next();
};
