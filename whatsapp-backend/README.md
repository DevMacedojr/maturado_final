# Backend WhatsApp - Sistema de Maturador e Disparador

**Desenvolvido por Manus AI**

Este é um backend completo em Node.js/Express para o sistema de Maturador e Disparador de WhatsApp, implementando todas as funcionalidades necessárias para automatizar o envio de mensagens via WhatsApp Web.

## 🚀 Características Principais

O sistema oferece uma solução robusta e escalável para gerenciamento de campanhas de WhatsApp, incluindo recursos avançados de automação, monitoramento em tempo real e controle de taxa de envio para garantir conformidade com os termos de uso do WhatsApp.

### Funcionalidades Implementadas

**API REST Completa:** Endpoints para gerenciar campanhas, contatos e mensagens com validação robusta e tratamento de erros.

**Comunicação WebSocket:** Servidor WebSocket para atualizações em tempo real sobre status de campanhas, conexão do WhatsApp e logs do sistema.

**Integração WhatsApp Web:** Automação completa do WhatsApp Web usando Puppeteer, incluindo detecção de QR Code, verificação de status de entrega e reconexão automática.

**Gerenciamento de Campanhas:** Sistema completo para criar, agendar, executar, pausar e monitorar campanhas de maturação e disparo.

**Sistema de Filas:** Controle inteligente de taxa de envio com sistema de filas, retry automático e rate limiting para evitar bloqueios.

**Banco de Dados SQLite:** Persistência de dados com SQLite, incluindo modelos para campanhas, contatos, mensagens e logs.

**Validações e Segurança:** Middleware robusto para validação de dados, sanitização de entrada, rate limiting e tratamento de erros.

## 📋 Requisitos do Sistema

### Requisitos Mínimos

| Componente | Versão Mínima | Recomendado |
|------------|---------------|-------------|
| Node.js | 18.0.0 | 20.0.0+ |
| npm | 8.0.0 | 10.0.0+ |
| RAM | 2GB | 4GB+ |
| Armazenamento | 1GB | 2GB+ |
| Sistema Operacional | Ubuntu 20.04, Windows 10, macOS 10.15 | Ubuntu 22.04+ |

### Dependências Principais

O sistema utiliza as seguintes bibliotecas principais para garantir funcionalidade e performance:

- **Express.js 4.18+:** Framework web para Node.js
- **Puppeteer 23.11+:** Automação do navegador para WhatsApp Web
- **SQLite3 5.1+:** Banco de dados leve e eficiente
- **WebSocket (ws) 8.14+:** Comunicação em tempo real
- **Express-validator 7.0+:** Validação de dados de entrada

## 🛠️ Instalação e Configuração

### Instalação Automática

O método mais simples é usar o script de instalação automatizada:

```bash
# Clonar ou baixar o projeto
cd whatsapp-backend

# Executar script de instalação
./install.sh
```

### Instalação Manual

Para instalação manual, siga os passos detalhados abaixo:

```bash
# 1. Verificar Node.js
node --version  # Deve ser 18.0.0 ou superior

# 2. Instalar dependências
npm install

# 3. Criar arquivo de configuração
cp .env.example .env

# 4. Criar diretórios necessários
mkdir -p database sessions logs backups

# 5. Inicializar banco de dados
node src/config/initDatabase.js
```

### Configuração do Ambiente

Edite o arquivo `.env` para configurar as variáveis de ambiente:

```env
# Configurações do Servidor
NODE_ENV=development
PORT=3001
WEBSOCKET_PORT=3002

# Configurações do Banco de Dados
DATABASE_PATH=./database/whatsapp.db

# Configurações do WhatsApp
AUTO_START_WHATSAPP=false
WHATSAPP_TIMEOUT=30000

# Configurações de Rate Limiting
MAX_MESSAGES_PER_MINUTE=10
MIN_INTERVAL_BETWEEN_MESSAGES=6000

# Configurações de Segurança
API_RATE_LIMIT=1000
STRICT_RATE_LIMIT=10
```

## 🚀 Execução do Sistema

### Inicialização do Servidor

