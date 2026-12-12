<script setup lang="ts">
import { USER_ROLE_LABEL } from '@crm/shared'
import { initials } from '@/lib/format'
import PageHeader from '@/components/layout/PageHeader.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <PageHeader title="Configurações" subtitle="Dados da sua conta e da imobiliária" />
  <div class="card">
    <div class="card-body">
      <div class="d-flex align-items-center gap-3 mb-4">
        <span class="avatar-initials" style="width: 3.5rem; height: 3.5rem; font-size: 1.125rem" aria-hidden="true">
          {{ initials(auth.user?.name) }}
        </span>
        <div class="min-w-0">
          <div class="h3 mb-0 text-truncate">{{ auth.user?.name }}</div>
          <div class="text-secondary text-truncate">{{ auth.user?.email }}</div>
        </div>
        <span v-if="auth.role" class="badge bg-blue-lt ms-auto">
          {{ USER_ROLE_LABEL[auth.role] }}
        </span>
      </div>
      <dl class="row mb-0">
        <dt class="col-sm-3">Perfil</dt>
        <dd class="col-sm-9">{{ auth.role ? USER_ROLE_LABEL[auth.role] : '—' }}</dd>
        <dt class="col-sm-3">Imobiliária</dt>
        <dd class="col-sm-9">{{ auth.tenant?.name ?? 'Plataforma' }}</dd>
      </dl>
      <p class="text-secondary mt-3 mb-0">
        As configurações da imobiliária (dados, integrações e preferências)
        entram junto com os módulos do CRM.
      </p>
    </div>
  </div>
</template>
