const database = require('./database');

/**
 * Script de inicialização do banco de dados
 * Cria todas as tabelas necessárias para o sistema
 */

/**
 * Cria a tabela de campanhas
 */
async function createCampaignsTable() {
  const sql = `
    CREATE TABLE IF NOT EXISTS campaigns (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('maturador', 'disparador')),
      status TEXT NOT NULL DEFAULT 'idle' CHECK (status IN ('idle', 'running', 'paused', 'stopped', 'completed', 'scheduled')),
      settings TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      scheduled_at DATETIME,
      started_at DATETIME,
      completed_at DATETIME
    )
  `;
  
  await database.run(sql);
  console.log('✅ Tabela campaigns criada');
}

/**
 * Cria a tabela de contatos
 */
async function createContactsTable() {
  const sql = `
    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone_number TEXT UNIQUE NOT NULL,
      name TEXT,
      status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'verified')),
      campaign_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (campaign_id) REFERENCES campaigns (id)
    )
  `;
  
  await database.run(sql);
  console.log('✅ Tabela contacts criada');
}

/**
 * Cria a tabela de mensagens
 */
async function createMessagesTable() {
  const sql = `
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      campaign_id TEXT NOT NULL,
      phone_number TEXT NOT NULL,
      content TEXT NOT NULL,
      status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'delivered', 'failed')),
      error_message TEXT,
      sent_at DATETIME,
      delivered_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (campaign_id) REFERENCES campaigns (id)
    )
  `;
  
  await database.run(sql);
  console.log('✅ Tabela messages criada');
}

/**
 * Cria a tabela de logs
 */
async function createLogsTable() {
  const sql = `
    CREATE TABLE IF NOT EXISTS logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      campaign_id TEXT,
      phone_number TEXT,
      message TEXT,
      level TEXT DEFAULT 'info' CHECK (level IN ('info', 'warning', 'error', 'success')),
      status TEXT CHECK (status IN ('success', 'failed', 'pending')),
      error_message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (campaign_id) REFERENCES campaigns (id)
    )
  `;
  // ...existing code...

/**
 * Cria a tabela de fila de mensagens
 */
async function createMessageQueueTable() {
  const sql = `
    CREATE TABLE IF NOT EXISTS message_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contact_id INTEGER,
      campaign_id TEXT,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued',
      priority INTEGER NOT NULL DEFAULT 0,
      attempts INTEGER NOT NULL DEFAULT 0,
      max_attempts INTEGER NOT NULL DEFAULT 3,
      scheduled_for DATETIME NULL,
      created_at DATETIME NOT NULL DEFAULT (datetime('now')),
      updated_at DATETIME NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (contact_id) REFERENCES contacts(id),
      FOREIGN KEY (campaign_id) REFERENCES campaigns(id)
    )
  `;
  
  await database.run(sql);
  console.log('✅ Tabela message_queue criada');
}

// ...existing code...

async function initializeDatabase() {
  try {
    console.log('🗄️ Inicializando estrutura do banco de dados...');
    

    await createCampaignsTable();
    await createContactsTable();
    await createMessagesTable();
    await createLogsTable();
    await createMessageQueueTable(); // <-- Adicione esta linha
    
    console.log('✅ Banco de dados inicializado com sucesso!');
    

  } catch (error) {
    console.error('❌ Erro ao inicializar banco de dados:', error);
    throw error;
   throw error;
  }
}

// ...existing code...
  
  await database.run(sql);
  console.log('✅ Tabela logs criada');
}

/**
 * Função principal de inicialização
 */
async function initializeDatabase() {
  try {
    console.log('🗄️ Inicializando estrutura do banco de dados...');
    

    await createCampaignsTable();
    await createContactsTable();
    await createMessagesTable();
    await createLogsTable();
    
    console.log('✅ Banco de dados inicializado com sucesso!');
    

  } catch (error) {
    console.error('❌ Erro ao inicializar banco de dados:', error);
    throw error;
  }
}

// Executar se chamado diretamente
if (require.main === module) {
  (async () => {
    try {
      await database.connect();
      await initializeDatabase();
      await database.close();
    } catch (error) {
      console.error('❌ Erro:', error);
      process.exit(1);
    }
  })();
}

module.exports = { initializeDatabase };
