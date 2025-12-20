<template>
  <!-- Gestão de CMS - Tema Galaxy -->
  <div class="dashboard-galaxy">
    <!-- Modal de Sucesso/Erro -->
    <GalaxyModal
      :is-open="modal.isOpen"
      :title="modal.title"
      :message="modal.message"
      :type="modal.type"
      @close="closeModal"
      @confirm="handleModalConfirm"
    />
    <div class="dashboard-header mb-4">
      <h1 class="dashboard-title">
        <i class="fas fa-cogs mr-2"></i>
        Gestão de CMS
      </h1>
      <p class="dashboard-subtitle">Gerencie as CMS disponíveis para instalação nos servidores</p>
    </div>

    <!-- Card de CMS -->
    <div class="card-wrapper">
      <div class="action-card">
        <div class="action-header">
          <div class="action-icon">
            <i class="fas fa-cogs"></i>
          </div>
          <div class="action-info">
            <h3 class="action-title">CMS Disponíveis</h3>
            <p class="action-description">Gerencie as CMS disponíveis para instalação nos servidores</p>
          </div>
          <button @click="showUploadModal = true" class="btn-galaxy-primary">
            <i class="fas fa-plus"></i>
            Adicionar CMS
          </button>
        </div>
        <div class="action-content">

        <!-- Tabela de CMS -->
          <div class="table-wrapper">
            <div class="table-container">
              <table class="table-galaxy">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Versão</th>
                <th>Tamanho</th>
                <th>Data Upload</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="cms in cmsList" :key="cms.id">
                <td>
                  <div class="cms-name-cell">
                    <strong class="table-text">{{ cms.nome }}</strong>
                    <i
                      v-if="!cms.file_exists"
                      class="fas fa-exclamation-triangle file-missing-icon"
                      data-tooltip="Arquivo ZIP não encontrado no servidor"
                    ></i>
                  </div>
                </td>
                <td><span class="table-text">{{ cms.versao }}</span></td>
                <td><span class="table-text">{{ formatFileSize(cms.tamanho) }}</span></td>
                <td><span class="table-text-date">{{ formatDate(cms.data_upload) }}</span></td>
                <td>
                  <span :class="getStatusBadgeClass(cms.status)">
                    {{ cms.status === 'ativo' ? 'Ativo' : 'Inativo' }}
                  </span>
                </td>
                <td>
                  <div class="action-buttons">
                    <button
                      @click="editCms(cms)"
                      class="btn btn-sm btn-secondary"
                      title="Editar"
                    >
                      <i class="fas fa-edit"></i>
                      Editar
                    </button>
                    <button
                      @click="setDefaultCms(cms.id)"
                      :class="['btn btn-sm', cms.is_default ? 'btn-warning' : 'btn-outline-warning']"
                      title="Definir como Padrão"
                    >
                      <i class="fas fa-star"></i>
                      {{ cms.is_default ? 'Padrão' : 'Tornar Padrão' }}
                    </button>
                    <button
                      class="btn btn-sm btn-primary"
                      title="Download"
                      @click="downloadCms(cms.id)"
                    >
                      <i class="fas fa-download"></i>
                      Download
                    </button>
                    <button
                      class="btn btn-sm btn-warning"
                      title="Toggle Status"
                      @click="toggleCmsStatus(cms.id)"
                    >
                      <i class="fas fa-eye"></i>
                      {{ cms.status === 'ativo' ? 'Desativar' : 'Ativar' }}
                    </button>
                    <button
                      @click="confirmDeleteCms(cms.id)"
                      class="btn btn-sm btn-danger"
                      title="Excluir"
                    >
                      <i class="fas fa-trash"></i>
                      Excluir
                    </button>
                  </div>
                </td>
              </tr>
              <tr v-if="cmsList.length === 0">
                <td colspan="6" class="text-center empty-state">
                  <i class="fas fa-inbox"></i>
                  <p>Nenhuma CMS cadastrada ainda</p>
                </td>
              </tr>
            </tbody>
          </table>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal de adicionar CMS -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showUploadModal" class="cms-modal-overlay" @click.self="closeUploadModal">
          <div class="cms-modal-container">
            <div class="cms-modal" @click.stop>
            <div class="cms-modal-header">
              <h3 class="cms-modal-title">
                <i class="fas fa-upload"></i>
                {{ cmsForm.id ? 'Editar CMS' : 'Adicionar Nova CMS' }}
              </h3>
              <button @click="closeUploadModal" class="cms-modal-close">
                <i class="fas fa-times"></i>
              </button>
            </div>

            <form @submit.prevent="handleUploadCMS" class="cms-modal-body">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">
                  <i class="fas fa-cube"></i> Nome da CMS
                </label>
                <input
                  type="text"
                  class="form-input"
                  v-model="cmsForm.name"
                  placeholder="Ex: Cosmic CMS"
                >
              </div>

              <div class="form-group">
                <label class="form-label">
                  <i class="fas fa-code-branch"></i> Versão
                </label>
                <input
                  type="text"
                  class="form-input"
                  v-model="cmsForm.version"
                  placeholder="Ex: 2.0.1"
                >
              </div>

              <div class="form-group form-group-full">
                <label class="form-label">
                  <i class="fas fa-file-alt"></i> Descrição
                </label>
                <textarea
                  class="form-input"
                  v-model="cmsForm.description"
                  rows="3"
                  placeholder="Descrição da CMS..."
                ></textarea>
              </div>

              <!-- File Upload Melhorado -->
              <div class="form-group form-group-full">
                <label class="form-label">
                  <i class="fas fa-file-archive"></i> Arquivo Compactado (ZIP)
                </label>
                <div
                  class="file-upload-area"
                  :class="{ 'drag-over': isDragOver }"
                  @dragover.prevent="handleDragOver"
                  @dragleave.prevent="handleDragLeave"
                  @drop.prevent="handleDrop"
                  @click="$refs.fileInput.click()"
                >
                  <div class="file-upload-content">
                    <i class="fas fa-cloud-upload-alt file-upload-icon"></i>
                    <div v-if="!cmsForm.file">
                      <p class="file-upload-text">
                        <strong>Clique aqui</strong> ou arraste um arquivo ZIP
                      </p>
                      <p class="file-upload-hint">Apenas arquivos .zip são aceitos</p>
                    </div>
                    <div v-else class="file-upload-success">
                      <i class="fas fa-check-circle"></i>
                      <p><strong>{{ cmsForm.file.name }}</strong></p>
                      <p class="file-size">{{ formatFileSize(cmsForm.file.size) }}</p>
                      <button type="button" class="file-remove" @click.stop="removeFile">
                        <i class="fas fa-times"></i>
                      </button>
                    </div>
                  </div>
                  <input
                    ref="fileInput"
                    type="file"
                    @change="handleFileSelect"
                    accept=".zip"
                    style="display: none"
                  >
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">
                  <i class="fas fa-folder"></i> Path do Arquivo de Configuração
                </label>
                <input
                  type="text"
                  class="form-input"
                  v-model="cmsForm.config_path"
                  placeholder="Ex: config.php"
                >
                <small class="text-muted">
                  <i class="fas fa-info-circle"></i> Caminho relativo dentro da pasta public_html do usuário
                </small>
              </div>

              <!-- Seleção de Planos -->
              <div class="form-group">
                <label class="form-label">
                  <i class="fas fa-crown"></i> Planos Permitidos
                </label>
                <div class="plans-selection">
                  <div
                    v-for="plan in availablePlans"
                    :key="plan.id"
                    class="plan-option"
                    :class="{ 'selected': cmsForm.allowed_plans.includes(plan.id) }"
                    @click="togglePlan(plan.id)"
                  >
                    <div class="plan-checkbox">
                      <i v-if="cmsForm.allowed_plans.includes(plan.id)" class="fas fa-check"></i>
                    </div>
                    <div class="plan-info">
                      <span class="plan-name">{{ plan.nome }}</span>
                      <span class="plan-price">R$ {{ plan.preco }}/mês</span>
                    </div>
                  </div>
                </div>
              </div>

              <div class="form-group form-group-full">
                <label class="form-label">
                  <i class="fas fa-code"></i> Conteúdo do Arquivo de Configuração
                </label>
                <textarea
                  class="form-input"
                  v-model="cmsForm.config_content"
                  rows="8"
                  placeholder="Cole aqui o conteúdo do arquivo de configuração com as variáveis..."
                ></textarea>
                <small class="text-muted">
                  <i class="fas fa-info-circle"></i> Variáveis disponíveis:
                  <br>
                  <strong>Informações do Hotel:</strong>
                  <ul style="margin: 5px 0; padding-left: 20px;">
                    <li><code>{DOMAIN}</code> - Domínio do hotel (ex: exemplo.com)</li>
                    <li><code>{USERNAME}</code> - Nome de usuário</li>
                    <li><code>{HOTELNAME}</code> - Nome do hotel</li>
                  </ul>
                  <strong>Portas do Emulador:</strong>
                  <ul style="margin: 5px 0; padding-left: 20px;">
                    <li><code>{TCP_PORT}</code> - Porta TCP do emulador</li>
                    <li><code>{MUS_PORT}</code> - Porta MUS (Music) do emulador</li>
                    <li><code>{NITRO_PORT}</code> - Porta Nitro/Websocket do emulador</li>
                  </ul>
                  <strong>Banco de Dados:</strong>
                  <ul style="margin: 5px 0; padding-left: 20px;">
                    <li><code>{DB_NAME}</code> - Nome do banco de dados</li>
                    <li><code>{DB_USER}</code> - Usuário do banco de dados</li>
                    <li><code>{DB_PASSWORD}</code> - Senha do banco de dados</li>
                    <li><code>{DB_HOST}</code> - Host do banco de dados (localhost)</li>
                  </ul>
                  <strong>API:</strong>
                  <ul style="margin: 5px 0; padding-left: 20px;">
                    <li><code>{USERAPIKEY}</code> - API key do usuário para integrações</li>
                  </ul>
                </small>
              </div>

              <!-- Screenshots Upload -->
              <div class="form-group form-group-full">
                <label class="form-label">
                  <i class="fas fa-images"></i> Prints/Screenshots (máx. 10)
                </label>
                <div class="screenshots-upload">
                  <div
                    v-for="(screenshot, index) in cmsForm.screenshots"
                    :key="`screenshot-${index}`"
                    class="screenshot-preview"
                    :class="{ 'screenshot-existing': screenshot.isExisting }"
                    draggable="true"
                    @dragstart="onDragStart($event, index)"
                    @dragend="onDragEnd($event)"
                    @dragover="onDragOver($event)"
                    @drop="onDrop($event, index)"
                  >
                    <img
                      :src="screenshot.isExisting ? screenshot.url : createObjectURL(screenshot)"
                      :alt="screenshot.isExisting ? 'Screenshot existente' : 'Novo screenshot'"
                    >
                    <div class="screenshot-info" v-if="screenshot.isExisting">
                      <small>Existente</small>
                    </div>
                    <button type="button" class="screenshot-remove" @click="removeScreenshot(index)">
                      <i class="fas fa-times"></i>
                    </button>
                  </div>
                  <div
                    v-if="cmsForm.screenshots.length < 10"
                    class="screenshot-add"
                    @click="$refs.screenshotInput.click()"
                  >
                    <i class="fas fa-plus"></i>
                    <span>Adicionar</span>
                  </div>
                </div>
                <input
                  ref="screenshotInput"
                  type="file"
                  @change="handleScreenshotsSelect"
                  accept="image/*"
                  multiple
                  style="display: none"
                >
                <small class="text-muted">
                  {{ cmsForm.screenshots.length }}/10 imagens selecionadas
                </small>
              </div>
            </div>

            <!-- Opção de Composer Install -->
            <div class="form-group full-width">
              <label class="form-label">
                <i class="fab fa-php"></i> Instalação de Dependências
              </label>
              <div class="form-group-checkbox">
                <input
                  type="checkbox"
                  id="runComposerInstall"
                  v-model="cmsForm.runComposerInstall"
                  class="form-checkbox"
                >
                <label for="runComposerInstall" class="checkbox-label-inline">
                  Executar <code>composer install</code> após extração dos arquivos
                </label>
              </div>
              <small class="text-muted form-help">
                Marque esta opção se a CMS utiliza dependências PHP que precisam ser instaladas via Composer após a extração dos arquivos.
              </small>
            </div>

                <div class="form-actions">
                  <button type="button" @click="closeUploadModal" class="btn-secondary">
                    <i class="fas fa-times"></i> Cancelar
                  </button>
                  <button type="submit" :disabled="uploading" class="btn-primary">
                    <i class="fas fa-spinner fa-spin" v-if="uploading"></i>
                    <i class="fas fa-upload" v-else></i>
                    {{ uploading ? 'Salvando...' : (cmsForm.id ? 'Salvar Alterações' : 'Enviar CMS') }}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import axios from 'axios'
