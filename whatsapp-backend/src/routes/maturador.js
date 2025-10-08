const express = require('express');
const { body } = require('express-validator');
const maturadorController = require('../controllers/maturadorController');

const router = express.Router();

/**
 * Validações para payload de início de campanha
 */
const startCampaignValidation = [
  body('campaignId')
    .notEmpty()
    .withMessage('ID da campanha é obrigatório')
    .isString()
    .withMessage('ID da campanha deve ser uma string'),
  
  body('numbers')
    .isArray({ min: 1 })
    .withMessage('Lista de números deve conter pelo menos um número')
    .custom((numbers) => {
      const phoneRegex = /^\+?\d{10,15}$/;
      for (const number of numbers) {
        if (!phoneRegex.test(number.replace(/\s+/g, ''))) {
          throw new Error(`Número inválido: ${number}`);
        }
      }
      return true;
    }),
  
  body('messages')
    .isArray({ min: 1 })
    .withMessage('Lista de mensagens deve conter pelo menos uma mensagem')
    .custom((messages) => {
      for (const message of messages) {
        if (!message || message.trim().length === 0) {
          throw new Error('Mensagem não pode estar vazia');
        }
        if (message.length > 4096) {
          throw new Error('Mensagem muito longa (máximo 4096 caracteres)');
        }
      }
      return true;
    }),
  
  body('settings')
    .isObject()
    .withMessage('Configurações devem ser um objeto'),
  
  body('settings.intervalMs')
    .isInt({ min: 1000 })
    .withMessage('Intervalo deve ser pelo menos 1000ms'),
  
  body('settings.retries')
    .isInt({ min: 1, max: 10 })
    .withMessage('Tentativas devem estar entre 1 e 10'),
  
  body('settings.ignoreDuplicates')
    .isBoolean()
    .withMessage('ignoreDuplicates deve ser boolean'),
  
  body('settings.useVerifiedNumbers')
    .isBoolean()
    .withMessage('useVerifiedNumbers deve ser boolean'),
  
  body('scheduleAt')
    .optional()
    .isISO8601()
    .withMessage('Data de agendamento deve estar no formato ISO8601')
];

/**
 * Validações para controle de campanha
 */
const campaignControlValidation = [
  body('campaignId')
    .notEmpty()
    .withMessage('ID da campanha é obrigatório')
    .isString()
    .withMessage('ID da campanha deve ser uma string')
];

/**
 * @route POST /api/maturador/start
 * @desc Inicia uma campanha de maturação
 * @access Public
 */
router.post('/start', startCampaignValidation, maturadorController.start);

/**
 * @route POST /api/maturador/pause
 * @desc Pausa uma campanha de maturação
 * @access Public
 */
router.post('/pause', campaignControlValidation, maturadorController.pause);

/**
 * @route POST /api/maturador/stop
 * @desc Para uma campanha de maturação
 * @access Public
 */
router.post('/stop', campaignControlValidation, maturadorController.stop);

/**
 * @route GET /api/maturador/status/:campaignId
 * @desc Obtém o status de uma campanha de maturação
 * @access Public
 */
router.get('/status/:campaignId', maturadorController.getStatus);

module.exports = router;
