<template>
  <div class="row row-sm mt-xl-4">
    <div class="col-lg-12">
      <div class="card custom-card">
        <div class="card-body">
          <div>
            <h6 class="main-content-label mb-1">Mensagens para Revendedores</h6>
            <p class="text-muted card-sub-title">Envie mensagens que aparecerão no dashboard dos revendedores.</p>
          </div>
          <form @submit.prevent="sendMessage">
            <div class="form-group">
              <label>Título da Mensagem</label>
              <input type="text" class="form-control" v-model="message.title" required>
            </div>
            <div class="form-group">
              <label>Conteúdo</label>
              <textarea class="form-control" rows="5" v-model="message.content" required></textarea>
            </div>
            <div class="form-group">
              <label>Tipo</label>
              <select class="form-control" v-model="message.type">
                <option value="info">Informação</option>
                <option value="warning">Aviso</option>
                <option value="success">Sucesso</option>
                <option value="danger">Importante</option>
              </select>
            </div>
            <button class="btn ripple btn-main-primary" :disabled="sending">
              {{ sending ? 'Enviando...' : 'Enviar Mensagem' }}
            </button>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'

const sending = ref(false)
const message = reactive({
  title: '',
  content: '',
  type: 'info'
})

const sendMessage = async () => {
  sending.value = true
  // Simulação de envio
  await new Promise(resolve => setTimeout(resolve, 1000))
  sending.value = false
  // Reset form
  message.title = ''
  message.content = ''
}
</script>
