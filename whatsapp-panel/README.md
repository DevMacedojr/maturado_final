# Maturador e Disparador de WhatsApp

Sistema frontend sofisticado para gerenciar campanhas de maturação de chips e disparo de mensagens via WhatsApp Web.

## 🚀 Características

### Aba Maturador
- Upload e gerenciamento de números de telefone (CSV/TXT ou entrada manual)
- Validação de formato de números
- Gerenciamento de múltiplas mensagens com drag & drop
- Controles de campanha (Iniciar, Pausar, Parar)
- Logs em tempo real via WebSocket
- KPIs e estatísticas
- Gráfico de atividade de envios
- Exportação de logs
- Configurações personalizáveis (intervalo, tentativas, duplicatas)

### Aba Disparador
- Todas as funcionalidades do Maturador
- Agendamento de campanhas (envio imediato ou programado)
- Sistema de templates reutilizáveis
- Resumo detalhado da campanha
- Checkbox de consentimento e compliance
- Layout otimizado para disparo em massa

## 🛠️ Tecnologias

- **React 19** + **TypeScript**
- **Vite** - Build tool
- **Tailwind CSS** - Estilização
- **shadcn/ui** - Componentes UI
- **Zustand** - Gerenciamento de estado
- **React Query** - Gerenciamento de dados
- **Recharts** - Gráficos
- **Framer Motion** - Animações
- **WebSocket** - Comunicação em tempo real

## 📦 Instalação

1. Clone o repositório
2. Instale as dependências:

\`\`\`bash
pnpm install
\`\`\`

3. Configure as variáveis de ambiente:

\`\`\`bash
cp .env.example .env
\`\`\`

Edite o arquivo `.env` com suas configurações:

\`\`\`env
VITE_API_BASE_URL=http://localhost:3000/api
VITE_WS_URL=ws://localhost:3000/ws
\`\`\`

## 🚀 Executando

### Modo de desenvolvimento

\`\`\`bash
pnpm run dev
\`\`\`

O aplicativo estará disponível em `http://localhost:5173`

### Build para produção

\`\`\`bash
pnpm run build
\`\`\`

### Preview da build

\`\`\`bash
pnpm run preview
\`\`\`

## 🔌 Integração com Backend

O frontend espera os seguintes endpoints REST:

### Maturador
- `POST /api/maturador/start` - Iniciar campanha
- `POST /api/maturador/pause` - Pausar campanha
- `POST /api/maturador/stop` - Parar campanha

### Disparador
- `POST /api/disparador/start` - Iniciar campanha
- `POST /api/disparador/pause` - Pausar campanha
- `POST /api/disparador/stop` - Parar campanha

### Logs
- `GET /api/campaigns/:id/logs?limit=100&filter=success` - Obter logs
- `GET /api/campaigns/:id/logs/export` - Exportar logs

### WebSocket
- `ws://localhost:3000/ws` - Conexão WebSocket para atualizações em tempo real

Mensagens WebSocket esperadas:
\`\`\`json
{
  "type": "log",
  "data": {
    "id": "...",
    "timestamp": "...",
    "campaignId": "...",
    "phoneNumber": "...",
    "status": "success|failed|pending",
    "message": "...",
    "error": "..."
  }
}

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

{
  "type": "status",
  "data": {
    "connected": true
  }
}
\`\`\`

## 📁 Estrutura do Projeto

\`\`\`
whatsapp-panel/
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   └── TopBar.tsx
│   │   ├── maturador/
│   │   │   ├── ActivityChart.tsx
│   │   │   ├── ControlsBar.tsx
│   │   │   ├── KPICards.tsx
│   │   │   ├── MessagesList.tsx
│   │   │   ├── NumbersInput.tsx
│   │   │   ├── RealTimeLogs.tsx
│   │   │   └── SettingsPanel.tsx
│   │   ├── disparador/
│   │   │   ├── CampaignScheduler.tsx
│   │   │   ├── CampaignSummary.tsx
│   │   │   └── TemplateManager.tsx
│   │   ├── views/
│   │   │   ├── MaturadorView.tsx
│   │   │   └── DisparadorView.tsx
│   │   └── ui/ (shadcn/ui components)
│   ├── services/
│   │   ├── api.ts
│   │   └── websocket.ts
│   ├── store/
│   │   └── campaignStore.ts
│   ├── types/
│   │   └── index.ts
│   ├── App.tsx
│   ├── App.css
│   ├── main.tsx
│   └── index.css
├── public/
├── .env.example
├── package.json
├── tsconfig.json
├── vite.config.js
└── README.md
\`\`\`

## ⚙️ Configurações

### Intervalo entre envios
Recomendado: 5000ms (5 segundos) para evitar bloqueios do WhatsApp

### Tentativas
Número de tentativas em caso de falha (padrão: 3)

### Duplicatas
Opção para remover automaticamente números duplicados

### Números verificados
Opção para enviar apenas para números já verificados

## ⚠️ Avisos Importantes

1. **Compliance**: Este sistema deve ser usado apenas com consentimento dos destinatários
2. **Termos de Uso**: Respeite os termos de uso do WhatsApp
3. **LGPD**: Esteja em conformidade com a Lei Geral de Proteção de Dados
4. **Rate Limiting**: Configure intervalos adequados para evitar bloqueios

## 🎨 Identidade Visual

O design segue a identidade visual da **Creditall Holding**:
- Cores primárias: Verde (#10b981, #059669)
- Tema claro/escuro disponível
- Design moderno e profissional
- Micro-interações e animações suaves

## 📝 Licença

Este projeto é proprietário da Creditall Holding.

## 🤝 Suporte

Para suporte e dúvidas, entre em contato com a equipe de desenvolvimento.
