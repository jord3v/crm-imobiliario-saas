<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  TENANT_STATUSES,
  TENANT_STATUS_LABEL,
  tenantInputSchema,
  type Plan,
  type Tenant,
  type TenantStatus,
} from '@crm/shared'
import OptionCard from '@/components/OptionCard.vue'
import FormStepper from '@/components/forms/FormStepper.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import { api } from '@/lib/api'
import {
  VALIDATION_FALLBACK_MESSAGE,
  applyIssues,
  clearFieldErrors,
  createFieldErrors,
  focusFirstInvalid,
  scrollToFormError,
  watchFieldErrors,
} from '@/lib/form'
import { useToastStore } from '@/stores/toast'

const toast = useToastStore()
const route = useRoute()
const router = useRouter()
const editingId = computed(() => (route.params.id as string | undefined) ?? null)
const form = reactive({
  name: '',
  status: 'trial' as TenantStatus,
  planId: '' as string,
})
const errors = createFieldErrors()
watchFieldErrors(errors, form)
const formError = ref<string | null>(null)
const loading = ref(false)
const saving = ref(false)
const current = ref(0)
const maxReached = ref(0)
const plans = ref<Plan[]>([])
const steps = [
  { id: 'dados', title: 'Dados' },
  { id: 'plano', title: 'Plano e situação' },
]
const stepFields = [['name'], ['status', 'planId']]
const isLast = computed(() => current.value === steps.length - 1)

function payload() {
  return {
    name: form.name.trim(),
    status: form.status,
    planId: form.planId || null,
  }
}

function validateStep(index: number): boolean {
  formError.value = null
  clearFieldErrors(errors, stepFields[index])
  try {
    const schema =
      index === 0
        ? tenantInputSchema.pick({ name: true })
        : tenantInputSchema.pick({ status: true, planId: true })
    const result = schema.safeParse(payload())
    if (!result.success) {
      const first = applyIssues(errors, result.error.issues, new Set(stepFields[index]))
      if (first) focusFirstInvalid(first)
      else {
        formError.value = VALIDATION_FALLBACK_MESSAGE
        scrollToFormError()
      }
      return false
    }
    return true
  } catch {
    formError.value = VALIDATION_FALLBACK_MESSAGE
    scrollToFormError()
    return false
  }
}

function next() {
  if (!validateStep(current.value)) return
  current.value++
  maxReached.value = Math.max(maxReached.value, current.value)
}

async function save() {
  if (!validateStep(current.value)) return
  const full = tenantInputSchema.safeParse(payload())
  if (!full.success) {
    const first = applyIssues(errors, full.error.issues)
    if (first) {
      current.value = Math.max(
        0,
        stepFields.findIndex((fields) => fields.includes(first)),
      )
      focusFirstInvalid(first)
    } else {
      formError.value = VALIDATION_FALLBACK_MESSAGE
      scrollToFormError()
    }
    return
  }
  saving.value = true
  try {
    if (editingId.value) {
      await api.patch(`/api/tenants/${editingId.value}`, full.data)
      toast.success('Imobiliária atualizada.')
    } else {
      await api.post('/api/tenants', full.data)
      toast.success('Imobiliária criada.')
    }
    await router.push('/tenants')
  } catch (e) {
    formError.value = e instanceof Error ? e.message : 'Falha ao salvar a imobiliária.'
    scrollToFormError()
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  loading.value = true
  try {
    const result = await api.list<Plan>('/api/plans', { perPage: 100 })
    plans.value = result.data
    if (editingId.value) {
      const tenant = await api.get<Tenant>(`/api/tenants/${editingId.value}`)
      form.name = tenant.name
      form.status = tenant.status
      form.planId = tenant.planId ?? ''
      maxReached.value = steps.length - 1
    }
  } catch (e) {
    formError.value = e instanceof Error ? e.message : 'Falha ao carregar a imobiliária.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <PageHeader
    :title="editingId ? 'Editar imobiliária' : 'Nova imobiliária'"
    subtitle="Cliente da plataforma (tenant)"
  />
  <div class="card">
    <div class="card-body">
      <FormStepper
        :steps="steps"
        :current="current"
        :max-reached="maxReached"
        @go="current = $event"
      />
      <div v-if="formError" class="alert alert-danger mt-3" role="alert">
        {{ formError }}
      </div>
      <p v-if="loading" class="text-secondary mt-3">Carregando...</p>

      <form v-else class="mt-3" @submit.prevent="isLast ? save() : next()">
        <div v-show="current === 0" class="mb-3">
          <label class="form-label" for="name">Nome da imobiliária</label>
          <input
            id="name"
            v-model="form.name"
            class="form-control"
            :class="{ 'is-invalid': errors.name }"
            placeholder="Ex.: Imobiliária Central"
          />
          <div v-if="errors.name" class="invalid-feedback d-block">{{ errors.name }}</div>
        </div>

        <div v-show="current === 1">
          <div class="mb-3">
            <label class="form-label" for="planId">Plano</label>
            <select
              id="planId"
              v-model="form.planId"
              class="form-select"
              :class="{ 'is-invalid': errors.planId }"
            >
              <option value="">Sem plano (sem limite de usuários)</option>
              <option v-for="plan in plans" :key="plan.id" :value="plan.id">
                {{ plan.name }}
                {{ plan.maxUsers === null ? '· usuários ilimitados' : `· até ${plan.maxUsers} usuários` }}
              </option>
            </select>
            <div v-if="errors.planId" class="invalid-feedback d-block">
              {{ errors.planId }}
            </div>
            <div v-else-if="!plans.length" class="form-hint">
              Nenhum plano cadastrado ainda.
            </div>
          </div>
          <div class="mb-3" data-field="status" tabindex="-1">
            <span class="form-label">Situação</span>
            <div class="d-grid gap-2">
              <OptionCard
                v-for="status in TENANT_STATUSES"
                :key="status"
                v-model="form.status"
                :value="status"
                :title="TENANT_STATUS_LABEL[status]"
              />
            </div>
            <div v-if="errors.status" class="invalid-feedback d-block">
              {{ errors.status }}
            </div>
          </div>
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-outline" @click="router.push('/tenants')">
            Cancelar
          </button>
          <button
            v-if="current > 0"
            type="button"
            class="btn btn-outline"
            @click="current--"
          >
            Voltar
          </button>
          <button type="submit" class="btn btn-primary ms-auto" :disabled="saving">
            {{
              isLast
                ? saving
                  ? 'Salvando...'
                  : editingId
                    ? 'Salvar imobiliária'
                    : 'Criar imobiliária'
                : 'Avançar'
            }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
