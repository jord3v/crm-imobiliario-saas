<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { planInputSchema, type Plan } from '@crm/shared'
import OptionCard from '@/components/OptionCard.vue'
import FormStepper from '@/components/forms/FormStepper.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import { api } from '@/lib/api'
import {
  VALIDATION_FALLBACK_MESSAGE,
  applyIssues,
  clearFieldErrors,
  createFieldErrors,
  centsToReais,
  focusFirstInvalid,
  moneyToCents,
  scrollToFormError,
  watchFieldErrors,
} from '@/lib/form'
import { useToastStore } from '@/stores/toast'

const toast = useToastStore()
const route = useRoute()
const router = useRouter()
const editingId = computed(() => (route.params.id as string | undefined) ?? null)
// Campos numéricos podem virar number no v-model: sempre converter antes
// de validar (nunca chamar trim em number).
const form = reactive({
  name: '',
  slug: '',
  maxUsers: '' as string | number,
  price: '' as string | number,
  active: 'true',
})
const errors = createFieldErrors()
watchFieldErrors(errors, form)
const formError = ref<string | null>(null)
const loading = ref(false)
const saving = ref(false)
const current = ref(0)
const maxReached = ref(0)
const steps = [
  { id: 'dados', title: 'Dados' },
  { id: 'limites', title: 'Limites e preço' },
]
const stepFields = [
  ['name', 'slug'],
  ['maxUsers', 'priceCents', 'active'],
]
const isLast = computed(() => current.value === steps.length - 1)

function payload() {
  const maxUsers =
    form.maxUsers === '' || form.maxUsers === null
      ? null
      : Number(String(form.maxUsers).replace(',', '.'))
  return {
    name: form.name.trim(),
    slug: form.slug.trim(),
    maxUsers,
    priceCents: moneyToCents(form.price) ?? 0,
    active: form.active === 'true',
  }
}

function validateStep(index: number): boolean {
  formError.value = null
  clearFieldErrors(errors, stepFields[index])
  try {
    const schema =
      index === 0
        ? planInputSchema.pick({ name: true, slug: true })
        : planInputSchema.pick({ maxUsers: true, priceCents: true, active: true })
    const result = schema.safeParse(payload())
    if (!result.success) {
      const first = applyIssues(
        errors,
        result.error.issues,
        new Set(stepFields[index]),
        { priceCents: 'price' },
      )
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
  const full = planInputSchema.safeParse(payload())
  if (!full.success) {
    const first = applyIssues(errors, full.error.issues, undefined, {
      priceCents: 'price',
    })
    if (first) {
      current.value = Math.max(
        0,
        stepFields.findIndex((fields) => fields.includes(first === 'price' ? 'priceCents' : first)),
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
      await api.patch(`/api/plans/${editingId.value}`, full.data)
      toast.success('Plano atualizado.')
    } else {
      await api.post('/api/plans', full.data)
      toast.success('Plano criado.')
    }
    await router.push('/plans')
  } catch (e) {
    formError.value = e instanceof Error ? e.message : 'Falha ao salvar o plano.'
    scrollToFormError()
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  if (!editingId.value) return
  loading.value = true
  try {
    const plan = await api.get<Plan>(`/api/plans/${editingId.value}`)
    form.name = plan.name
    form.slug = plan.slug
    form.maxUsers = plan.maxUsers ?? ''
    form.price = centsToReais(plan.priceCents)
    form.active = plan.active ? 'true' : 'false'
    maxReached.value = steps.length - 1
  } catch (e) {
    formError.value = e instanceof Error ? e.message : 'Falha ao carregar o plano.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <PageHeader
    :title="editingId ? 'Editar plano' : 'Novo plano'"
    subtitle="Limite de usuários e preço mensal"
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
        <div v-show="current === 0">
          <div class="mb-3">
            <label class="form-label" for="name">Nome do plano</label>
            <input
              id="name"
              v-model="form.name"
              class="form-control"
              :class="{ 'is-invalid': errors.name }"
              placeholder="Ex.: Essencial"
            />
            <div v-if="errors.name" class="invalid-feedback d-block">{{ errors.name }}</div>
          </div>
          <div class="mb-3">
            <label class="form-label" for="slug">Slug</label>
            <input
              id="slug"
              v-model="form.slug"
              class="form-control"
              :class="{ 'is-invalid': errors.slug }"
              placeholder="ex.: essencial"
            />
            <div v-if="errors.slug" class="invalid-feedback d-block">{{ errors.slug }}</div>
            <div v-else class="form-hint">Letras minúsculas, números e hífens.</div>
          </div>
        </div>

        <div v-show="current === 1">
          <div class="mb-3">
            <label class="form-label" for="maxUsers">Máximo de usuários</label>
            <input
              id="maxUsers"
              v-model="form.maxUsers"
              type="number"
              min="1"
              inputmode="numeric"
              class="form-control"
              :class="{ 'is-invalid': errors.maxUsers }"
              placeholder="Vazio = ilimitado"
            />
            <div v-if="errors.maxUsers" class="invalid-feedback d-block">
              {{ errors.maxUsers }}
            </div>
            <div v-else class="form-hint">Deixe vazio para usuários ilimitados.</div>
          </div>
          <div class="mb-3">
            <label class="form-label" for="price">Preço mensal (R$)</label>
            <input
              id="price"
              v-model="form.price"
              type="number"
              min="0"
              step="0.01"
              inputmode="decimal"
              class="form-control"
              :class="{ 'is-invalid': errors.price }"
              placeholder="49,90"
            />
            <div v-if="errors.price" class="invalid-feedback d-block">
              {{ errors.price }}
            </div>
          </div>
          <div class="mb-3" data-field="active" tabindex="-1">
            <span class="form-label">Situação</span>
            <div class="d-grid gap-2">
              <OptionCard v-model="form.active" value="true" title="Ativo" />
              <OptionCard v-model="form.active" value="false" title="Inativo" />
            </div>
          </div>
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-outline" @click="router.push('/plans')">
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
                    ? 'Salvar plano'
                    : 'Criar plano'
                : 'Avançar'
            }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
