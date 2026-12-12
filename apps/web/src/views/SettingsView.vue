<script setup lang="ts">
import { USER_ROLE_LABEL } from '@crm/shared'
import PageHeader from '@/components/layout/PageHeader.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <PageHeader title="Configurações" subtitle="Dados da sua conta e da imobiliária" />
  <div class="card">
    <div class="card-body">
      <dl class="row mb-0">
        <dt class="col-sm-3">Nome</dt>
        <dd class="col-sm-9">{{ auth.user?.name }}</dd>
        <dt class="col-sm-3">E-mail</dt>
        <dd class="col-sm-9">{{ auth.user?.email }}</dd>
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
