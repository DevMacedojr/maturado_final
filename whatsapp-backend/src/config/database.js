const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// Configuração do banco de dados
const DATABASE_PATH = process.env.DATABASE_PATH || path.join(__dirname, '../../database/whatsapp.db');

/**
 * Classe para gerenciar a conexão com o banco de dados SQLite
 */
class Database {
  constructor() {
    this.db = null;
    this.isConnected = false;
  }

  /**
   * Conecta ao banco de dados
   */
  async connect() {
    return new Promise((resolve, reject) => {
      try {
        // Criar diretório do banco se não existir
        const dbDir = path.dirname(DATABASE_PATH);
        if (!fs.existsSync(dbDir)) {
          fs.mkdirSync(dbDir, { recursive: true });
        }

        this.db = new sqlite3.Database(DATABASE_PATH, (err) => {
          if (err) {
            console.error('❌ Erro ao conectar ao banco de dados:', err);
            reject(err);
          } else {
            console.log('✅ Conectado ao banco de dados SQLite');
            this.isConnected = true;
            
            // Habilitar foreign keys
            this.db.run('PRAGMA foreign_keys = ON');
            
            resolve();
          }
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Executa uma query
   */
  async run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, changes: this.changes });
        }
      });
    });
  }

  /**
   * Executa uma query e retorna uma linha
   */
  async get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  /**
   * Executa uma query e retorna todas as linhas
   */
  async all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  /**
   * Fecha a conexão com o banco
   */
  async close() {
    return new Promise((resolve, reject) => {
      if (this.db) {
        this.db.close((err) => {
          if (err) {
            reject(err);
          } else {
            console.log('✅ Conexão com banco de dados fechada');
            this.isConnected = false;
            resolve();
          }
        });
      } else {
        resolve();
      }
    });
  }

  /**
   * Verifica se está conectado
   */
  isConnectedToDatabase() {
    return this.isConnected;
  }

  /**
   * Obtém a instância do banco
   */
  getInstance() {
    return this.db;
  }
}

// Exportar instância singleton
module.exports = new Database();
