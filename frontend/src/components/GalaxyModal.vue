<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="isOpen" class="modal-overlay" @click.self="handleClose">
        <div class="modal-container">
          <div class="modal-card">
            <div class="modal-header">
              <div class="modal-icon" :class="iconClass">
                <i :class="modalIcon"></i>
              </div>
              <h3 class="modal-title">{{ title }}</h3>
              <button class="modal-close" @click="handleClose">
                <i class="fas fa-times"></i>
              </button>
            </div>
            <div class="modal-body">
              <p class="modal-message">{{ message }}</p>
              <div v-if="htmlContent" class="modal-html" v-html="htmlContent"></div>
            </div>
            <div class="modal-footer">
              <button 
                v-if="showCancel"
                @click="handleCancel" 
                class="galaxy-btn galaxy-btn-secondary"
              >
                {{ cancelText }}
              </button>
              <button 
                @click="handleConfirm" 
                class="galaxy-btn"
                :class="confirmButtonClass"
              >
                {{ confirmText }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  isOpen: boolean
  title: string
  message: string
  htmlContent?: string
  type?: 'success' | 'error' | 'warning' | 'info' | 'confirm'
  showCancel?: boolean
  confirmText?: string
  cancelText?: string
  icon?: string
}

const props = withDefaults(defineProps<Props>(), {
  type: 'info',
  showCancel: false,
  confirmText: 'OK',
  cancelText: 'Cancelar',
  icon: '',
  htmlContent: ''
})

const emit = defineEmits<{
  close: []
  confirm: []
  cancel: []
}>()

const iconClass = computed(() => {
  const classes: Record<string, string> = {
    success: 'icon-success',
    error: 'icon-error',
    warning: 'icon-warning',
    info: 'icon-info',
    confirm: 'icon-confirm'
  }
  return classes[props.type] || 'icon-info'
})

const modalIcon = computed(() => {
  if (props.icon) return props.icon
  
  const icons: Record<string, string> = {
    success: 'fas fa-check-circle',
    error: 'fas fa-exclamation-circle',
    warning: 'fas fa-exclamation-triangle',
    info: 'fas fa-info-circle',
    confirm: 'fas fa-question-circle'
  }
  return icons[props.type] || 'fas fa-info-circle'
})

const confirmButtonClass = computed(() => {
  const classes: Record<string, string> = {
    success: 'galaxy-btn-success',
    error: 'galaxy-btn-danger',
    warning: 'galaxy-btn-warning',
    info: 'galaxy-btn-primary',
    confirm: 'galaxy-btn-primary'
  }
  return classes[props.type] || 'galaxy-btn-primary'
})

const handleClose = () => {
  emit('close')
}

const handleConfirm = () => {
  emit('confirm')
  if (props.type !== 'confirm') {
    emit('close')
  }
}

const handleCancel = () => {
  emit('cancel')
  emit('close')
}
</script>

<style scoped>
.modal-overlay {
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
  z-index: 10000;
  padding: 20px;
}

.modal-container {
  width: 100%;
  max-width: 500px;
  position: relative;
}

.modal-card {
  background: linear-gradient(135deg, rgba(30, 27, 75, 0.95) 0%, rgba(49, 46, 129, 0.95) 100%);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(168, 85, 247, 0.3);
  border-radius: 20px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  overflow: hidden;
  position: relative;
}

.modal-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 24px;
  border-bottom: 1px solid rgba(168, 85, 247, 0.2);
  position: relative;
}

.modal-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  flex-shrink: 0;
}

.icon-success {
  background: rgba(34, 197, 94, 0.2);
  color: #22c55e;
}

.icon-error {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
}

.icon-warning {
  background: rgba(245, 158, 11, 0.2);
  color: #f59e0b;
}

.icon-info {
  background: rgba(59, 130, 246, 0.2);
  color: #3b82f6;
}

.icon-confirm {
  background: rgba(168, 85, 247, 0.2);
  color: #a855f7;
}

.modal-title {
  flex: 1;
  color: white;
  font-size: 20px;
  font-weight: 700;
  margin: 0;
}

.modal-close {
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.7);
  font-size: 20px;
  cursor: pointer;
  padding: 8px;
  border-radius: 8px;
  transition: all 0.3s ease;
  flex-shrink: 0;
}

.modal-close:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
}

.modal-body {
  padding: 24px;
}

.modal-message {
  color: rgba(255, 255, 255, 0.9);
  font-size: 15px;
  line-height: 1.6;
  margin: 0;
}

.modal-html {
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  line-height: 1.6;
  margin-top: 12px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 20px 24px;
  border-top: 1px solid rgba(168, 85, 247, 0.2);
}

.galaxy-btn {
  padding: 12px 24px;
  border: none;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.galaxy-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.3);
}

.galaxy-btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
}

.galaxy-btn-success {
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(34, 197, 94, 0.4);
}

.galaxy-btn-danger {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(239, 68, 68, 0.4);
}

.galaxy-btn-warning {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(245, 158, 11, 0.4);
}

.galaxy-btn-secondary {
  background: rgba(168, 85, 247, 0.2);
  color: #a855f7;
  border: 1px solid rgba(168, 85, 247, 0.3);
}

/* Transições */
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

.modal-enter-active .modal-card {
  animation: modalSlideIn 0.3s ease;
}

.modal-leave-active .modal-card {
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
</style>