import GalaxyModal from '@/components/GalaxyModal.vue'
import { useToast } from '@/composables/useToast'

const { success, error } = useToast()

// Refs para inputs de arquivo
const fileInput = ref<HTMLInputElement>()
const screenshotInput = ref<HTMLInputElement>()

// Helper para criar URL de objeto
const createObjectURL = (file: any) => {
  if (file instanceof File) {
    return URL.createObjectURL(file)
  }
  // Para screenshots existentes, usar a URL já normalizada
  if (file.url) {
    return file.url
  }
  return ''
}

interface CMS {
  id: number
  nome: string
  name: string
  versao: string
  version: string
  descricao: string
  description: string
  tamanho: number
  size: number
  data_upload: Date | number
  status: 'ativo' | 'inativo'
  is_active: boolean
  is_default: boolean
  config_path: string
  config_content: string
  run_composer_install: boolean
  allowed_plans: number[]
  screenshots: string[]
  file_exists: boolean
  filename?: string
}

const cmsList = ref<CMS[]>([])
const showUploadModal = ref(false)
const uploading = ref(false)
const isDragOver = ref(false)

const modal = ref({
  isOpen: false,
  title: '',
  message: '',
  type: 'info' as 'success' | 'error' | 'warning' | 'info' | 'confirm',
  showCancel: false,
  onConfirm: null as (() => void) | null
})
const cmsToDelete = ref<CMS | null>(null)

const showModal = (title: string, message: string, type: 'success' | 'error' | 'warning' | 'info' | 'confirm' = 'info', showCancel = false, onConfirm: (() => void) | null = null) => {
  modal.value = {
    isOpen: true,
    title,
    message,
    type,
    showCancel,
    onConfirm
  } as any
}

const closeModal = () => {
  modal.value.isOpen = false
  modal.value.onConfirm = null
}

