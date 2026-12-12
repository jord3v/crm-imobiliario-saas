// Barra superior: botão de menu (mobile, à esquerda), nome da imobiliária e
// usuário logado com o papel, e sair — tudo à direita, em todas as larguras.
// (O usuário aparecia só no rodapé da sidebar, invisível no celular.)
// A barra é full-width: NADA de .container-xl aqui — ele limita a largura
// (~1200px) e centraliza, deixando nome/Sair no meio da tela em janelas
// largas em vez de na borda direita. O corpo da página continua com
// .container-xl (largura limitada); só o header ocupa toda a largura.
<script setup lang="ts">
import { IconLogout, IconMenu2 } from '@tabler/icons-vue'
import { useRouter } from 'vue-router'
import { USER_ROLE_LABEL } from '@crm/shared'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

const emit = defineEmits<{ (e: 'toggle-sidebar'): void }>()

const auth = useAuthStore()
const toast = useToastStore()
const router = useRouter()

async function logout(): Promise<void> {
  await auth.logout()
  toast.info('Você saiu da conta.')
  await router.push('/login')
}
</script>

<template>
  <header class="navbar navbar-expand-md d-print-none">
    <div class="container-fluid">
      <button
        class="navbar-toggler d-lg-none"
        type="button"
        aria-label="Abrir menu"
        @click="emit('toggle-sidebar')"
      >
        <IconMenu2 />
      </button>
      <div class="navbar-nav flex-row order-md-last ms-auto">
        <div class="nav-item d-flex me-3 min-w-0">
          <div class="d-flex flex-column justify-content-center text-end min-w-0">
            <span class="fw-semibold lh-1 text-truncate app-header-user-name">{{ auth.user?.name }}</span>
            <small class="text-muted lh-1 mt-1 d-none d-sm-block">
              {{ auth.role ? USER_ROLE_LABEL[auth.role] : '' }}
              <template v-if="auth.tenant"> · {{ auth.tenant.name }}</template>
            </small>
          </div>
        </div>
        <div class="nav-item">
          <button class="btn btn-outline" type="button" @click="logout">
            <IconLogout class="me-1" />
            Sair
          </button>
        </div>
      </div>
    </div>
  </header>
</template>
