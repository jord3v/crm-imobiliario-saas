<script setup lang="ts">
import { IconPencil, IconTrash } from '@tabler/icons-vue'
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { TENANT_STATUS_LABEL, type Tenant } from '@crm/shared'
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
const deleting = ref<Tenant | null>(null)

const columns: TableColumn[] = [
  { key: 'name', label: 'Imobiliária' },
  { key: 'planName', label: 'Plano' },
  { key: 'statusLabel', label: 'Situação', format: 'badge' },
  { key: 'createdAt', label: 'Cadastro', format: 'date' },
]

async function load() {
  loading.value = true
  error.value = null
  try {
    const result = await api.list<Tenant>('/api/tenants', {
      page: page.value,
      perPage: 20,
      search: search.value,
    })
    rows.value = result.data.map((row) => ({
      ...row,
      statusLabel: TENANT_STATUS_LABEL[row.status],
    })) as unknown as Record<string, unknown>[]
    total.value = result.total
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Falha ao carregar as imobiliárias.'
  } finally {
    loading.value = false
  }
}

async function confirmDelete() {
  if (!deleting.value) return
  try {
    await api.del(`/api/tenants/${deleting.value.id}`)
    toast.success('Imobiliária excluída.')
    deleting.value = null
    await load()
  } catch (e) {
    toast.error(e instanceof Error ? e.message : 'Falha ao excluir a imobiliária.')
    deleting.value = null
  }
}
onMounted(load)
</script>

<template>
  <PageHeader title="Imobiliárias" subtitle="Clientes da plataforma (tenants)">
    <template #actions>
      <CreateButton label="Nova imobiliária" to="/tenants/new" />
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
    search-placeholder="Buscar imobiliária..."
    empty-title="Nenhuma imobiliária ainda"
    empty-description="Cadastre a primeira imobiliária para começar."
    @update:search="search = $event; page = 1; load()"
    @page-change="page = $event; load()"
  >
    <template #row-actions="{ row }">
      <RouterLink
        class="btn btn-sm btn-outline"
        :to="`/tenants/${row.id}/edit`"
        aria-label="Editar imobiliária"
      >
        <IconPencil />
      </RouterLink>
      <button
        type="button"
        class="btn btn-sm btn-outline-danger"
        aria-label="Excluir imobiliária"
        @click="deleting = row as unknown as Tenant"
      >
        <IconTrash />
      </button>
    </template>
  </DataTable>
  <ConfirmDialog
    :open="deleting !== null"
    title="Excluir imobiliária"
    :message="`Excluir a imobiliária ${deleting?.name ?? ''} e todos os usuários dela? Esta ação não pode ser desfeita.`"
    @confirm="confirmDelete"
    @cancel="deleting = null"
  />
</template>
