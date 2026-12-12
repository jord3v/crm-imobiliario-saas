// Tabela genérica (Tabler): busca no servidor, paginação no servidor,
// carregamento, estado vazio e ações por linha (slot `row-actions`).
<script setup lang="ts" generic="T extends Record<string, unknown>">
import { IconChevronLeft, IconChevronRight, IconSearch } from '@tabler/icons-vue'
import { computed, ref, watch } from 'vue'
import { formatDate, formatDateTime, formatMoney, formatTime } from '@/lib/format'
import type { TableColumn } from '@/lib/table'
import EmptyState from '@/components/EmptyState.vue'

const props = withDefaults(
  defineProps<{
    columns: TableColumn[]
    rows: T[]
    loading?: boolean
    total?: number
    page?: number
    perPage?: number
    search?: string
    searchPlaceholder?: string
    emptyTitle?: string
    emptyDescription?: string
    /** Esconde a busca (quando a lista é pequena ou a busca não se aplica). */
    hideSearch?: boolean
  }>(),
  {
    loading: false,
    total: 0,
    page: 1,
    perPage: 20,
    search: '',
    searchPlaceholder: 'Buscar...',
    emptyTitle: 'Nenhum registro encontrado',
    emptyDescription: 'Ajuste a busca ou cadastre um novo registro.',
    hideSearch: false,
  },
)

const emit = defineEmits<{
  (e: 'update:search', value: string): void
  (e: 'page-change', page: number): void
}>()

const searchLocal = ref(props.search)
let debounce: number | undefined
watch(searchLocal, (v) => {
  window.clearTimeout(debounce)
  debounce = window.setTimeout(() => emit('update:search', v), 350)
})
watch(
  () => props.search,
  (v) => {
    if (v !== searchLocal.value) searchLocal.value = v
  },
)

const totalPages = computed(() => Math.max(1, Math.ceil((props.total || 0) / props.perPage)))

function cellText(row: T, col: TableColumn): string {
  const raw = row[col.key]
  if (raw === null || raw === undefined || raw === '') return '—'
  switch (col.format) {
    case 'money':
      return formatMoney(typeof raw === 'number' ? raw : Number(raw))
    case 'date':
      return formatDate(String(raw))
    case 'datetime':
      return formatDateTime(String(raw))
    case 'bool':
      return raw === true ? 'Sim' : 'Não'
    case 'badge':
      return col.badgeMap?.[String(raw)] ?? String(raw)
    default:
      return String(raw)
  }
}

function badgeClass(label: string): string {
  if (/^(Ativo|Ativa|Concluído|Concluída|Pago|Paga|Enviada|Enviado|Respondido|Cumprido|Reconciliado|Realizado|Sim)$/.test(label)) return 'badge bg-green-lt'
  if (/^(Inativo|Inativa|Cancelado|Cancelada|Perdido|Divergente|Não|Desistente)$/.test(label)) return 'badge bg-red-lt'
  if (/^(Pendente|Em teste|Parcial)$/.test(label)) return 'badge bg-yellow-lt'
  return 'badge bg-blue-lt'
}
</script>

<template>
  <div class="card">
    <div v-if="!hideSearch" class="card-header">
      <div class="input-icon w-100 w-sm-auto" style="max-width: 22rem">
        <span class="input-icon-addon"><IconSearch /></span>
        <input
          v-model="searchLocal"
          type="search"
          class="form-control"
          :placeholder="searchPlaceholder"
          aria-label="Buscar"
        />
      </div>
      <div class="card-actions">
        <slot name="toolbar" />
      </div>
    </div>
    <div class="table-responsive">
      <table class="table table-vcenter card-table">
        <thead>
          <tr>
            <th v-for="col in columns" :key="col.key">{{ col.label }}</th>
            <th v-if="$slots['row-actions']" class="w-1">Ações</th>
          </tr>
        </thead>
        <tbody>
          <template v-if="loading">
            <tr v-for="i in 5" :key="`loading-${i}`">
              <td :colspan="columns.length + ($slots['row-actions'] ? 1 : 0)" class="stack-full">
                <div class="placeholder placeholder-xs col-12" />
              </td>
            </tr>
          </template>
          <template v-else-if="rows.length">
            <tr v-for="row in rows" :key="String(row.id ?? JSON.stringify(row))">
              <td v-for="col in columns" :key="col.key" :data-label="col.label">
                <span v-if="col.format === 'badge'" :class="badgeClass(cellText(row, col))">
                  {{ cellText(row, col) }}
                </span>
                <span v-else-if="col.format === 'money'" class="fw-semibold">
                  {{ cellText(row, col) }}
                </span>
                <span v-else>{{ cellText(row, col) }}</span>
              </td>
              <td v-if="$slots['row-actions']" data-label="Ações">
                <div class="btn-list flex-nowrap">
                  <slot name="row-actions" :row="row" />
                </div>
              </td>
            </tr>
          </template>
          <tr v-else>
            <td :colspan="columns.length + ($slots['row-actions'] ? 1 : 0)" class="stack-full">
              <EmptyState :title="emptyTitle" :description="emptyDescription" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-if="total > perPage" class="card-footer d-flex align-items-center justify-content-between flex-wrap gap-2">
      <p class="m-0 text-secondary">
        {{ total }} registro{{ total === 1 ? '' : 's' }} · Página {{ page }} de {{ totalPages }}
      </p>
      <div class="btn-list">
        <button class="btn btn-outline" :disabled="page <= 1" @click="emit('page-change', page - 1)">
          <IconChevronLeft />
          Anterior
        </button>
        <button class="btn btn-outline" :disabled="page >= totalPages" @click="emit('page-change', page + 1)">
          Próxima
          <IconChevronRight />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* No celular a tabela vira cartões empilhados (rótulo: valor por linha) em
 * vez de rolar para o lado escondendo a coluna de ações. */
@media (max-width: 767px) {
  .table-responsive {
    overflow: visible;
  }
  .table thead {
    display: none;
  }
  .table,
  .table tbody,
  .table tr,
  .table td {
    display: block;
    width: 100%;
  }
  .table tbody tr {
    padding: 0.5rem 0;
    border-bottom: 1px solid var(--tblr-border-color);
  }
  .table tbody tr:last-child {
    border-bottom: none;
  }
  .table td {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.35rem 1rem;
    border: none !important;
  }
  .table td::before {
    flex-shrink: 0;
    font-weight: 600;
    color: var(--tblr-muted);
    content: attr(data-label);
  }
  .table td.stack-full {
    display: block;
  }
  .table td.stack-full::before {
    content: none;
  }
}
</style>
