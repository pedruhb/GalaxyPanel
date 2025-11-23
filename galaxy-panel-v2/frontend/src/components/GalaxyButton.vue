<template>
  <button
    :class="buttonClasses"
    @click="$emit('click')"
    :disabled="loading || disabled"
  >
    <i v-if="icon && !loading" :class="icon" class="mr-2"></i>
    <i v-if="loading" class="pi pi-spin pi-spinner mr-2"></i>
    <slot>{{ label }}</slot>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  label?: string
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info'
  size?: 'sm' | 'md' | 'lg'
  icon?: string
  loading?: boolean
  disabled?: boolean
  block?: boolean
  outline?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  label: '',
  variant: 'primary',
  size: 'md',
  icon: '',
  loading: false,
  disabled: false,
  block: false,
  outline: false
})

const buttonClasses = computed(() => {
  const classes = [
    'galaxy-button',
    'inline-flex items-center justify-center',
    'font-medium rounded-lg transition-all duration-300',
    'focus:outline-none focus:ring-2 focus:ring-offset-2',
    'disabled:opacity-50 disabled:cursor-not-allowed'
  ]

  // Variant
  if (props.outline) {
    switch (props.variant) {
      case 'primary':
        classes.push('border-2 border-primary-500 text-primary-500 hover:bg-primary-500 hover:text-white focus:ring-primary-500')
        break
      case 'success':
        classes.push('border-2 border-green-500 text-green-500 hover:bg-green-500 hover:text-white focus:ring-green-500')
        break
      case 'danger':
        classes.push('border-2 border-red-500 text-red-500 hover:bg-red-500 hover:text-white focus:ring-red-500')
        break
      case 'warning':
        classes.push('border-2 border-yellow-500 text-yellow-500 hover:bg-yellow-500 hover:text-white focus:ring-yellow-500')
        break
      case 'info':
        classes.push('border-2 border-blue-500 text-blue-500 hover:bg-blue-500 hover:text-white focus:ring-blue-500')
        break
      default:
        classes.push('border-2 border-gray-500 text-gray-500 hover:bg-gray-500 hover:text-white focus:ring-gray-500')
    }
  } else {
    switch (props.variant) {
      case 'primary':
        classes.push('bg-primary-500 hover:bg-primary-600 text-white shadow-lg hover:shadow-xl focus:ring-primary-500')
        break
      case 'success':
        classes.push('bg-green-500 hover:bg-green-600 text-white shadow-lg hover:shadow-xl focus:ring-green-500')
        break
      case 'danger':
        classes.push('bg-red-500 hover:bg-red-600 text-white shadow-lg hover:shadow-xl focus:ring-red-500')
        break
      case 'warning':
        classes.push('bg-yellow-500 hover:bg-yellow-600 text-white shadow-lg hover:shadow-xl focus:ring-yellow-500')
        break
      case 'info':
        classes.push('bg-blue-500 hover:bg-blue-600 text-white shadow-lg hover:shadow-xl focus:ring-blue-500')
        break
      default:
        classes.push('bg-gray-500 hover:bg-gray-600 text-white shadow-lg hover:shadow-xl focus:ring-gray-500')
    }
  }

  // Size
  switch (props.size) {
    case 'sm':
      classes.push('px-3 py-1.5 text-sm')
      break
    case 'lg':
      classes.push('px-6 py-3 text-lg')
      break
    default:
      classes.push('px-4 py-2 text-base')
  }

  // Block
  if (props.block) {
    classes.push('w-full')
  }

  return classes.join(' ')
})

defineEmits<{
  click: []
}>()
</script>

<style scoped>
.galaxy-button:hover {
  transform: translateY(-1px);
}

.galaxy-button:active {
  transform: translateY(0);
}
</style>
