import { ref, onMounted } from 'vue'
import axios from 'axios'

interface VersionInfo {
  frontend: string
  backend: string
}

const versionInfo = ref<VersionInfo>({
  frontend: 'Carregando...',
  backend: 'Carregando...'
})

let isLoaded = false

export const useVersion = () => {
  const loadVersions = async () => {
    if (isLoaded) return

    try {
      // Versão do frontend do package.json (injetada pelo Vite)
      versionInfo.value.frontend = import.meta.env.VITE_APP_VERSION || import.meta.env.PACKAGE_VERSION || '2.0.0'

      // Versão do backend via API
      try {
        const response = await axios.get('/api/version', {
          baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
          timeout: 2000 // Timeout de 2 segundos
        })

        if (response.data?.version) {
          versionInfo.value.backend = response.data.version
        } else {
          // Fallback para versão hardcoded se a API não retornar versão
          versionInfo.value.backend = '2.0.0'
        }
      } catch (apiError) {
        // Se a API não estiver disponível, usar versão hardcoded
        console.warn('API de versão não disponível, usando fallback:', apiError)
        versionInfo.value.backend = '2.0.0'
      }

      isLoaded = true
    } catch (error) {
      console.error('Erro ao carregar versões:', error)
      // Fallback
      versionInfo.value.frontend = '2.0.0'
      versionInfo.value.backend = '2.0.0'
    }
  }

  onMounted(() => {
    loadVersions()
  })

  return {
    versionInfo,
    loadVersions
  }
}