const handleModalConfirm = async () => {
  const modalData = modal.value as any

  if (modalData.cmsToDelete) {
    try {
      const cms = modalData.cmsToDelete
      console.log('🗑️ CMS: Fazendo delete da CMS', cms.id)

      const response = await axios.delete(`/admin/cms/${cms.id}`)

      if (response.data.success) {
        // Remover da lista local
        cmsList.value = cmsList.value.filter(c => c.id !== cms.id)
        success('CMS excluída com sucesso!')
        console.log('✅ CMS: Delete realizado com sucesso')
      } else {
        throw new Error(response.data.message || 'Erro ao excluir CMS')
      }
    } catch (err: any) {
      console.error('Erro ao excluir CMS:', err)
      error(err.response?.data?.message || 'Erro ao excluir CMS.')
    } finally {
      // Limpar dados do modal
      delete (modal.value as any).cmsToDelete
    }
  }

  if (modal.value.onConfirm) {
    modal.value.onConfirm()
  }
  closeModal()
}

const confirmDeleteCms = (cmsId: number) => {
  const cms = cmsList.value.find(c => c.id === cmsId)
  if (cms) {
    const cmsName = cms.name || cms.nome || 'CMS'
    modal.value = {
      isOpen: true,
      title: 'Confirmar Exclusão',
      message: `Tem certeza que deseja excluir a CMS "${cmsName}"? Esta ação não pode ser desfeita.`,
      type: 'confirm',
      showCancel: true
    }

    // Armazenar a CMS para deletar
    ;(modal.value as any).cmsToDelete = cms
  }
}

// Função mantida para compatibilidade, mas agora handleModalConfirm faz o trabalho principal
const executeDeleteCms = async () => {
  // Esta função agora é chamada pelo handleModalConfirm
}

const editCms = (cms: CMS) => {
  console.log('🔧 CMS: Iniciando edição de CMS:', cms.id, cms.name || cms.nome)
  // Preencher formulário com dados da CMS
  cmsForm.name = cms.name || cms.nome || ''
  cmsForm.version = cms.version || cms.versao || ''
  cmsForm.description = cms.description || cms.descricao || ''
  cmsForm.config_path = cms.config_path || ''
  cmsForm.config_content = cms.config_content || ''
  cmsForm.runComposerInstall = cms.run_composer_install || false
  cmsForm.allowed_plans = cms.allowed_plans || []

  // Carregar screenshots existentes
  cmsForm.screenshots = []
  if (cms.screenshots && cms.screenshots.length > 0) {
    cms.screenshots.forEach((screenshotUrl: string, index: number) => {
      if (screenshotUrl) {
        // Normalizar URL: se for apenas nome do arquivo, construir URL completa
        let normalizedUrl = screenshotUrl
        if (!screenshotUrl.startsWith('http://') && !screenshotUrl.startsWith('https://') && !screenshotUrl.startsWith('/')) {
          const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000'
          normalizedUrl = `${apiUrl}/uploads/cms/${screenshotUrl}`
        } else if (screenshotUrl.startsWith('/') && !screenshotUrl.startsWith('/uploads')) {
          // Se começa com / mas não é /uploads, adicionar /uploads/cms
          normalizedUrl = `/uploads/cms${screenshotUrl}`
        }

        cmsForm.screenshots.push({
          url: normalizedUrl,
          filename: screenshotUrl.includes('/') ? screenshotUrl.split('/').pop() || `screenshot${index + 1}` : screenshotUrl,
          isExisting: true,
          index: index
        })
      }
    })
  } else {
    // Fallback para campos individuais se array não existir
    for (let i = 1; i <= 10; i++) {
      const screenshotUrl = cms[`screenshot${i}`]
      if (screenshotUrl) {
        // Normalizar URL: se for apenas nome do arquivo, construir URL completa
        let normalizedUrl = screenshotUrl
        if (!screenshotUrl.startsWith('http://') && !screenshotUrl.startsWith('https://') && !screenshotUrl.startsWith('/')) {
          const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000'
          normalizedUrl = `${apiUrl}/uploads/cms/${screenshotUrl}`
        } else if (screenshotUrl.startsWith('/') && !screenshotUrl.startsWith('/uploads')) {
          // Se começa com / mas não é /uploads, adicionar /uploads/cms
          normalizedUrl = `/uploads/cms${screenshotUrl}`
        }

        cmsForm.screenshots.push({
          url: normalizedUrl,
          filename: screenshotUrl.includes('/') ? screenshotUrl.split('/').pop() || `screenshot${i}` : screenshotUrl,
          isExisting: true,
          index: i - 1
        })
      }
    }
  }

  // Armazenar ID para edição
  cmsForm.id = cms.id

  console.log('🔧 CMS: Formulário preenchido para edição:', {
    id: cmsForm.id,
    nome: cmsForm.name,
    versao: cmsForm.version,
    allowed_plans: cmsForm.allowed_plans
  })

  // Abrir modal de upload (que será usado para edição)
  showUploadModal.value = true
}

const downloadCms = async (cmsId: number) => {
  try {
    const cms = cmsList.value.find(c => c.id === cmsId)
    if (!cms) {
      error('CMS não encontrada.')
      return
    }

    // Fazer download do arquivo
    const response = await axios.get(`/admin/cms/${cmsId}/download`, {
      responseType: 'blob',
      headers: {
        'Accept': 'application/zip, application/octet-stream'
      }
    })

    // Criar link para download
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', cms.filename || `${cms.name}.zip`)
    document.body.appendChild(link)
    link.click()
    link.remove()

    success('Download iniciado com sucesso!')
  } catch (error: any) {
    console.error('Erro ao fazer download da CMS:', error)
    error('Erro ao fazer download da CMS.')
  }
}

// Planos disponíveis - carregados do backend
const availablePlans = ref([])

// Carregar planos disponíveis
const loadAvailablePlans = async () => {
  try {
    console.log('🎯 CMS: Carregando planos disponíveis...')
    const response = await axios.get('/admin/plans')

    if (response.data.success && response.data.data) {
      availablePlans.value = response.data.data.map((plan: any) => ({
        id: plan.id,
        nome: plan.name,
        preco: plan.price || '0.00'
      }))
      console.log('🎯 CMS: Planos carregados:', availablePlans.value.length)
    } else {
      console.warn('🎯 CMS: Resposta da API sem dados')
      availablePlans.value = []
    }
  } catch (error) {
    console.error('Erro ao carregar planos:', error)
    availablePlans.value = []
    // Mostrar erro para o usuário
    error('Erro ao carregar planos disponíveis.')
  }
}

const cmsForm = reactive({
  name: '',
  version: '',
  description: '',
  file: null as File | null,
  config_path: '',
  config_content: '',
  screenshots: [] as any[], // Pode ser File (novo) ou { url, filename, isExisting } (existente)
  allowed_plans: [] as number[],
  runComposerInstall: false
})

const formatDate = (timestamp: number) => {
  return new Date(timestamp).toLocaleDateString('pt-BR')
}

