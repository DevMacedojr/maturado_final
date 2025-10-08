# Documentação da API - Backend WhatsApp

Este documento detalha os endpoints da API REST para o backend do sistema de Maturador e Disparador de WhatsApp.

**URL Base:** `http://localhost:3001/api`

---

## Autenticação

Atualmente, a API não requer autenticação. No entanto, foram implementados mecanismos de rate limiting para prevenir abusos.

---

## 1. Campanhas (`/campaigns`)

Recursos para gerenciar campanhas de maturação e disparo.

### 1.1. Listar Campanhas

- **Endpoint:** `GET /campaigns`
- **Descrição:** Retorna uma lista de todas as campanhas, com opção de filtros.
- **Query Params (Opcionais):**
  - `status`: Filtra por status (`draft`, `scheduled`, `running`, `paused`, `completed`, `cancelled`).
  - `type`: Filtra por tipo (`maturation`, `broadcast`).
  - `search`: Busca por nome ou descrição.
  - `limit`: Número de resultados por página.
  - `page`: Número da página.
- **Resposta de Sucesso (200 OK):**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": 1,
        "name": "Campanha de Teste",
        "status": "completed",
        "stats": {
          "total_contacts": 10,
          "sent_count": 10,
          "delivered_count": 9,
          "failed_count": 1,
          "pending_count": 0,
          "success_rate": "90.00"
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1
    }
  }
  ```

### 1.2. Criar Campanha

- **Endpoint:** `POST /campaigns`
- **Descrição:** Cria uma nova campanha.
- **Corpo da Requisição (JSON):**
  ```json
  {
    "name": "Nova Campanha de Marketing",
    "description": "Campanha para clientes VIP",
    "message": "Olá {{nome}}, temos uma oferta especial para você!",
    "type": "broadcast",
    "scheduled_at": "2025-12-25T10:00:00Z",
    "interval_min": 5000,
    "interval_max": 10000
  }
  ```
- **Resposta de Sucesso (201 Created):**
  ```json
  {
    "success": true,
    "message": "Campanha criada com sucesso",
    "data": { ...dados da campanha... }
  }
  ```

### 1.3. Obter Detalhes da Campanha

- **Endpoint:** `GET /campaigns/:id`
- **Descrição:** Retorna os detalhes de uma campanha específica.
- **Resposta de Sucesso (200 OK):**
  ```json
  {
    "success": true,
    "data": { ...dados da campanha com estatísticas... }
  }
  ```

### 1.4. Iniciar, Pausar, Retomar e Cancelar

- **Endpoint:** `POST /campaigns/:id/start`
- **Endpoint:** `POST /campaigns/:id/pause`
- **Endpoint:** `POST /campaigns/:id/resume`
- **Endpoint:** `POST /campaigns/:id/cancel`
- **Descrição:** Controlam o ciclo de vida de uma campanha.
- **Resposta de Sucesso (200 OK):**
  ```json
  {
    "success": true,
    "message": "Campanha iniciada com sucesso",
    "data": { ...dados da campanha atualizados... }
  }
  ```

### 1.5. Adicionar Contatos à Campanha

- **Endpoint:** `POST /campaigns/:id/contacts`
- **Descrição:** Adiciona contatos a uma campanha. Pode receber IDs, números de telefone ou tags.
- **Corpo da Requisição (JSON):**
  ```json
  {
    "contact_ids": [1, 2, 3],
    "phone_numbers": ["5511999998888"],
    "tags": ["vip", "cliente-antigo"]
  }
  ```
- **Resposta de Sucesso (200 OK):**
  ```json
  {
    "success": true,
    "message": "3 contatos adicionados à campanha",
    "data": { "added_count": 3 }
  }
  ```

---

## 2. Contatos (`/contacts`)

Recursos para gerenciar a lista de contatos.

### 2.1. Listar Contatos

- **Endpoint:** `GET /contacts`
- **Descrição:** Retorna uma lista de contatos com filtros.
- **Query Params (Opcionais):**
  - `search`: Busca por nome, telefone ou email.
  - `tag`: Filtra por uma tag específica.
  - `is_active`: Filtra por contatos ativos (`true` ou `false`).
- **Resposta de Sucesso (200 OK):**
  ```json
  {
    "success": true,
    "data": [ { ...dados do contato... } ]
  }
  ```

### 2.2. Criar Contato

- **Endpoint:** `POST /contacts`
- **Descrição:** Cria um novo contato.
- **Corpo da Requisição (JSON):**
  ```json
  {
    "phone": "(11) 98765-4321",
    "name": "Fulano de Tal",
    "email": "fulano@example.com",
    "tags": ["novo-cliente"]
  }
  ```
- **Resposta de Sucesso (201 Created):**
  ```json
  {
    "success": true,
    "message": "Contato criado com sucesso",
    "data": { ...dados do contato... }
  }
  ```

### 2.3. Importar Contatos em Lote

- **Endpoint:** `POST /contacts/import`
- **Descrição:** Cria ou atualiza múltiplos contatos de uma vez.
- **Corpo da Requisição (JSON):**
  ```json
  {
    "contacts": [
      { "phone": "11911112222", "name": "Contato 1" },
      { "phone": "11933334444", "name": "Contato 2" }
    ]
  }
  ```
- **Resposta de Sucesso (200 OK):**
  ```json
  {
    "success": true,
    "message": "Importação concluída",
    "data": {
      "imported": 2,
      "updated": 0,
      "errors": []
    }
  }
  ```

---

## 3. Mensagens (`/messages`)

Recursos para visualizar e gerenciar o histórico de mensagens.

### 3.1. Listar Mensagens

- **Endpoint:** `GET /messages`
- **Descrição:** Retorna um histórico de todas as mensagens enviadas, com filtros.
- **Query Params (Opcionais):**
  - `campaign_id`: Filtra por ID da campanha.
  - `contact_id`: Filtra por ID do contato.
  - `status`: Filtra por status (`pending`, `sent`, `delivered`, `failed`).
  - `date_from` / `date_to`: Filtra por período.
- **Resposta de Sucesso (200 OK):**
  ```json
  {
    "success": true,
    "data": [ { ...dados da mensagem... } ]
  }
  ```

### 3.2. Obter Estatísticas de Mensagens

- **Endpoint:** `GET /messages/stats`
- **Descrição:** Retorna estatísticas gerais sobre o envio de mensagens.
- **Resposta de Sucesso (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "total_messages": 100,
      "sent_count": 95,
      "delivered_count": 90,
      "failed_count": 5,
      "success_rate": "90.00"
    }
  }
  ```