Para iniciar o servidor backend, utilize um dos comandos abaixo:

```bash
# Método recomendado
npm start

# Ou diretamente
node start.js

# Modo desenvolvimento (com auto-reload)
npm run dev
```

### Verificação do Status

Após a inicialização, verifique se todos os serviços estão funcionando:

```bash
# Verificar API
curl http://localhost:3001/api/health

# Verificar status completo
curl http://localhost:3001/status
```

### Logs do Sistema

O sistema fornece logs detalhados para monitoramento:

```bash
# Logs em tempo real
tail -f logs/app.log

# Logs de erro
tail -f logs/error.log
```

## 📡 Integração com Frontend

### Configuração da API

Configure o frontend para se conectar ao backend usando as seguintes URLs:

```javascript
// Configuração da API REST
const API_BASE_URL = 'http://localhost:3001/api';

// Configuração do WebSocket
const WEBSOCKET_URL = 'ws://localhost:3002';
```

### Endpoints Principais

Os endpoints mais importantes para integração com o frontend são:

| Endpoint | Método | Descrição |
|----------|--------|-----------|
| `/api/campaigns` | GET, POST | Gerenciar campanhas |
| `/api/contacts` | GET, POST | Gerenciar contatos |
| `/api/messages` | GET | Histórico de mensagens |
| `/status` | GET | Status dos serviços |

### Comunicação WebSocket

Para receber atualizações em tempo real, conecte-se ao WebSocket:

```javascript
const ws = new WebSocket('ws://localhost:3002');

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  
  switch(data.type) {
    case 'whatsapp_status':
      // Atualizar status do WhatsApp
      break;
    case 'campaign_status_change':
      // Atualizar status da campanha
      break;
    case 'message_sent':
      // Atualizar contador de mensagens
      break;
  }
};
```

## 🔧 Configurações Avançadas

### Rate Limiting

O sistema implementa controle de taxa para evitar bloqueios do WhatsApp:

```javascript
// Configurações padrão (podem ser alteradas via API)
const rateLimitConfig = {
  messagesPerMinute: 10,
  minInterval: 6000,  // 6 segundos
  maxInterval: 10000, // 10 segundos
  maxRetries: 3
};
```

### Backup Automático

Configure backup automático do banco de dados:

```bash
# Criar backup manual
cp database/whatsapp.db backups/backup-$(date +%Y%m%d-%H%M%S).db

# Configurar backup automático (crontab)
0 2 * * * /path/to/backup-script.sh
```

### Monitoramento

Para monitoramento em produção, configure logs estruturados:

```javascript
// Configuração de logs
const logConfig = {
  level: 'info',
  format: 'json',
  transports: [
    new winston.transports.File({ filename: 'logs/app.log' }),
    new winston.transports.Console()
  ]
};
```

## 🛡️ Segurança e Compliance

### Medidas de Segurança Implementadas

O sistema implementa várias camadas de segurança para proteger dados e operações:

**Validação de Entrada:** Todos os dados de entrada são validados e sanitizados usando express-validator.

**Rate Limiting:** Proteção contra ataques de força bruta e uso excessivo da API.

**Sanitização:** Remoção automática de scripts maliciosos e caracteres perigosos.

**Headers de Segurança:** Implementação de headers HTTP seguros usando Helmet.js.

### Compliance com WhatsApp

Para manter conformidade com os termos de uso do WhatsApp:

- **Intervalos Respeitosos:** Mínimo de 6 segundos entre mensagens
- **Rate Limiting:** Máximo de 10 mensagens por minuto por padrão
- **Detecção de Bloqueios:** Monitoramento automático de status de conexão
- **Retry Inteligente:** Sistema de tentativas com backoff exponencial

### Responsabilidades do Usuário

> **Importante:** O usuário é responsável por garantir que o uso do sistema esteja em conformidade com:
> - Termos de Uso do WhatsApp
> - Lei Geral de Proteção de Dados (LGPD)
> - Regulamentações locais de marketing digital
> - Políticas de spam e comunicação não solicitada

## 🔍 Troubleshooting

### Problemas Comuns