const formatFileSize = (bytes: number) => {
  if (!bytes || bytes === 0) return '0 Bytes'
  if (bytes < 0) return 'Tamanho inválido'

  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  // Previne índice fora do array
  if (i >= sizes.length) return '>1TB'

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const getStatusBadgeClass = (status: string) => {
  return status === 'ativo'
    ? 'badge badge-success'
    : 'badge badge-danger'
}

const toggleCmsStatus = async (cmsId: number) => {
  try {
    const cms = cmsList.value.find(c => c.id === cmsId)
    if (!cms) {
      error('CMS não encontrada.')
      return
    }

    // Chamar API para alternar status
    const response = await axios.patch(`/admin/cms/${cmsId}/status`)

    if (response.data.success) {
      // Atualizar status local baseado na resposta
      const newStatus = response.data.data?.is_active ? 'ativo' : 'inativo'
      cms.status = newStatus
      cms.is_active = response.data.data?.is_active
      success(response.data.message || `CMS ${newStatus === 'ativo' ? 'ativada' : 'desativada'} com sucesso!`)
    } else {
      throw new Error(response.data.message || 'Erro ao alterar status da CMS')
    }
  } catch (error: any) {
    console.error('Erro ao alterar status da CMS:', error)
    error(error.response?.data?.message || error.message || 'Erro ao alterar status da CMS.')
  }
}

const setDefaultCms = async (cmsId: number) => {
  console.log('🎯 CMS: Iniciando setDefaultCms para ID:', cmsId)
  try {
    const cms = cmsList.value.find(c => c.id === cmsId)
    console.log('🎯 CMS: CMS encontrada:', cms ? cms.nome : 'não encontrada')
    if (!cms) {
      console.error('❌ CMS: CMS não encontrada para ID:', cmsId)
      error('CMS não encontrada.')
      return
    }

    if (cms.is_default) {
      // Já é padrão, mostrar aviso
      console.log('ℹ️ CMS: CMS já é padrão:', cms.nome)
      success(`A CMS "${cms.nome}" já é a padrão.`)
      return
    }

    console.log('📡 CMS: Enviando request PATCH para definir como padrão:', cmsId)
    const response = await axios.patch(`/admin/cms/${cmsId}/default`, {}, {
      headers: {
        'Content-Type': 'application/json'
      }
    })
    console.log('📡 CMS: Response do PATCH:', response.data)

    if (response.data.success) {
      // Atualizar lista local
      cmsList.value.forEach(c => c.is_default = c.id === cmsId)
      console.log('✅ CMS: Lista local atualizada, nova CMS padrão:', cms.nome)
      success(`CMS "${cms.nome}" definida como padrão com sucesso!`)
    } else {
      console.error('❌ CMS: API retornou success=false:', response.data.message)
      throw new Error(response.data.message || 'Erro ao definir CMS como padrão')
    }
  } catch (error: any) {
    console.error('❌ CMS: Erro ao definir CMS como padrão:', error)
    console.error('❌ CMS: Detalhes do erro:', error.response?.data || error.message)
    error(error.message || 'Erro ao definir CMS como padrão.')
  }
}

const closeUploadModal = () => {
  showUploadModal.value = false
  isDragOver.value = false
  // Reset form
  cmsForm.id = undefined
  cmsForm.name = ''
  cmsForm.version = ''
  cmsForm.description = ''
  cmsForm.file = null
  cmsForm.config_path = ''
  cmsForm.config_content = ''
  cmsForm.screenshots = []
  cmsForm.allowed_plans = []
}

// Drag & Drop handlers
const handleDragOver = (event: DragEvent) => {
  isDragOver.value = true
}

const handleDragLeave = (event: DragEvent) => {
  isDragOver.value = false
}

const handleDrop = (event: DragEvent) => {
  isDragOver.value = false
  const files = event.dataTransfer?.files
  if (files && files.length > 0) {
    const file = files[0]
    if (file.type === 'application/zip' || file.name.endsWith('.zip')) {
      cmsForm.file = file
    } else {
      showModal('Atenção', 'Apenas arquivos ZIP são aceitos.', 'warning')
    }
  }
}

// File management
const handleFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    cmsForm.file = file
  }
}

const removeFile = () => {
  cmsForm.file = null
}

// Plan selection
const togglePlan = (planId: number) => {
  const index = cmsForm.allowed_plans.indexOf(planId)
  if (index > -1) {
    cmsForm.allowed_plans.splice(index, 1)
  } else {
    cmsForm.allowed_plans.push(planId)
  }
}

// Screenshot management
const handleScreenshotsSelect = (event: Event) => {
  const target = event.target as HTMLInputElement
  const files = Array.from(target.files || [])

  // Adicionar novos arquivos aos screenshots existentes, respeitando o limite de 10
  const existingCount = cmsForm.screenshots.length
  const availableSlots = 10 - existingCount
  const newFiles = files.slice(0, availableSlots)

  // Adicionar os novos arquivos
  cmsForm.screenshots = [...cmsForm.screenshots, ...newFiles]

  // Limpar o input para permitir nova seleção
  target.value = ''
}

const removeScreenshot = (index: number) => {
  const screenshot = cmsForm.screenshots[index]
  if (screenshot.isExisting) {
    // Para screenshots existentes, confirmar remoção
    if (confirm('Tem certeza que deseja remover este screenshot existente? Esta ação não pode ser desfeita.')) {
      cmsForm.screenshots.splice(index, 1)
      console.log('🗑️ CMS: Screenshot existente removido:', screenshot.filename)
    }
  } else {
    // Para screenshots novos, apenas remover
    cmsForm.screenshots.splice(index, 1)
    console.log('🗑️ CMS: Screenshot novo removido')
  }
}

// Drag and Drop para reordenar screenshots
let draggedIndex = -1

const onDragStart = (event: DragEvent, index: number) => {
  draggedIndex = index
  event.dataTransfer!.effectAllowed = 'move'
  event.dataTransfer!.setData('text/html', event.target as string)

  // Adicionar classe visual de dragging
  const target = event.target as HTMLElement
  target.style.opacity = '0.5'
  target.style.transform = 'scale(1.1)'
  target.style.zIndex = '1000'
}

const onDragEnd = (event: DragEvent) => {
  // Remover classe visual de dragging
  const target = event.target as HTMLElement
  target.style.opacity = '1'
  target.style.transform = 'scale(1)'
  target.style.zIndex = 'auto'
  draggedIndex = -1
}

const onDragOver = (event: DragEvent) => {
  event.preventDefault()
  event.dataTransfer!.dropEffect = 'move'
}

const onDrop = (event: DragEvent, dropIndex: number) => {
  event.preventDefault()

  if (draggedIndex === -1 || draggedIndex === dropIndex) {
    return
  }

  // Reordenar array
  const screenshots = [...cmsForm.screenshots]
  const [draggedItem] = screenshots.splice(draggedIndex, 1)
  screenshots.splice(dropIndex, 0, draggedItem)

  cmsForm.screenshots = screenshots
  console.log('🎯 CMS: Screenshots reordenados via drag & drop')
}

