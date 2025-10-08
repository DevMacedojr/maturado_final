#!/bin/bash

# Script de instalação do WhatsApp Backend
# Este script configura o ambiente e instala todas as dependências necessárias

set -e

echo "🚀 Iniciando instalação do WhatsApp Backend..."

# Verificar se Node.js está instalado
if ! command -v node &> /dev/null; then
    echo "❌ Node.js não encontrado. Por favor, instale Node.js 18+ antes de continuar."
    echo "   Visite: https://nodejs.org/"
    exit 1
fi

# Verificar versão do Node.js
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js versão 18+ é necessária. Versão atual: $(node -v)"
    exit 1
fi

echo "✅ Node.js $(node -v) encontrado"

# Verificar se npm está instalado
if ! command -v npm &> /dev/null; then
    echo "❌ npm não encontrado. Por favor, instale npm."
    exit 1
fi

echo "✅ npm $(npm -v) encontrado"

# Instalar dependências
echo "📦 Instalando dependências..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Erro ao instalar dependências"
    exit 1
fi

echo "✅ Dependências instaladas com sucesso"

# Criar arquivo .env se não existir
if [ ! -f .env ]; then
    echo "⚙️ Criando arquivo .env..."
    cp .env.example .env
    echo "✅ Arquivo .env criado. Configure as variáveis conforme necessário."
else
    echo "✅ Arquivo .env já existe"
fi

# Criar diretórios necessários
echo "📁 Criando diretórios..."
mkdir -p database
mkdir -p sessions
mkdir -p logs
mkdir -p backups

echo "✅ Diretórios criados"

# Inicializar banco de dados
echo "🗄️ Inicializando banco de dados..."
node src/config/initDatabase.js

if [ $? -ne 0 ]; then
    echo "❌ Erro ao inicializar banco de dados"
    exit 1
fi

echo "✅ Banco de dados inicializado"

# Tornar scripts executáveis
chmod +x start.js
chmod +x install.sh

echo ""
echo "🎉 Instalação concluída com sucesso!"
echo ""
echo "📋 Próximos passos:"
echo "   1. Configure o arquivo .env conforme suas necessidades"
echo "   2. Execute 'npm start' ou 'node start.js' para iniciar o servidor"
echo "   3. Acesse http://localhost:3001 para verificar se está funcionando"
echo ""
echo "📚 Documentação:"
echo "   - README.md: Instruções completas"
echo "   - API_DOCS.md: Documentação da API"
echo ""
echo "🔧 Comandos úteis:"
echo "   - npm start: Iniciar servidor"
echo "   - npm run dev: Iniciar em modo desenvolvimento"
echo "   - npm test: Executar testes"
echo ""
