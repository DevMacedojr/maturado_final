# # 🚀 Instalação Rápida - WhatsApp Backend

## ⚡ Início Rápido

```bash
# 1. Extrair o arquivo
unzip whatsapp-backend-final.zip
cd whatsapp-backend

# 2. Instalar dependências
npm install

# 3. Configurar ambiente (opcional)
cp .env.example .env

# 4. Inicializar banco de dados
npm run init-db

# 5. Iniciar servidor
npm start
```

## 🎯 URLs de Acesso

- **API:** http://localhost:3000/api
- **WebSocket:** ws://localhost:3000/ws
- **Status:** http://localhost:3000/status

## 🔧 Configuração do Frontend

No seu frontend, configure:

```javascript
// services/api.ts
const API_BASE_URL = 'http://localhost:3000/api';

// services/websocket.ts  
const WEBSOCKET_URL = 'ws://localhost:3000/ws';
```

## 📋 Endpoints Principais

### Maturador
- `POST /api/maturador/start` - Iniciar campanha
- `POST /api/maturador/pause` - Pausar campanha  
- `POST /api/maturador/stop` - Parar campanha

### Disparador
- `POST /api/disparador/start` - Iniciar campanha
- `POST /api/disparador/pause` - Pausar campanha
- `POST /api/disparador/stop` - Parar campanha

### Logs
- `GET /api/campaigns/:id/logs` - Obter logs
- `GET /api/campaigns/:id/logs/export` - Exportar CSV

## ✅ Pronto!

O backend está **100% compatível** com seu frontend e pronto para uso!