const handleUploadCMS = async () => {
  console.log('🎯 CMS: ===== INÍCIO handleUploadCMS =====')
    console.log('🎯 CMS: Estado atual do cmsForm:', {
    id: cmsForm.id,
    name: cmsForm.name,
    version: cmsForm.version,
    file: cmsForm.file?.name,
    config_path: cmsForm.config_path,
    config_content: cmsForm.config_content?.substring(0, 100) + '...',
    runComposerInstall: cmsForm.runComposerInstall,
    allowed_plans: cmsForm.allowed_plans,
    screenshots: cmsForm.screenshots.length
  })

  if (uploading.value) {
    console.log('🎯 CMS: Upload já em andamento, cancelando')
    return
  }

  console.log('🎯 CMS: Definindo uploading = true')
  uploading.value = true

  try {
    console.log('🔄 CMS: Iniciando upload/edição', { id: cmsForm.id, name: cmsForm.name })

    // Validações
    console.log('🎯 CMS: Validando campos obrigatórios...')
    console.log('🎯 CMS: name:', !!cmsForm.name, '- valor:', cmsForm.name)
    console.log('🎯 CMS: version:', !!cmsForm.version, '- valor:', cmsForm.version)
    console.log('🎯 CMS: description:', !!cmsForm.description, '- valor:', cmsForm.description)
    console.log('🎯 CMS: config_path:', !!cmsForm.config_path, '- valor:', cmsForm.config_path)
    console.log('🎯 CMS: config_content:', !!cmsForm.config_content, '- valor:', cmsForm.config_content?.substring(0, 50))

    if (!cmsForm.name || !cmsForm.version || !cmsForm.description || !cmsForm.config_path || !cmsForm.config_content) {
      console.error('❌ CMS: Falha na validação - campos obrigatórios faltando')
      const errorMsg = 'Todos os campos obrigatórios devem ser preenchidos.'
      error(errorMsg) // Toast de erro
      throw new Error(errorMsg)
    }
    console.log('✅ CMS: Validação dos campos obrigatórios passou')

    // Para edição, arquivo não é obrigatório
    console.log('🎯 CMS: Verificando arquivo - cmsForm.id:', cmsForm.id, '- cmsForm.file:', cmsForm.file?.name)
    if (!cmsForm.id && !cmsForm.file) {
      console.error('❌ CMS: Arquivo obrigatório para criação mas não fornecido')
      const errorMsg = 'Selecione um arquivo ZIP para upload.'
      error(errorMsg) // Toast de erro
      throw new Error(errorMsg)
    }
    console.log('✅ CMS: Validação de arquivo OK')

    console.log('🎯 CMS: Verificando planos permitidos:', cmsForm.allowed_plans)
    console.log('🎯 CMS: Quantidade de planos selecionados:', cmsForm.allowed_plans.length)
    if (cmsForm.allowed_plans.length === 0) {
      console.error('❌ CMS: Nenhum plano selecionado, lançando erro')
      const errorMsg = 'Selecione pelo menos um plano que pode usar esta CMS.'
      console.error('❌ CMS: Error message:', errorMsg)
      error(errorMsg) // Toast de erro
      throw new Error(errorMsg)
    }
    console.log('✅ CMS: Planos permitidos OK:', cmsForm.allowed_plans.length, 'planos selecionados:', cmsForm.allowed_plans)

    console.log('✅ CMS: Validações passaram', { isEdit: !!cmsForm.id })

    let response

    if (cmsForm.id) {
      // Edição - também precisa usar FormData para arquivos
      console.log('📝 CMS: Fazendo edição', { id: cmsForm.id })

      console.log('🎯 CMS: Criando FormData para edição...')
      const formData = new FormData()

      // Adicionar arquivo ZIP se um novo foi selecionado
      if (cmsForm.file) {
        formData.append('file', cmsForm.file)
        console.log('🎯 CMS: Adicionando novo arquivo ZIP na edição:', cmsForm.file.name)
      } else {
        console.log('🎯 CMS: Mantendo arquivo ZIP existente (nenhum novo selecionado)')
      }

      // Preparar array de screenshots finais (existentes + novos)
      const finalScreenshots: string[] = []

      // Adicionar screenshots existentes que não foram removidos
      cmsForm.screenshots.filter(s => s.isExisting).forEach(screenshot => {
        // Extrair apenas o nome do arquivo se for uma URL completa
        let filename = screenshot.url
        if (filename.includes('/')) {
          filename = filename.split('/').pop() || filename
        }
        finalScreenshots.push(filename)
      })

      // Adicionar novos screenshots (File objects serão enviados separadamente)
      console.log('🎯 CMS: Screenshots finais para envio:', finalScreenshots)

      // Adicionar campos de texto
      formData.append('name', cmsForm.name)
      formData.append('version', cmsForm.version || '')
      formData.append('config_path', cmsForm.config_path)
      formData.append('config_content', cmsForm.config_content)
      formData.append('runComposerInstall', cmsForm.runComposerInstall ? 'true' : 'false')

      // Enviar allowed_plans como JSON string
      if (cmsForm.allowed_plans && cmsForm.allowed_plans.length > 0) {
        formData.append('allowed_plans', JSON.stringify(cmsForm.allowed_plans))
        console.log('🎯 CMS: Adicionando allowed_plans na edição:', JSON.stringify(cmsForm.allowed_plans))
      } else {
        console.log('🎯 CMS: Nenhum allowed_plans para adicionar na edição')
      }

      // Enviar screenshots finais como JSON (existentes + novos serão combinados no backend)
      if (finalScreenshots.length > 0) {
        formData.append('screenshots', JSON.stringify(finalScreenshots))
        console.log('🎯 CMS: Enviando screenshots existentes:', finalScreenshots)
      }

      // Adicionar apenas screenshots que são novos arquivos (File objects)
      const newScreenshots = cmsForm.screenshots.filter(screenshot => screenshot instanceof File)
      newScreenshots.slice(0, 10).forEach((screenshot, index) => {
        const fieldName = `print${index + 1}`
        formData.append(fieldName, screenshot)
        console.log(`🎯 CMS: Adicionando NOVO screenshot ${fieldName}:`, screenshot.name)
      })

      // Adicionar descrição se existir
      if (cmsForm.description) {
        formData.append('description', cmsForm.description)
      }

      console.log('📤 CMS: FormData criado para edição com campos:', {
        file: cmsForm.file?.name || 'mantendo existente',
        nome: cmsForm.name,
        versao: cmsForm.version,
        config_path: cmsForm.config_path,
        config_content_length: cmsForm.config_content?.length,
        runComposerInstall: cmsForm.runComposerInstall,
        allowed_plans_count: cmsForm.allowed_plans?.length || 0,
        screenshots_count: cmsForm.screenshots.length,
        descricao: !!cmsForm.description
      })

      try {
        response = await axios.put(`/admin/cms/${cmsForm.id}`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        })
        console.log('📥 CMS: Resposta da edição:', response.data)
      } catch (editError: any) {
        console.error('❌ CMS: Erro na edição:', editError.response?.data || editError.message)
        throw editError
      }

      if (response.data.success) {
        console.log('✅ CMS: Edição realizada com sucesso')
        // Recarregar lista completa para garantir dados atualizados (nome, versão, tamanho)
        await loadCms()
        success('CMS atualizada com sucesso!')
      }
    } else {
      // Criação
      console.log('📝 CMS: Fazendo criação')

      console.log('🎯 CMS: Criando FormData para envio...')
      const formData = new FormData()
      formData.append('file', cmsForm.file!)
      formData.append('version', cmsForm.version || '')
      formData.append('name', cmsForm.name)
      formData.append('config_path', cmsForm.config_path)
      formData.append('config_content', cmsForm.config_content)
      formData.append('runComposerInstall', cmsForm.runComposerInstall ? 'true' : 'false')

      // Enviar allowed_plans como JSON string
      if (cmsForm.allowed_plans && cmsForm.allowed_plans.length > 0) {
        formData.append('allowed_plans', JSON.stringify(cmsForm.allowed_plans))
        console.log('🎯 CMS: Adicionando allowed_plans:', JSON.stringify(cmsForm.allowed_plans))
      } else {
        console.log('🎯 CMS: Nenhum allowed_plans para adicionar')
      }

      // Adicionar screenshots (até 10 screenshots) - apenas File objects
      cmsForm.screenshots.filter(screenshot => screenshot instanceof File).slice(0, 10).forEach((screenshot, index) => {
        const fieldName = `print${index + 1}`
        formData.append(fieldName, screenshot)
        console.log(`🎯 CMS: Adicionando screenshot ${fieldName}:`, screenshot.name)
      })

      if (cmsForm.description) {
        formData.append('description', cmsForm.description)
      }

      console.log('🎯 CMS: FormData criado com campos:', {
        file: cmsForm.file?.name,
        version: cmsForm.version,
        name: cmsForm.name,
        config_path: cmsForm.config_path,
        config_content_length: cmsForm.config_content?.length,
        runComposerInstall: cmsForm.runComposerInstall,
        allowed_plans_count: cmsForm.allowed_plans?.length || 0,
        screenshots_count: cmsForm.screenshots.length,
        descricao: !!cmsForm.description
      })

      console.log('📤 CMS: Enviando FormData para criação', {
        version: cmsForm.version,
        name: cmsForm.name,
        runComposerInstall: cmsForm.runComposerInstall,
        file: cmsForm.file?.name
      })

      try {
        response = await axios.post('/admin/cms', formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        })
        console.log('📥 CMS: Resposta da criação:', response.data)
      } catch (createError: any) {
        console.error('❌ CMS: Erro na criação:', createError.response?.data || createError.message)
        throw createError
      }

      console.log('📥 CMS: Resposta da criação', response.data)

      if (response.data.success) {
        console.log('✅ CMS: Criação realizada com sucesso')
        // Recarregar lista completa para garantir dados atualizados (nome, versão, tamanho)
        await loadCms()
        success('CMS criada com sucesso!')
      }
    }

    if (!response.data.success) {
      throw new Error(response.data.message || 'Erro na operação')
    }

    // Limpar formulário
    cmsForm.id = undefined
    cmsForm.name = ''
    cmsForm.version = ''
    cmsForm.description = ''
    cmsForm.file = null
    cmsForm.config_path = ''
    cmsForm.config_content = ''
    cmsForm.allowed_plans = []

    console.log('✅ CMS: Operação bem-sucedida, fechando modal')
    closeUploadModal()
  } catch (error: any) {
    console.error('❌ CMS: Erro na operação da CMS:', error)
    console.error('❌ CMS: Status code:', error.response?.status)
    console.error('❌ CMS: Response data:', error.response?.data)
    console.error('❌ CMS: Error message:', error.message)

    // Mostrar toast de erro
    const errorMessage = error.response?.data?.message || error.message || 'Erro na operação da CMS.'
    console.error('❌ CMS: Mostrando toast de erro:', errorMessage)

    try {
      error(errorMessage)
    } catch (toastError) {
      console.error('❌ CMS: Erro ao mostrar toast:', toastError)
      // Fallback: mostrar alert se toast falhar
      alert(errorMessage)
    }

    // NÃO fechar modal em caso de erro para que o usuário veja o toast e possa corrigir
    console.log('❌ CMS: Mantendo modal aberto para correção do usuário')
  } finally {
    uploading.value = false
  }
}