---

## 4. Status e Controle (`/` e `/status`)

Endpoints para monitorar a saúde e o estado dos serviços.

### 4.1. Health Check

- **Endpoint:** `GET /api/health`
- **Descrição:** Verifica se a API está online e respondendo.
- **Resposta de Sucesso (200 OK):**
  ```json
  {
    "success": true,
    "message": "API funcionando corretamente"
  }
  ```

### 4.2. Status Geral dos Serviços

- **Endpoint:** `GET /status`
- **Descrição:** Retorna um relatório completo do estado de todos os serviços (Banco de Dados, WhatsApp, Fila, Campanhas, WebSocket).
- **Resposta de Sucesso (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "database": { "connected": true, "status": "operational" },
      "whatsapp": { "status": "connected", "isConnected": true, ... },
      "queue": { "total_messages": 0, "queued_count": 0, ... },
      "campaigns": { "active_count": 0, "campaigns": [] },
      "websocket": { "connected_clients": 1, ... },
      "uptime": 3600.5
    }
  }
  ```

---

## WebSocket

O servidor WebSocket fornece atualizações em tempo real sobre o sistema.

- **URL:** `ws://localhost:3002`

### Eventos Enviados pelo Servidor

- `connection`: Enviado ao conectar.
- `whatsapp_status`: Atualizações sobre a conexão com o WhatsApp (e.g., `qr_code`, `connected`, `disconnected`).
- `campaign_status_change`: Mudanças no status de uma campanha (e.g., `running`, `paused`, `completed`).
- `message_sent`: Notificação de uma mensagem enviada (sucesso ou falha).
- `system_log`: Logs importantes do sistema.
- `stats_update`: Atualizações de estatísticas gerais.

### Eventos Recebidos pelo Servidor

- `subscribe`: Para se inscrever em uma sala (e.g., `{"type": "subscribe", "room": "campaigns"}`).
- `unsubscribe`: Para sair de uma sala.
- `ping`: Para verificar a conexão.

