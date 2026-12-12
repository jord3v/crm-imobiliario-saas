<script setup lang="ts">
import { ref } from 'vue'
import { RouterView } from 'vue-router'
import Toast from '@/components/Toast.vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const sidebarOpen = ref(false)
</script>

<template>
  <div class="page">
    <Toast />
    <main v-if="!auth.isAuthenticated">
      <RouterView />
    </main>
    <template v-else>
      <AppSidebar :open="sidebarOpen" @close="sidebarOpen = false" />
      <div class="page-wrapper">
        <AppHeader @toggle-sidebar="sidebarOpen = !sidebarOpen" />
        <div class="page-body">
          <div class="container-xl">
            <RouterView />
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
