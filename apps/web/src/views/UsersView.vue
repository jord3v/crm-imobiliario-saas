<script setup lang="ts">
import { IconPencil, IconTrash } from '@tabler/icons-vue'
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { USER_ROLE_LABEL, type UserPublic } from '@crm/shared'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import CreateButton from '@/components/CreateButton.vue'
import DataTable from '@/components/DataTable.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import { api } from '@/lib/api'
import type { TableColumn } from '@/lib/table'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

const auth = useAuthStore()
const toast = useToastStore()
const rows = ref<Record<string, unknown>[]>([])
const total = ref(0)
const page = ref(1)
const search = ref('')
const loading = ref(true)
const error = ref<string | null>(null)
const deleting = ref<UserPublic | null>(null)

const columns: TableColumn[] = [
  { key: 'name', label: 'Nome' },
  { key: 'email', label: 'E-mail' },
  { key: 'roleLabel', label: 'Perfil', format: 'badge' },
  ...(auth.isPlatformAdmin ? [{ key: 'tenantName', label: 'Imobiliária' }] : []),
  { key: 'activeLabel', label: 'Situação', format: 'badge' },
]

async function load() {
  loading.value = true
  error.value = null
  try {
    const result = await api.list<UserPublic>('/api/users', {
      page: page.value,
      perPage: 20,
      search: search.value,
    })
    rows.value = result.data.map((row) => ({
      ...row,
      roleLabel: USER_ROLE_LABEL[row.role],
      activeLabel: row.active ? 'Ativo' : 'Inativo',
    })) as unknown as Record<string, unknown>[]
    total.value = result.total
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Falha ao carregar os usuários.'
  } finally {
    loading.value = false
  }
}

async function confirmDelete() {
  if (!deleting.value) return
  try {
    await api.del(`/api/users/${deleting.value.id}`)
    toast.success('Usuário excluído.')
    deleting.value = null
    await load()
  } catch (e) {
    toast.error(e instanceof Error ? e.message : 'Falha ao excluir o usuário.')
    deleting.value = null
  }
}
onMounted(load)
</script>

<template>
  <PageHeader title="Usuários" subtitle="Quem tem acesso ao sistema">
    <template #actions>
      <CreateButton label="Novo usuário" to="/users/new" />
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
    search-placeholder="Buscar por nome ou e-mail..."
    empty-title="Nenhum usuário ainda"
    empty-description="Cadastre o primeiro usuário para começar."
    @update:search="search = $event; page = 1; load()"
    @page-change="page = $event; load()"
  >
    <template #row-actions="{ row }">
      <RouterLink
        class="btn btn-sm btn-outline"
        :to="`/users/${row.id}/edit`"
        aria-label="Editar usuário"
      >
        <IconPencil />
      </RouterLink>
      <button
        v-if="row.id !== auth.user?.id"
        type="button"
        class="btn btn-sm btn-outline-danger"
        aria-label="Excluir usuário"
        @click="deleting = row as unknown as UserPublic"
      >
        <IconTrash />
      </button>
    </template>
  </DataTable>
  <ConfirmDialog
    :open="deleting !== null"
    title="Excluir usuário"
    :message="`Excluir o usuário ${deleting?.name ?? ''}? Esta ação não pode ser desfeita.`"
    @confirm="confirmDelete"
    @cancel="deleting = null"
  />
</template>