**Erro de Conexão com WhatsApp:**
```bash
# Verificar se o Chrome/Chromium está instalado
google-chrome --version

# Limpar sessão do WhatsApp
rm -rf sessions/*

# Reiniciar serviço
npm restart
```

**Banco de Dados Corrompido:**
```bash
# Fazer backup
cp database/whatsapp.db database/whatsapp.db.backup

# Reinicializar banco
rm database/whatsapp.db
node src/config/initDatabase.js
```

**Problemas de Performance:**
```bash
# Verificar uso de memória
ps aux | grep node

# Limpar logs antigos
find logs/ -name "*.log" -mtime +7 -delete

# Otimizar banco de dados
sqlite3 database/whatsapp.db "VACUUM;"
```

### Logs de Debug

Para ativar logs detalhados:

```bash
# Definir nível de log
export LOG_LEVEL=debug

# Executar com logs verbosos
DEBUG=* npm start
```

## 📊 Monitoramento e Métricas

### Métricas Disponíveis

O sistema coleta métricas importantes para monitoramento:

| Métrica | Descrição | Endpoint |
|---------|-----------|----------|
| Campanhas Ativas | Número de campanhas em execução | `/status` |
| Mensagens na Fila | Mensagens aguardando envio | `/api/messages/stats` |
| Taxa de Sucesso | Percentual de mensagens entregues | `/api/campaigns/:id/stats` |
| Conexão WhatsApp | Status da conexão | `/status` |

### Dashboard de Monitoramento

Para visualizar métricas em tempo real, conecte-se ao WebSocket e implemente um dashboard:

```javascript
// Exemplo de coleta de métricas
const metrics = {
  totalCampaigns: 0,
  activeCampaigns: 0,
  messagesSent: 0,
  messagesDelivered: 0,
  successRate: 0
};

// Atualizar métricas via WebSocket
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.type === 'stats_update') {
    Object.assign(metrics, data.data);
    updateDashboard(metrics);
  }
};
```

## 🧪 Testes

### Executar Testes

```bash
# Testes unitários
npm test

# Testes de integração
npm run test:integration

# Cobertura de código
npm run test:coverage
```

### Testes Manuais

Para testar funcionalidades específicas:

```bash
# Testar API
curl -X POST http://localhost:3001/api/contacts \
  -H "Content-Type: application/json" \
  -d '{"phone":"11999998888","name":"Teste"}'

# Testar WebSocket
wscat -c ws://localhost:3002
```

## 📚 Documentação Adicional

### Arquivos de Documentação

- **API_DOCS.md:** Documentação completa da API REST
- **CHANGELOG.md:** Histórico de versões e mudanças
- **CONTRIBUTING.md:** Guia para contribuições

### Estrutura do Projeto

```
whatsapp-backend/
├── src/
│   ├── config/          # Configurações e banco de dados
│   ├── controllers/     # Controladores da API
│   ├── models/          # Modelos de dados
│   ├── routes/          # Definição de rotas
│   ├── services/        # Lógica de negócios
│   ├── middleware/      # Middlewares personalizados
│   └── app.js          # Aplicação principal
├── database/           # Arquivos do banco SQLite
├── sessions/           # Sessões do WhatsApp
├── logs/              # Arquivos de log
├── backups/           # Backups do banco
└── docs/              # Documentação adicional
```

## 🤝 Suporte e Contribuições

### Obtendo Suporte

Para suporte técnico e dúvidas:

1. Consulte a documentação completa
2. Verifique os logs de erro
3. Abra uma issue no repositório
4. Entre em contato com a equipe de desenvolvimento

### Contribuindo

Contribuições são bem-vindas! Para contribuir:

1. Fork o repositório
2. Crie uma branch para sua feature
3. Implemente as mudanças
4. Adicione testes apropriados
5. Submeta um pull request

### Licença

Este projeto está licenciado sob a MIT License. Consulte o arquivo LICENSE para mais detalhes.

---

**Desenvolvido com ❤️ pela equipe Manus AI**

Para mais informações, visite nossa documentação completa ou entre em contato conosco.
