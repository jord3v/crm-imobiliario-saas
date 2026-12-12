<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { Summary } from '@crm/shared'
import CreateButton from '@/components/CreateButton.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const summary = ref<Summary | null>(null)
const error = ref<string | null>(null)
const loading = ref(true)

onMounted(async () => {
  try {
    summary.value = await api.get<Summary>('/api/reports/summary')
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Falha ao carregar o painel.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <PageHeader
    :title="`Olá, ${auth.user?.name?.split(' ')[0] ?? ''}`"
    :subtitle="summary?.tenantName ?? auth.tenant?.name ?? 'Painel da imobiliária'"
  >
    <template v-if="auth.can(['admin'])" #actions>
      <CreateButton label="Novo usuário" to="/users/new" />
    </template>
  </PageHeader>

  <div v-if="error" class="alert alert-danger" role="alert">{{ error }}</div>
  <div v-else-if="loading" class="card"><div class="card-body">Carregando...</div></div>
  <template v-else-if="summary">
    <div class="row row-cards">
      <div class="col-sm-6 col-lg-3">
        <div class="card">
          <div class="card-body">
            <div class="subheader">Usuários</div>
            <div class="h1 mb-0">{{ summary.users }}</div>
            <div class="text-secondary">
              <template v-if="summary.maxUsers">
                de {{ summary.maxUsers }} do plano {{ summary.planName }}
              </template>
              <template v-else-if="summary.planName">
                plano {{ summary.planName }} (sem limite)
              </template>
              <template v-else>sem plano atribuído (sem limite)</template>
            </div>
          </div>
        </div>
      </div>
      <div v-if="summary.tenants !== undefined" class="col-sm-6 col-lg-3">
        <div class="card">
          <div class="card-body">
            <div class="subheader">Imobiliárias</div>
            <div class="h1 mb-0">{{ summary.tenants }}</div>
            <div class="text-secondary">na plataforma</div>
          </div>
        </div>
      </div>
      <div v-if="summary.plans !== undefined" class="col-sm-6 col-lg-3">
        <div class="card">
          <div class="card-body">
            <div class="subheader">Planos</div>
            <div class="h1 mb-0">{{ summary.plans }}</div>
            <div class="text-secondary">cadastrados</div>
          </div>
        </div>
      </div>
    </div>
    <div class="card mt-3">
      <div class="card-body">
        <h3 class="card-title">Esqueleto pronto</h3>
        <p class="text-secondary mb-0">
          Login, multi-tenant, usuários, planos e auditoria estão funcionando.
          Os módulos do CRM (imóveis, leads, funil, agenda) entram nas próximas
          etapas, um de cada vez.
        </p>
      </div>
    </div>
  </template>
</template>
