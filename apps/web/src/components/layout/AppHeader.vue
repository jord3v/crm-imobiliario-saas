// Barra superior: botão de menu (mobile, à esquerda), título da página
// atual e, à direita em todas as larguras, avatar + nome/papel do
// usuário e o botão Sair. A barra é full-width: NADA de .container-xl
// aqui — ele limita a largura (~1200px) e centraliza, deixando
// nome/Sair no meio da tela em janelas largas em vez de na borda
// direita. O corpo da página continua com .container-xl.
<script setup lang="ts">
import { IconLogout, IconMenu2 } from '@tabler/icons-vue'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { USER_ROLE_LABEL } from '@crm/shared'
import { initials } from '@/lib/format'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

const emit = defineEmits<{ (e: 'toggle-sidebar'): void }>()

const auth = useAuthStore()
const toast = useToastStore()
const router = useRouter()
const route = useRoute()

const pageTitle = computed(() => route.meta.title ?? 'Painel')

async function logout(): Promise<void> {
  await auth.logout()
  toast.info('Você saiu da conta.')
  await router.push('/login')
}
</script>

<template>
  <header class="app-header navbar navbar-expand-md d-print-none">
    <div class="container-fluid">
      <button
        class="navbar-toggler d-lg-none me-2"
        type="button"
        aria-label="Abrir menu"
        @click="emit('toggle-sidebar')"
      >
        <IconMenu2 />
      </button>
      <div class="min-w-0">
        <div class="app-header-title text-truncate">{{ pageTitle }}</div>
        <div v-if="auth.tenant" class="app-header-subtitle text-truncate d-none d-sm-block">
          {{ auth.tenant.name }}
        </div>
      </div>
      <div class="navbar-nav flex-row order-md-last ms-auto align-items-center">
        <div class="nav-item d-flex align-items-center gap-2 me-3 min-w-0">
          <span class="avatar-initials d-none d-sm-inline-flex" aria-hidden="true">
            {{ initials(auth.user?.name) }}
          </span>
          <div class="d-flex flex-column justify-content-center min-w-0">
            <span class="fw-semibold lh-1 text-truncate app-header-user-name">{{ auth.user?.name }}</span>
            <small class="text-muted lh-1 mt-1 d-none d-sm-block">
              {{ auth.role ? USER_ROLE_LABEL[auth.role] : '' }}
            </small>
          </div>
        </div>
        <div class="nav-item">
          <button class="btn btn-outline btn-logout" type="button" @click="logout">
            <IconLogout class="me-1" />
            Sair
          </button>
        </div>
      </div>
    </div>
  </header>
</template>
