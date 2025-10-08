/**
 * Controlador para gerenciamento de contatos
 * Responsável por processar requisições relacionadas aos contatos
 */

import Contact from '../models/Contact.js';
import { validationResult } from 'express-validator';

class ContactController {
  /**
   * Lista todos os contatos
   * GET /api/contacts
   */
  static async index(req, res) {
    try {
      const { 
        is_active, 
        search, 
        tag, 
        limit, 
        page = 1 
      } = req.query;
      
      const filters = {
        is_active: is_active !== undefined ? is_active === 'true' : undefined,
        search,
        tag,
        limit: limit ? parseInt(limit) : undefined,
        offset: limit ? (parseInt(page) - 1) * parseInt(limit) : undefined
      };

      const contacts = await Contact.findAll(filters);

      res.json({
        success: true,
        data: contacts,
        pagination: {
          page: parseInt(page),
          limit: limit ? parseInt(limit) : null,
          total: contacts.length
        }
      });
    } catch (error) {
      console.error('Erro ao listar contatos:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Busca um contato específico
   * GET /api/contacts/:id
   */
  static async show(req, res) {
    try {
      const { id } = req.params;
      const contact = await Contact.findById(id);

      if (!contact) {
        return res.status(404).json({
          success: false,
          message: 'Contato não encontrado'
        });
      }

      res.json({
        success: true,
        data: contact
      });
    } catch (error) {
      console.error('Erro ao buscar contato:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Cria um novo contato
   * POST /api/contacts
   */
  static async create(req, res) {
    try {
      // Verificar erros de validação
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Dados inválidos',
          errors: errors.array()
        });
      }

      const contactData = req.body;
      
      // Verificar se o contato já existe
      const existingContact = await Contact.findByPhone(contactData.phone);
      if (existingContact) {
        return res.status(409).json({
          success: false,
          message: 'Já existe um contato com este número de telefone'
        });
      }

      const contact = await Contact.create(contactData);

      res.status(201).json({
        success: true,
        message: 'Contato criado com sucesso',
        data: contact
      });
    } catch (error) {
      console.error('Erro ao criar contato:', error);
      
      if (error.message.includes('telefone inválido')) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Atualiza um contato
   * PUT /api/contacts/:id
   */
  static async update(req, res) {
    try {
      // Verificar erros de validação
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Dados inválidos',
          errors: errors.array()
        });
      }

      const { id } = req.params;
      const updateData = req.body;

      // Se está atualizando o telefone, verificar se já existe
      if (updateData.phone) {
        const existingContact = await Contact.findByPhone(updateData.phone);
        if (existingContact && existingContact.id !== parseInt(id)) {
          return res.status(409).json({
            success: false,
            message: 'Já existe um contato com este número de telefone'
          });
        }
      }

      const contact = await Contact.update(id, updateData);

      if (!contact) {
        return res.status(404).json({
          success: false,
          message: 'Contato não encontrado'
        });
      }

      res.json({
        success: true,
        message: 'Contato atualizado com sucesso',
        data: contact
      });
    } catch (error) {
      console.error('Erro ao atualizar contato:', error);
      
      if (error.message.includes('telefone inválido')) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Exclui um contato
   * DELETE /api/contacts/:id
   */
  static async delete(req, res) {
    try {
      const { id } = req.params;
      const deleted = await Contact.delete(id);

      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: 'Contato não encontrado'
        });
      }

      res.json({
        success: true,
        message: 'Contato excluído com sucesso'
      });
    } catch (error) {
      console.error('Erro ao excluir contato:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Importa contatos em lote
   * POST /api/contacts/import
   */
  static async import(req, res) {
    try {
      const { contacts } = req.body;

      if (!contacts || !Array.isArray(contacts) || contacts.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Lista de contatos é obrigatória'
        });
      }

      const result = await Contact.bulkImport(contacts);

      res.json({
        success: true,
        message: 'Importação concluída',
        data: result
      });
    } catch (error) {
      console.error('Erro ao importar contatos:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Adiciona tags a um contato
   * POST /api/contacts/:id/tags
   */
  static async addTags(req, res) {
    try {
      const { id } = req.params;
      const { tags } = req.body;

      if (!tags || !Array.isArray(tags) || tags.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Tags são obrigatórias'
        });
      }

      const contact = await Contact.addTags(id, tags);

      if (!contact) {
        return res.status(404).json({
          success: false,
          message: 'Contato não encontrado'
        });
      }

      res.json({
        success: true,
        message: 'Tags adicionadas com sucesso',
        data: contact
      });
    } catch (error) {
      console.error('Erro ao adicionar tags:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Remove tags de um contato
   * DELETE /api/contacts/:id/tags
   */
  static async removeTags(req, res) {
    try {
      const { id } = req.params;
      const { tags } = req.body;

      if (!tags || !Array.isArray(tags) || tags.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Tags são obrigatórias'
        });
      }

      const contact = await Contact.removeTags(id, tags);

      if (!contact) {
        return res.status(404).json({
          success: false,
          message: 'Contato não encontrado'
        });
      }

      res.json({
        success: true,
        message: 'Tags removidas com sucesso',
        data: contact
      });
    } catch (error) {
      console.error('Erro ao remover tags:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Busca contatos por tags
   * GET /api/contacts/by-tags
   */
  static async findByTags(req, res) {
    try {
      const { tags, operator = 'OR' } = req.query;

      if (!tags) {
        return res.status(400).json({
          success: false,
          message: 'Tags são obrigatórias'
        });
      }

      const tagArray = Array.isArray(tags) ? tags : tags.split(',');
      const contacts = await Contact.findByTags(tagArray, operator);

      res.json({
        success: true,
        data: contacts
      });
    } catch (error) {
      console.error('Erro ao buscar contatos por tags:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Lista todas as tags disponíveis
   * GET /api/contacts/tags
   */
  static async getTags(req, res) {
    try {
      const tags = await Contact.getAllTags();

      res.json({
        success: true,
        data: tags
      });
    } catch (error) {
      console.error('Erro ao buscar tags:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Obtém estatísticas dos contatos
   * GET /api/contacts/stats
   */
  static async getStats(req, res) {
    try {
      const stats = await Contact.getStats();

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Ativa contatos em lote
   * POST /api/contacts/bulk-activate
   */
  static async bulkActivate(req, res) {
    try {
      const { contact_ids } = req.body;

      if (!contact_ids || !Array.isArray(contact_ids) || contact_ids.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'IDs de contatos são obrigatórios'
        });
      }

      const activatedCount = await Contact.bulkActivate(contact_ids);

      res.json({
        success: true,
        message: `${activatedCount} contatos ativados com sucesso`,
        data: { activated_count: activatedCount }
      });
    } catch (error) {
      console.error('Erro ao ativar contatos:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Desativa contatos em lote
   * POST /api/contacts/bulk-deactivate
   */
  static async bulkDeactivate(req, res) {
    try {
      const { contact_ids } = req.body;

      if (!contact_ids || !Array.isArray(contact_ids) || contact_ids.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'IDs de contatos são obrigatórios'
        });
      }

      const deactivatedCount = await Contact.bulkDeactivate(contact_ids);

      res.json({
        success: true,
        message: `${deactivatedCount} contatos desativados com sucesso`,
        data: { deactivated_count: deactivatedCount }
      });
    } catch (error) {
      console.error('Erro ao desativar contatos:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Busca contato por telefone
   * GET /api/contacts/by-phone/:phone
   */
  static async findByPhone(req, res) {
    try {
      const { phone } = req.params;
      const contact = await Contact.findByPhone(phone);

      if (!contact) {
        return res.status(404).json({
          success: false,
          message: 'Contato não encontrado'
        });
      }

      res.json({
        success: true,
        data: contact
      });
    } catch (error) {
      console.error('Erro ao buscar contato por telefone:', error);
      
      if (error.message.includes('telefone inválido')) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }

  /**
   * Valida formato de telefone
   * POST /api/contacts/validate-phone
   */
  static async validatePhone(req, res) {
    try {
      const { phone } = req.body;

      if (!phone) {
        return res.status(400).json({
          success: false,
          message: 'Número de telefone é obrigatório'
        });
      }

      const isValid = Contact.isValidPhone(phone);
      const formattedPhone = isValid ? Contact.formatPhone(phone) : null;

      res.json({
        success: true,
        data: {
          is_valid: isValid,
          formatted_phone: formattedPhone,
          original_phone: phone
        }
      });
    } catch (error) {
      res.json({
        success: true,
        data: {
          is_valid: false,
          formatted_phone: null,
          original_phone: req.body.phone,
          error: error.message
        }
      });
    }
  }

  /**
   * Exporta contatos
   * GET /api/contacts/export
   */
  static async export(req, res) {
    try {
      const { format = 'json', ...filters } = req.query;
      const contacts = await Contact.findAll(filters);

      if (format === 'csv') {
        // Implementar exportação CSV se necessário
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="contacts.csv"');
        res.send('CSV export not implemented yet');
      } else {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename="contacts.json"');
        res.json({
          contacts,
          exported_at: new Date().toISOString(),
          total: contacts.length
        });
      }
    } catch (error) {
      console.error('Erro ao exportar contatos:', error);
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: error.message
      });
    }
  }
}

export default ContactController;