// Carregar CMS da API
const loadCms = async () => {
  console.log('📡 CMS: Iniciando carregamento de CMS da API')
  try {
    const response = await axios.get('/admin/cms')
    console.log('📡 CMS: Response da API:', response.data)

    if (response.data.success) {
      console.log('📡 CMS: Mapeando dados da API, total de itens:', response.data.data.length)
      cmsList.value = response.data.data.map((cms: any) => {
        // Processar screenshots - pode vir como array JSON ou campos individuais
        let screenshots: string[] = []
        if (cms.screenshots && Array.isArray(cms.screenshots)) {
          screenshots = cms.screenshots.filter(Boolean)
        } else {
          // Fallback para campos individuais
          screenshots = [
            cms.screenshot1, cms.screenshot2, cms.screenshot3,
            cms.screenshot4, cms.screenshot5, cms.screenshot6,
            cms.screenshot7, cms.screenshot8, cms.screenshot9,
            cms.screenshot10
          ].filter(Boolean)
        }

        const mappedCms: CMS = {
          id: cms.id,
          nome: cms.name || cms.filename || '',
          name: cms.name || '',
          versao: cms.version || '',
          version: cms.version || '',
          descricao: cms.description || '',
          description: cms.description || '',
          tamanho: Number(cms.size) || 0,
          size: Number(cms.size) || 0,
          data_upload: new Date(cms.upload_date || cms.created_at).getTime(),
          status: cms.is_active ? 'ativo' : 'inativo',
          is_active: cms.is_active || false,
          is_default: cms.is_default || false,
          config_path: cms.config_path || '',
          config_content: cms.config_content || '',
          run_composer_install: cms.run_composer_install || false,
          allowed_plans: cms.allowed_plans || [],
          file_exists: cms.file_exists !== false,
          screenshots: screenshots,
          filename: cms.filename
        }
        console.log('📡 CMS: Item mapeado:', mappedCms.id, mappedCms.nome, 'Tamanho:', mappedCms.tamanho, 'bytes')
        return mappedCms
      })
      console.log('📡 CMS: Lista carregada com sucesso, total:', cmsList.value.length)
    } else {
      throw new Error(response.data.message || 'Erro na API')
    }
  } catch (error: any) {
    console.error('❌ CMS: Erro ao carregar CMS:', error)
    console.error('❌ CMS: Detalhes do erro:', error.response?.data || error.message)
    // Começar vazio - sem dados simulados
    cmsList.value = []
  }
}

onMounted(async () => {
  await loadCms()
  await loadAvailablePlans()
})
</script>

<style scoped>
.page-galaxy {
  width: 100%;
  padding: 20px;
}

.page-header {
  text-align: left;
  margin-bottom: 30px;
}

.page-title {
  color: white;
  font-size: 32px;
  font-weight: 700;
  margin-bottom: 8px;
  text-shadow: 0 2px 20px rgba(168, 85, 247, 0.5);
  display: flex;
  align-items: center;
}

.page-subtitle {
  color: rgba(255, 255, 255, 0.7);
  font-size: 16px;
  margin: 0;
}

.mr-2 {
  margin-right: 8px;
}

.mb-4 {
  margin-bottom: 24px;
}

/* Galaxy Card */
.galaxy-card {
  background: linear-gradient(135deg, rgba(30, 27, 75, 0.8) 0%, rgba(49, 46, 129, 0.8) 100%);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 24px;
  position: relative;
  overflow: hidden;
  transition: all 0.3s ease;
  box-shadow: 0 8px 32px rgba(102, 126, 234, 0.2);
}

.galaxy-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 12px 40px rgba(168, 85, 247, 0.4);
  border-color: rgba(168, 85, 247, 0.5);
}

.card-glow {
  position: absolute;
  top: -50%;
  right: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(168, 85, 247, 0.1) 0%, transparent 70%);
  pointer-events: none;
  animation: pulse 3s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 0.3; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(1.1); }
}

.card-body {
  position: relative;
  z-index: 1;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 24px 0 24px;
  margin-bottom: 24px;
}

.card-title {
  color: white;
  font-size: 20px;
  font-weight: 700;
  margin: 0;
  display: flex;
  align-items: center;
  text-shadow: 0 2px 10px rgba(168, 85, 247, 0.5);
}

/* Galaxy Buttons */
.galaxy-btn {
  padding: 12px 24px;
  border-radius: 12px;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
  border: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 140px;
  justify-content: center;
}

.galaxy-btn-primary {
  background: linear-gradient(45deg, #667eea, #764ba2);
  color: white;
  box-shadow: 0 4px 20px rgba(102, 126, 234, 0.4);
}

.galaxy-btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 25px rgba(102, 126, 234, 0.6);
}

.galaxy-btn-small {
  padding: 8px 16px;
  font-size: 13px;
  min-width: auto;
}

/* Table Styles */
.table-responsive {
  width: 100%;
  overflow-x: auto;
}

.table-galaxy {
  width: 100%;
  border-collapse: collapse;
  color: white;
}

.table-galaxy thead {
  background: rgba(168, 85, 247, 0.1);
}

