<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { AuditLog } from '@crm/shared'
import DataTable from '@/components/DataTable.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import { api } from '@/lib/api'
import type { TableColumn } from '@/lib/table'

const rows = ref<Record<string, unknown>[]>([])
const total = ref(0)
const page = ref(1)
const loading = ref(true)
const error = ref<string | null>(null)

const columns: TableColumn[] = [
  { key: 'createdAt', label: 'Quando', format: 'datetime' },
  { key: 'userName', label: 'Quem' },
  { key: 'actionLabel', label: 'Ação', format: 'badge' },
  { key: 'entityLabel', label: 'Registro' },
]
const ACTION_LABEL: Record<string, string> = {
  create: 'Criação',
  update: 'Edição',
  delete: 'Exclusão',
}
const ENTITY_LABEL: Record<string, string> = {
  users: 'Usuário',
  tenants: 'Imobiliária',
  plans: 'Plano',
}

async function load() {
  loading.value = true
  error.value = null
  try {
    const result = await api.list<AuditLog>('/api/audit-logs', {
      page: page.value,
      perPage: 20,
    })
    rows.value = result.data.map((row) => ({
      ...row,
      actionLabel: ACTION_LABEL[row.action] ?? row.action,
      entityLabel: ENTITY_LABEL[row.entity] ?? row.entity,
    })) as unknown as Record<string, unknown>[]
    total.value = result.total
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Falha ao carregar a auditoria.'
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>

<template>
  <PageHeader title="Auditoria" subtitle="Quem criou, editou ou excluiu cada registro" />
  <div v-if="error" class="alert alert-danger" role="alert">{{ error }}</div>
  <DataTable
    :columns="columns"
    :rows="rows"
    :loading="loading"
    :total="total"
    :page="page"
    hide-search
    empty-title="Nenhum registro de auditoria ainda"
    empty-description="As criações, edições e exclusões aparecem aqui."
    @page-change="page = $event; load()"
  />
</template>
