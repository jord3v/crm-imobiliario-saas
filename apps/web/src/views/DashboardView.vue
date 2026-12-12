<script setup lang="ts">
import {
  IconBuilding,
  IconCalendarEvent,
  IconCreditCard,
  IconHome,
  IconLayoutKanban,
  IconUsers,
  IconUserSearch,
} from '@tabler/icons-vue'
import { computed, onMounted, ref } from 'vue'
import type { Summary } from '@crm/shared'
import CreateButton from '@/components/CreateButton.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const summary = ref<Summary | null>(null)
const error = ref<string | null>(null)
const loading = ref(true)

const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
})

const firstName = computed(() => auth.user?.name?.split(' ')[0] ?? '')

const todayLabel = computed(() =>
  new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }),
)

/** Módulos do CRM que entram nas próximas etapas (sem números inventados). */
const upcoming = [
  { icon: IconHome, color: 'blue', title: 'Imóveis', text: 'Carteira com fotos, preços e situação.' },
  { icon: IconUserSearch, color: 'teal', title: 'Leads', text: 'Interessados e histórico de contato.' },
  { icon: IconLayoutKanban, color: 'violet', title: 'Funil', text: 'Etapas da negociação até o fechamento.' },
  { icon: IconCalendarEvent, color: 'amber', title: 'Agenda', text: 'Visitas e compromissos da equipe.' },
]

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
    :title="`${greeting}, ${firstName}`"
    :subtitle="`${summary?.tenantName ?? auth.tenant?.name ?? 'Painel da imobiliária'} · ${todayLabel}`"
  >
    <template v-if="auth.can(['admin'])" #actions>
      <CreateButton label="Novo usuário" to="/users/new" />
    </template>
  </PageHeader>

  <div v-if="error" class="alert alert-danger" role="alert">{{ error }}</div>
  <div v-else-if="loading" class="card"><div class="card-body">Carregando...</div></div>
  <template v-else-if="summary">
    <div class="row row-cards">
      <div class="col-sm-6 col-lg-4">
        <div class="card stat-card">
          <div class="card-body">
            <span class="stat-icon blue"><IconUsers /></span>
            <div class="min-w-0">
              <div class="stat-label">Usuários</div>
              <div class="stat-value">{{ summary.users }}</div>
              <div class="stat-hint">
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
      </div>
      <div v-if="summary.tenants !== undefined" class="col-sm-6 col-lg-4">
        <div class="card stat-card">
          <div class="card-body">
            <span class="stat-icon teal"><IconBuilding /></span>
            <div class="min-w-0">
              <div class="stat-label">Imobiliárias</div>
              <div class="stat-value">{{ summary.tenants }}</div>
              <div class="stat-hint">na plataforma</div>
            </div>
          </div>
        </div>
      </div>
      <div v-if="summary.plans !== undefined" class="col-sm-6 col-lg-4">
        <div class="card stat-card">
          <div class="card-body">
            <span class="stat-icon violet"><IconCreditCard /></span>
            <div class="min-w-0">
              <div class="stat-label">Planos</div>
              <div class="stat-value">{{ summary.plans }}</div>
              <div class="stat-hint">cadastrados</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="card mt-3">
      <div class="card-body">
        <h3 class="card-title">Estrutura pronta, módulos a caminho</h3>
        <p class="text-secondary">
          Login, multi-tenant, usuários, planos e auditoria já estão
          funcionando. Os módulos do CRM entram nas próximas etapas, um de
          cada vez:
        </p>
        <div class="row g-3">
          <div v-for="module in upcoming" :key="module.title" class="col-sm-6 col-xl-3">
            <div class="roadmap-tile h-100">
              <span class="stat-icon" :class="module.color">
                <component :is="module.icon" />
              </span>
              <span class="min-w-0">
                <strong class="d-block">{{ module.title }}</strong>
                <span class="text-secondary small">{{ module.text }}</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </template>
</template>
