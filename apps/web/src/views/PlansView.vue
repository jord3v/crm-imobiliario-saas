<script setup lang="ts">
import { IconPencil, IconTrash } from '@tabler/icons-vue'
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { Plan } from '@crm/shared'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import CreateButton from '@/components/CreateButton.vue'
import DataTable from '@/components/DataTable.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import { api } from '@/lib/api'
import type { TableColumn } from '@/lib/table'
import { useToastStore } from '@/stores/toast'

const toast = useToastStore()
const rows = ref<Record<string, unknown>[]>([])
const total = ref(0)
const page = ref(1)
const search = ref('')
const loading = ref(true)
const error = ref<string | null>(null)
const deleting = ref<Plan | null>(null)

const columns: TableColumn[] = [
  { key: 'name', label: 'Plano' },
  { key: 'maxUsersLabel', label: 'Usuários' },
  { key: 'priceCents', label: 'Preço/mês', format: 'money' },
  { key: 'activeLabel', label: 'Situação', format: 'badge' },
]

async function load() {
  loading.value = true
  error.value = null
  try {
    const result = await api.list<Plan>('/api/plans', {
      page: page.value,
      perPage: 20,
      search: search.value,
    })
    rows.value = result.data.map((row) => ({
      ...row,
      maxUsersLabel: row.maxUsers === null ? 'Ilimitado' : `Até ${row.maxUsers}`,
      activeLabel: row.active ? 'Ativo' : 'Inativo',
    })) as unknown as Record<string, unknown>[]
    total.value = result.total
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Falha ao carregar os planos.'
  } finally {
    loading.value = false
  }
}

async function confirmDelete() {
  if (!deleting.value) return
  try {
    await api.del(`/api/plans/${deleting.value.id}`)
    toast.success('Plano excluído.')
    deleting.value = null
    await load()
  } catch (e) {
    toast.error(e instanceof Error ? e.message : 'Falha ao excluir o plano.')
    deleting.value = null
  }
}
onMounted(load)
</script>

<template>
  <PageHeader title="Planos" subtitle="Limites e preços da plataforma">
    <template #actions>
      <CreateButton label="Novo plano" to="/plans/new" />
    </template>
  </PageHeader>
  <div v-if="error" class="alert alert-danger" role="alert">{{ error }}</div>
  <DataTable
    :columns="columns"
    :rows="rows"
    :loading="loading"
    :total="total"
    :page="page"
    :search="search"
    search-placeholder="Buscar plano..."
    empty-title="Nenhum plano ainda"
    empty-description="Cadastre o primeiro plano para começar."
    @update:search="search = $event; page = 1; load()"
    @page-change="page = $event; load()"
  >
    <template #row-actions="{ row }">
      <RouterLink
        class="btn btn-sm btn-outline"
        :to="`/plans/${row.id}/edit`"
        aria-label="Editar plano"
      >
        <IconPencil />
      </RouterLink>
      <button
        type="button"
        class="btn btn-sm btn-outline-danger"
        aria-label="Excluir plano"
        @click="deleting = row as unknown as Plan"
      >
        <IconTrash />
      </button>
    </template>
  </DataTable>
  <ConfirmDialog
    :open="deleting !== null"
    title="Excluir plano"
    :message="`Excluir o plano ${deleting?.name ?? ''}? Esta ação não pode ser desfeita.`"
    @confirm="confirmDelete"
    @cancel="deleting = null"
  />
</template>