.table-galaxy th {
  padding: 16px;
  text-align: left;
  font-weight: 600;
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: rgba(255, 255, 255, 0.9);
  border-bottom: 2px solid rgba(168, 85, 247, 0.3);
}

.table-galaxy tbody tr {
  border-bottom: 1px solid rgba(168, 85, 247, 0.1);
  transition: all 0.2s ease;
}

.table-galaxy tbody tr:hover {
  background: rgba(168, 85, 247, 0.1);
}

.table-galaxy td {
  padding: 16px;
}

.table-text {
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
}

.table-text-date {
  color: rgba(255, 255, 255, 0.6);
  font-size: 13px;
}

/* Badges de Status */
.badge {
  display: inline-block;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  border-radius: 6px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.badge-success {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(34, 197, 94, 0.3);
}

.badge-danger {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
}

.action-buttons {
  display: flex;
  gap: 8px;
}



/* Empty State */
.text-center {
  text-align: center;
}

.empty-state {
  padding: 60px 20px;
  color: rgba(255, 255, 255, 0.5);
}

.empty-state i {
  font-size: 64px;
  margin-bottom: 20px;
  display: block;
  color: rgba(168, 85, 247, 0.5);
}

.empty-state p {
  margin: 0;
  font-size: 16px;
}

/* ===== MODAL SIMPLES QUE FUNCIONA ===== */
.cms-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(5px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1050;
}

.cms-modal-container {
  width: 100%;
  max-width: 900px;
  position: relative;
}

.cms-modal {
  background: linear-gradient(135deg, rgba(30, 27, 75, 0.95), rgba(49, 46, 129, 0.95));
  backdrop-filter: blur(20px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  width: 100%;
  max-height: 80vh;
  overflow-y: auto;
  color: white;
}

/* Scrollbar Galaxy Theme */
.cms-modal::-webkit-scrollbar {
  width: 8px;
}

.cms-modal::-webkit-scrollbar-track {
  background: rgba(20, 20, 40, 0.5);
  border-radius: 4px;
}

.cms-modal::-webkit-scrollbar-thumb {
  background: linear-gradient(135deg, #667eea, #764ba2);
  border-radius: 4px;
  border: 1px solid rgba(168, 85, 247, 0.3);
}

.cms-modal::-webkit-scrollbar-thumb:hover {
  background: linear-gradient(135deg, #5a67d8, #6b46c1);
  box-shadow: 0 0 8px rgba(168, 85, 247, 0.5);
}

/* Firefox scrollbar */
.cms-modal {
  scrollbar-width: thin;
  scrollbar-color: #667eea rgba(20, 20, 40, 0.5);
}

.cms-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 30px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
}

.cms-modal-title {
  font-size: 24px;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.cms-modal-close {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.7);
  font-size: 20px;
  cursor: pointer;
  padding: 8px;
  border-radius: 8px;
  transition: all 0.3s;
}

.cms-modal-close:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

.cms-modal-body {
  padding: 30px;
}

/* ===== FORMULÁRIO NO MODAL ===== */

/* Formulários */
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group-full {
  grid-column: 1 / -1;
}

.form-label {
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}

.form-input {
  background: rgba(20, 20, 40, 0.8);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  padding: 12px 14px;
  color: white;
  font-size: 14px;
  transition: all 0.3s ease;
}

.form-input:focus {
  outline: none;
  border-color: rgba(168, 85, 247, 0.6);
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1);
}

.form-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

/* Textarea */
.form-input[rows] {
  resize: vertical;
  min-height: 80px;
}

/* File input */
.form-input[type="file"] {
  padding: 8px 14px;
}

/* ===== FILE UPLOAD MELHORADO ===== */

.file-upload-area {
  border: 2px dashed rgba(168, 85, 247, 0.3);
  border-radius: 12px;
  padding: 40px 20px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  background: rgba(20, 20, 40, 0.5);
  position: relative;
  overflow: hidden;
}

.file-upload-area:hover {
  border-color: rgba(168, 85, 247, 0.6);
  background: rgba(20, 20, 40, 0.7);
}

.file-upload-area.drag-over {
  border-color: rgba(168, 85, 247, 0.8);
  background: rgba(168, 85, 247, 0.1);
  transform: scale(1.02);
}

.file-upload-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.file-upload-icon {
  font-size: 48px;
  color: rgba(168, 85, 247, 0.6);
  margin-bottom: 8px;
}

.file-upload-text {
  color: white;
  font-size: 16px;
  font-weight: 500;
  margin: 0;
}

.file-upload-hint {
  color: rgba(255, 255, 255, 0.5);
  font-size: 14px;
  margin: 4px 0 0;
}

.file-upload-success {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.file-upload-success i {
  font-size: 32px;
  color: #22c55e;
}

.file-upload-success strong {
  color: white;
  font-size: 16px;
}

.file-size {
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
}

.file-remove {
  position: absolute;
  top: 12px;
  right: 12px;
  background: rgba(239, 68, 68, 0.2);
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: 50%;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ef4444;
  cursor: pointer;
  transition: all 0.3s ease;
}

.file-remove:hover {
  background: rgba(239, 68, 68, 0.3);
  transform: scale(1.1);
}

/* ===== SELEÇÃO DE PLANOS ===== */

.plans-selection {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
  margin-top: 8px;
}

.plan-option {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 8px;
  background: rgba(20, 20, 40, 0.5);
  cursor: pointer;
  transition: all 0.3s ease;
}

.plan-option:hover {
  border-color: rgba(168, 85, 247, 0.5);
  background: rgba(20, 20, 40, 0.7);
}

.plan-option.selected {
  border-color: rgba(168, 85, 247, 0.8);
  background: rgba(168, 85, 247, 0.1);
  box-shadow: 0 0 0 2px rgba(168, 85, 247, 0.2);
}

.plan-checkbox {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(168, 85, 247, 0.4);
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(20, 20, 40, 0.8);
  transition: all 0.3s ease;
}

.plan-option.selected .plan-checkbox {
  background: rgba(168, 85, 247, 0.2);
  border-color: rgba(168, 85, 247, 0.8);
}

.plan-option.selected .plan-checkbox i {
  color: rgba(168, 85, 247, 1);
  font-size: 12px;
}

.plan-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.plan-name {
  color: white;
  font-weight: 600;
  font-size: 14px;
}

.plan-price {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
}

/* ===== SCREENSHOTS UPLOAD ===== */

.screenshots-upload {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 8px;
}

.screenshot-preview {
  position: relative;
  width: 80px;
  height: 80px;
  border-radius: 8px;
  overflow: visible;
  border: 1px solid rgba(168, 85, 247, 0.3);
  flex-shrink: 0;
  cursor: grab;
  transition: all 0.2s ease;
  background: transparent;
}

.screenshot-preview:hover {
  border-color: rgba(168, 85, 247, 0.6);
  transform: scale(1.05);
}

.screenshot-preview:active {
  cursor: grabbing;
}

.screenshot-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 8px;
  display: block;
  background: transparent;
}

.screenshot-remove {
  position: absolute;
  top: -8px;
  right: -8px;
  background: rgba(239, 68, 68, 0.95);
  border: 2px solid rgba(20, 20, 40, 0.9);
  border-radius: 50%;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.3s ease;
  z-index: 10;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
}

.screenshot-remove:hover {
  background: rgba(239, 68, 68, 1);
  transform: scale(1.1);
}

.screenshot-add {
  aspect-ratio: 16/9;
  border: 2px dashed rgba(168, 85, 247, 0.4);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  background: transparent;
}

.screenshot-add:hover {
  border-color: rgba(168, 85, 247, 0.6);
  background: transparent;
}

.screenshot-add i {
  font-size: 24px;
  color: rgba(168, 85, 247, 0.6);
  margin-bottom: 4px;
}

.screenshot-add span {
  color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  font-weight: 500;
}

/* ===== FORM ACTIONS ===== */

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

/* Botões */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 24px;
  border: none;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  text-decoration: none;
  min-width: 120px;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none !important;
}

.btn-secondary,
.btn-primary {
  padding: 12px 24px;
  border: none;
  border-radius: 12px;
  font-weight: 600;
  cursor: pointer;
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.btn-secondary:hover {
  background: rgba(255, 255, 255, 0.2);
  color: white;
}

.btn-primary {
  background: linear-gradient(135deg, rgba(168, 85, 247, 0.8) 0%, rgba(102, 126, 234, 0.8) 100%);
  color: white;
  border: 1px solid rgba(168, 85, 247, 0.5);
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 20px rgba(168, 85, 247, 0.4);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-warning {
  background-color: #ffc107;
  border-color: #ffc107;
  color: #212529;
}

.btn-warning:hover:not(:disabled) {
  background-color: #e0a800;
  border-color: #d39e00;
  color: #212529;
}

.btn-warning:disabled {
  background-color: #ffc107;
  border-color: #ffc107;
  opacity: 0.65;
  cursor: not-allowed;
}

.btn-outline-warning {
  color: #ffc107;
  border-color: #ffc107;
  background-color: transparent;
}

.btn-outline-warning:hover:not(:disabled) {
  background-color: #ffc107;
  border-color: #ffc107;
  color: #212529;
}

.btn-outline-warning:disabled {
  color: #6c757d;
  border-color: #6c757d;
  opacity: 0.65;
  cursor: not-allowed;
}

/* Spinner */
.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top: 2px solid white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* Text muted */
.text-muted {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
}

/* Transições do Modal */
.modal-enter-active {
  transition: opacity 0.3s ease;
}

.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .cms-modal {
  animation: modalSlideIn 0.3s ease;
}

.modal-leave-active .cms-modal {
  animation: modalSlideOut 0.2s ease;
}

@keyframes modalSlideIn {
  from {
    transform: translateY(-50px) scale(0.9);
    opacity: 0;
  }
  to {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
}

@keyframes modalSlideOut {
  from {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
  to {
    transform: translateY(-50px) scale(0.9);
    opacity: 0;
  }
}

/* Responsividade */
@media (max-width: 768px) {
  .page-galaxy {
    padding: 15px;
  }

  .page-title {
    font-size: 28px;
  }

  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
    padding: 20px 20px 0 20px;
  }

  .card-title {
    font-size: 18px;
  }

  .table-responsive {
    font-size: 14px;
  }

  .table-galaxy th,
  .table-galaxy td {
    padding: 12px 8px;
  }

  .table-content {
    flex-direction: column;
    text-align: center;
    gap: 8px;
  }

  /* Modal Responsivo */
  .cms-modal-container {
    width: 95%;
    margin: 20px;
  }

  .cms-modal {
    max-width: 95%;
    max-height: 85vh;
    margin: 0 auto;
  }

  .cms-modal-header {
    padding: 20px;
  }

  .cms-modal-title {
    font-size: 20px;
  }

  .cms-modal-body {
    padding: 20px;
  }

  /* Formulário Responsivo */
  .form-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .form-actions {
    flex-direction: column;
  }

  .btn {
    width: 100%;
    justify-content: center;
  }

  .plans-selection {
    grid-template-columns: 1fr;
  }

  .screenshots-upload {
    grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  }

  .file-upload-area {
    padding: 30px 15px;
  }

  .file-upload-icon {
    font-size: 36px;
  }
}

@media (max-width: 480px) {
  .cms-modal-header {
    padding: 16px;
  }

  .cms-modal {
    max-height: 90vh;
  }

  .cms-modal-body {
    padding: 16px;
  }

  .screenshots-upload {
    grid-template-columns: repeat(auto-fill, minmax(70px, 1fr));
  }

  .cms-modal-title {
    font-size: 18px;
  }
}

.dashboard-header {
  margin-top: 0;
  margin-bottom: 30px;
}

.dashboard-title {
  color: white;
  font-size: 32px;
  font-weight: 700;
  margin-bottom: 8px;
  text-shadow: 0 2px 20px rgba(168, 85, 247, 0.5);
  display: flex;
  align-items: center;
}

.dashboard-subtitle {
  color: rgba(255, 255, 255, 0.7);
  font-size: 16px;
  margin: 0;
}

/* Action Cards */
.action-card {
  background: rgba(30, 27, 75, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  padding: 24px;
  margin-bottom: 32px;
  transition: all 0.3s ease;
}

.action-card:hover {
  border-color: rgba(168, 85, 247, 0.5);
  box-shadow: 0 8px 32px rgba(168, 85, 247, 0.1);
}

.action-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.action-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: white;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.3);
}

.action-info {
  flex: 1;
}

.action-title {
  color: white;
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 4px 0;
}

.action-description {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  margin: 0;
}

.action-content {
  border-top: 1px solid rgba(168, 85, 247, 0.2);
  padding-top: 20px;
}





.btn-action {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  transition: all 0.3s ease;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.btn-action:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.3);
}

.btn-star {
  background: linear-gradient(135deg, #f59e0b, #f97316);
  color: white;
}

.btn-star:hover {
  background: linear-gradient(135deg, #d97706, #ea580c);
  animation: starGlow 0.6s ease-in-out;
}

.btn-download {
  background: linear-gradient(135deg, #3b82f6, #1d4ed8);
  color: white;
}

.btn-download:hover {
  background: linear-gradient(135deg, #2563eb, #1e40af);
}

.btn-activate {
  background: linear-gradient(135deg, #10b981, #059669);
  color: white;
}

.btn-activate:hover {
  background: linear-gradient(135deg, #059669, #047857);
}

.btn-deactivate {
  background: linear-gradient(135deg, #f59e0b, #d97706);
  color: white;
}

.btn-deactivate:hover {
  background: linear-gradient(135deg, #d97706, #b45309);
}

.btn-delete {
  background: linear-gradient(135deg, #ef4444, #dc2626);
  color: white;
}

.btn-delete:hover {
  background: linear-gradient(135deg, #dc2626, #b91c1c);
}

.btn-action i {
  font-size: 12px;
}

/* Estilos para checkbox inline */
.form-group-checkbox {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.form-checkbox {
  width: 16px;
  height: 16px;
  accent-color: #a855f7;
  cursor: pointer;
}

.checkbox-label-inline {
  color: white;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  margin: 0;
  user-select: none;
}

.form-help {
  color: rgba(255, 255, 255, 0.6) !important;
  font-size: 12px !important;
  line-height: 1.4;
  margin-top: 4px;
  display: block;
}

/* Indicador de arquivo faltante */
.cms-name-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.file-missing-icon {
  color: #ef4444;
  font-size: 14px;
  animation: pulse 2s infinite;
  cursor: help;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

/* Screenshots management - CSS duplicado removido, usando o estilo principal acima */

.screenshot-add {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 80px;
  height: 80px;
  margin: 5px;
  border: 2px dashed #d1d5db;
  border-radius: 8px;
  background: transparent;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.3s ease;
}

.screenshot-add:hover {
  border-color: #a855f7;
  background: transparent;
  color: #a855f7;
}

.screenshot-add i {
  font-size: 20px;
  margin-bottom: 2px;
}

.screenshot-add span {
  font-size: 11px;
  font-weight: 500;
}
</style>
