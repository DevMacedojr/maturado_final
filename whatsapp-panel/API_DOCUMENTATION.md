# API Documentation - Maturador e Disparador de WhatsApp

Este documento descreve os endpoints REST e WebSocket que o backend deve implementar para integração com o frontend.

## Base URL

```
http://localhost:3000/api
```

## REST Endpoints

### Maturador

#### Iniciar Campanha de Maturação

```http
POST /api/maturador/start
Content-Type: application/json

{
  "campaignId": "maturador-1234567890",
  "numbers": ["+5511999999999", "+5511888888888"],
  "messages": ["Olá! Esta é a primeira mensagem.", "Esta é a segunda mensagem."],
  "settings": {
    "intervalMs": 5000,
    "retries": 3,
    "ignoreDuplicates": true,
    "useVerifiedNumbers": false
  }
}
```

**Response:**
```json
{
  "success": true,
  "campaignId": "maturador-1234567890",
  "message": "Campanha iniciada com sucesso"
}
```

#### Pausar Campanha de Maturação

```http
POST /api/maturador/pause
Content-Type: application/json

{
  "campaignId": "maturador-1234567890"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Campanha pausada"
}
```

#### Parar Campanha de Maturação

```http
POST /api/maturador/stop
Content-Type: application/json

{
  "campaignId": "maturador-1234567890"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Campanha parada"
}
```

### Disparador

#### Iniciar Campanha de Disparo

```http
POST /api/disparador/start
Content-Type: application/json

{
  "campaignId": "disparador-1234567890",
  "numbers": ["+5511999999999", "+5511888888888"],
  "messages": ["Mensagem da campanha"],
  "settings": {
    "intervalMs": 5000,
    "retries": 3,
    "ignoreDuplicates": true,
    "useVerifiedNumbers": false
  },
  "scheduleAt": "2024-12-31T23:59:59.000Z" // Opcional
}
```

**Response:**
```json
{
  "success": true,
  "campaignId": "disparador-1234567890",
  "message": "Campanha iniciada com sucesso",
  "scheduledAt": "2024-12-31T23:59:59.000Z"
}
```

#### Pausar Campanha de Disparo

```http
POST /api/disparador/pause
Content-Type: application/json

{
  "campaignId": "disparador-1234567890"
}
```

#### Parar Campanha de Disparo

```http
POST /api/disparador/stop
Content-Type: application/json

{
  "campaignId": "disparador-1234567890"
}
```

### Logs

#### Obter Logs da Campanha

```http
GET /api/campaigns/:campaignId/logs?limit=100&filter=success
```

**Query Parameters:**
- `limit` (opcional): Número máximo de logs a retornar (padrão: 100)
- `filter` (opcional): Filtrar por status (`success`, `failed`, `pending`)

**Response:**
```json
[
  {
    "id": "log-1",
    "timestamp": "2024-01-01T12:00:00.000Z",
    "campaignId": "maturador-1234567890",
    "phoneNumber": "+5511999999999",
    "status": "success",
    "message": "Mensagem enviada com sucesso",
    "error": null
  },
  {
    "id": "log-2",
    "timestamp": "2024-01-01T12:00:05.000Z",
    "campaignId": "maturador-1234567890",
    "phoneNumber": "+5511888888888",
    "status": "failed",
    "message": null,
    "error": "Número não encontrado no WhatsApp"
  }
]
```

#### Exportar Logs

```http
GET /api/campaigns/:campaignId/logs/export
```

**Response:**
- Content-Type: `text/csv`
- Arquivo CSV com todos os logs da campanha

## WebSocket

### Conexão

```
ws://localhost:3000/ws
```

### Mensagens do Servidor para o Cliente

#### Log de Envio

```json
{
  "type": "log",
  "data": {
    "id": "log-123",
    "timestamp": "2024-01-01T12:00:00.000Z",
    "campaignId": "maturador-1234567890",
    "phoneNumber": "+5511999999999",
    "status": "success",
    "message": "Mensagem enviada com sucesso",
    "error": null
  }
}
```

#### Atualização de Estatísticas

```json
{
  "type": "stats",
  "data": {
    "total": 100,
    "sent": 50,
    "completed": 45,
    "failed": 5,
    "successRate": 90.0
  }
}
```

#### Status da Conexão

```json
{
  "type": "status",
  "data": {
    "connected": true
  }
}
```

## Tipos TypeScript

### StartCampaignPayload

```typescript
interface StartCampaignPayload {
  campaignId: string;
  numbers: string[];
  messages: string[];
  settings: CampaignSettings;
  scheduleAt?: string; // ISO 8601 date string
}
```

### CampaignSettings

```typescript
interface CampaignSettings {
  intervalMs: number;
  retries: number;
  ignoreDuplicates: boolean;
  useVerifiedNumbers: boolean;
}
```

### LogEntry

```typescript
interface LogEntry {
  id: string;
  timestamp: Date;
  campaignId: string;
  phoneNumber: string;
  status: 'success' | 'failed' | 'pending';
  message?: string;
  error?: string;
}
```

### CampaignStats

```typescript
interface CampaignStats {
  total: number;
  sent: number;
  completed: number;
  failed: number;
  successRate: number;
}
```

## Códigos de Status HTTP

- `200 OK`: Requisição bem-sucedida
- `400 Bad Request`: Dados inválidos
- `404 Not Found`: Campanha não encontrada
- `500 Internal Server Error`: Erro no servidor

## Tratamento de Erros

Todas as respostas de erro devem seguir o formato:

```json
{
  "success": false,
  "message": "Descrição do erro",
  "code": "ERROR_CODE"
}
```

## Notas de Implementação

1. **Rate Limiting**: Implemente rate limiting para evitar sobrecarga
2. **Validação**: Valide todos os números de telefone antes de processar
3. **Persistência**: Armazene logs e estatísticas em banco de dados
4. **WebSocket**: Mantenha conexão WebSocket ativa e envie atualizações em tempo real
5. **Agendamento**: Use um sistema de filas (ex: Bull, Agenda) para campanhas agendadas
6. **Segurança**: Implemente autenticação e autorização
7. **CORS**: Configure CORS adequadamente para permitir requisições do frontend

## Exemplo de Implementação Backend (Node.js/Express)

```javascript
// Exemplo básico - não use em produção sem melhorias de segurança

const express = require('express');
const WebSocket = require('ws');
const app = express();

app.use(express.json());

// REST endpoints
app.post('/api/maturador/start', (req, res) => {
  const { campaignId, numbers, messages, settings } = req.body;
  
  // Implementar lógica de início de campanha
  
  res.json({
    success: true,
    campaignId,
    message: 'Campanha iniciada com sucesso'
  });
});

// WebSocket
const wss = new WebSocket.Server({ port: 3001 });

wss.on('connection', (ws) => {
  console.log('Cliente conectado');
  
  // Enviar atualizações
  setInterval(() => {
    ws.send(JSON.stringify({
      type: 'stats',
      data: {
        total: 100,
        sent: 50,
        completed: 45,
        failed: 5,
        successRate: 90.0
      }
    }));
  }, 5000);
});

app.listen(3000, () => {
  console.log('API rodando na porta 3000');
});
```

## Suporte

Para dúvidas sobre a API, entre em contato com a equipe de desenvolvimento.
