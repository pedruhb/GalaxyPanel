<template>
  <div class="page">
    <!-- Sidebar -->
    <SidebarMenu />

    <!-- Main Header -->
    <MainHeader />

    <!-- Main Content -->
    <div class="main-content side-content pt-0">
      <div class="container-fluid">
        <div class="inner-body">
          <router-view />
        </div>
      </div>
    </div>

    <!-- Footer -->
    <MainFooter />
  </div>
</template>

<script setup lang="ts">
import SidebarMenu from '@/components/layout/SidebarMenu.vue'
import MainHeader from '@/components/layout/MainHeader.vue'
import MainFooter from '@/components/layout/MainFooter.vue'
</script>

<style scoped>
.page {
  display: flex;
  min-height: 100vh;
}

.main-content {
  flex: 1;
  margin-left: 250px;
  transition: margin-left 0.3s ease;
}

@media (max-width: 768px) {
  .main-content {
    margin-left: 0;
  }
}
</style>
