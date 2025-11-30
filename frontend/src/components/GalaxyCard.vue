<template>
  <div class="galaxy-card bg-white rounded-lg shadow-custom border border-gray-100 overflow-hidden">
    <div class="galaxy-card-header px-6 py-4 border-b border-gray-100">
      <div class="flex items-center justify-between">
        <div class="flex items-center space-x-3">
          <div class="galaxy-icon" :class="iconClass">
            <i :class="icon"></i>
          </div>
          <div>
            <h3 class="text-lg font-semibold text-gray-900">{{ title }}</h3>
            <p class="text-sm text-gray-600">{{ subtitle }}</p>
          </div>
        </div>
        <div v-if="badge" class="galaxy-badge" :class="badgeClass">
          {{ badge }}
        </div>
      </div>
    </div>

    <div class="galaxy-card-body p-6">
      <slot></slot>
    </div>

    <div v-if="$slots.footer" class="galaxy-card-footer px-6 py-4 bg-gray-50 border-t border-gray-100">
      <slot name="footer"></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  title: string
  subtitle?: string
  icon?: string
  iconClass?: string
  badge?: string
  badgeClass?: string
}

withDefaults(defineProps<Props>(), {
  subtitle: '',
  icon: 'fas fa-star',
  iconClass: 'bg-primary-100 text-primary-600',
  badge: '',
  badgeClass: 'bg-primary-100 text-primary-800'
})
</script>

<style scoped>
.galaxy-card {
  transition: all 0.3s ease;
}

.galaxy-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 20px 40px 0 rgba(24, 28, 33, 0.1);
}

.galaxy-icon {
  @apply w-12 h-12 rounded-lg flex items-center justify-center text-lg font-semibold;
}

.galaxy-badge {
  @apply px-3 py-1 rounded-full text-xs font-medium;
}
</style>
