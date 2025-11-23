# GalaxyPanel Frontend

Frontend do GalaxyPanel v2 - Sistema de hospedagem Habbo com tema GalaxyServers.

## 🚀 Tecnologias

- **Vue.js 3** - Framework JavaScript progressivo
- **PrimeVue** - Componentes UI modernos
- **Vue Router** - Roteamento SPA
- **Vite** - Build tool e dev server
- **TypeScript** - Tipagem estática
- **Tailwind CSS** - Framework CSS utilitário

## 🎨 Design

O design replica exatamente o painel GalaxyServers original usando **Tailwind CSS + PrimeVue**:
- **Cores**: `#6259ca` (roxo principal), `#9b92ff` (roxo claro)
- **Tema**: Galaxy com gradientes cósmicos
- **Layout**: Sidebar responsiva, header fixo, cards customizados
- **Componentes**: **PrimeVue** (DataTable, Dialog, Button, Toast, etc.) + **Tailwind CSS** para customização
- **Componentes Customizados**: GalaxyCard, GalaxyButton para design consistente

## 📁 Estrutura

```
src/
├── layouts/          # Layouts principais (Admin, Auth)
├── views/           # Páginas do sistema
│   ├── admin/       # Painel administrativo
│   └── auth/        # Páginas de autenticação
├── router/          # Configuração de rotas
├── style.css        # Estilos globais
└── main.ts          # Ponto de entrada
```

## 🛠️ Instalação

```bash
# Instalar dependências
npm install

# Executar em modo desenvolvimento
npm run dev

# Build para produção
npm run build

# Preview do build
npm run preview
```

## 🌐 Páginas Disponíveis

### Admin
- `/admin/dashboard` - Dashboard principal com estatísticas
- `/admin/servers` - Lista de servidores
- `/admin/servers/create` - Criar novo servidor
- `/admin/servers/plans` - Gestão de planos (com permissões)
- `/admin/manage/cms` - Gestão de CMS
- `/admin/manage/db` - Gestão de banco de dados
- `/admin/resellers` - Lista de revendedores
- `/admin/resellers/plans` - Planos de revendedores
- `/admin/activity/*` - Logs de atividade
- `/admin/messages/*` - Sistema de mensagens
- `/admin/api` - API e documentação

### Autenticação
- `/admin/login` - Login do administrador

## 🔧 Scripts Disponíveis

- `npm run dev` - Servidor de desenvolvimento
- `npm run build` - Build para produção
- `npm run preview` - Preview do build
- `npm run lint` - Lint do código

## 🌟 Características

- **Design Responsivo** - Funciona em desktop e mobile
- **Tema Escuro** - Suporte a tema escuro
- **Sistema de Permissões** - Controle granular de acesso
- **Upload de Arquivos** - Gestão de CMS e bancos
- **API Integration** - Pronto para conectar com backend
- **Tailwind CSS + PrimeVue** - Melhor dos dois mundos: design customizado + componentes robustos
- **Componentes Customizados** - GalaxyCard, GalaxyButton para consistência visual

## 🛠️ **Tailwind CSS + PrimeVue**

Esta implementação combina o melhor dos dois mundos:

### **Tailwind CSS** para:
- **Design System** customizado com cores GalaxyServers
- **Utilitários** para layout e espaçamento rápido
- **Responsividade** nativa
- **Customização** total do visual

### **PrimeVue** para:
- **Componentes robustos**: DataTable, Dialog, Toast, Button
- **Funcionalidades avançadas**: paginação, filtros, ordenação
- **Acessibilidade** built-in
- **Performance** otimizada

### **Exemplo de Integração:**

```vue
<template>
  <!-- Tailwind para layout customizado -->
  <div class="galaxy-card p-6 bg-white rounded-lg shadow-custom">
    <!-- PrimeVue para componentes funcionais -->
    <DataTable :value="servers" paginator stripedRows>
      <Column field="usuario" header="Usuário" sortable />
      <Column header="Ações">
        <template #body="slotProps">
          <!-- Tailwind para botões customizados -->
          <button class="btn-main-primary px-3 py-1 text-sm">
            Editar
          </button>
        </template>
      </Column>
    </DataTable>
  </div>
</template>
```
- **TypeScript** - Tipagem completa
- **Performance** - Vite para builds rápidos

## 📱 Responsividade

O layout se adapta automaticamente:
- **Desktop**: Sidebar lateral completa
- **Tablet**: Sidebar recolhível
- **Mobile**: Menu hamburger

## 🎯 Próximos Passos

1. Implementar backend Node.js
2. Conectar APIs
3. Adicionar autenticação JWT
4. Implementar WebSocket para logs
5. Adicionar testes automatizados
