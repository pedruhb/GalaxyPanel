import { ref } from 'vue'

export interface Toast {
  id: number
  type: 'success' | 'error' | 'warning' | 'info'
  message: string
  duration?: number
}

class ToastManager {
  private toastList = ref<Toast[]>([])
  private toastId = 0

  get toasts() {
    return this.toastList.value
  }

  addToast(type: Toast['type'], message: string, duration = 5000) {
    const id = ++this.toastId
    const toast: Toast = {
      id,
      type,
      message,
      duration
    }

    this.toastList.value.push(toast)

    if (duration > 0) {
      setTimeout(() => {
        this.removeToast(id)
      }, duration)
    }

    return id
  }

  removeToast(id: number) {
    const index = this.toastList.value.findIndex(toast => toast.id === id)
    if (index > -1) {
      this.toastList.value.splice(index, 1)
    }
  }

  success(message: string, duration?: number) {
    return this.addToast('success', message, duration)
  }

  error(message: string, duration?: number) {
    return this.addToast('error', message, duration)
  }

  warning(message: string, duration?: number) {
    return this.addToast('warning', message, duration)
  }

  info(message: string, duration?: number) {
    return this.addToast('info', message, duration)
  }

  clear() {
    this.toasts.value = []
  }
}

const toastManager = new ToastManager()

export const useToast = () => {
  return {
    toasts: toastManager.toasts,
    success: toastManager.success.bind(toastManager),
    error: toastManager.error.bind(toastManager),
    warning: toastManager.warning.bind(toastManager),
    info: toastManager.info.bind(toastManager),
    remove: toastManager.removeToast.bind(toastManager),
    clear: toastManager.clear.bind(toastManager)
  }
}
