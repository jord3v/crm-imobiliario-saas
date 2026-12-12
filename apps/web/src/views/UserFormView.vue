<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  USER_ROLES,
  USER_ROLE_LABEL,
  userInputSchema,
  type Tenant,
  type UserPublic,
  type UserRole,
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
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

const auth = useAuthStore()
const toast = useToastStore()
const route = useRoute()
const router = useRouter()
const editingId = computed(() => (route.params.id as string | undefined) ?? null)
const form = reactive({
  name: '',
  email: '',
  role: 'corretor' as UserRole,
  tenantId: '' as string,
  password: '',
  active: 'true',
})
const errors = createFieldErrors()
watchFieldErrors(errors, form)
const formError = ref<string | null>(null)
const loading = ref(false)
const saving = ref(false)
const current = ref(0)
const maxReached = ref(0)
const tenants = ref<Tenant[]>([])
const steps = [
  { id: 'dados', title: 'Dados' },
  { id: 'acesso', title: 'Acesso e perfil' },
]
const stepFields = [
  ['name', 'email'],
  ['role', 'tenantId', 'password', 'active'],
]
const isLast = computed(() => current.value === steps.length - 1)
const roleOptions = computed(() =>
  USER_ROLES.filter((role) => auth.isPlatformAdmin || role !== 'platform_admin'),
)

function payload() {
  return {
    name: form.name.trim(),
    email: form.email.trim(),
    role: form.role,
    tenantId: form.tenantId || undefined,
    password: form.password || undefined,
    active: form.active === 'true',
  }
}

function validateStep(index: number): boolean {
  formError.value = null
  clearFieldErrors(errors, stepFields[index])
  try {
    const schema =
      index === 0
        ? userInputSchema.pick({ name: true, email: true })
        : userInputSchema.pick({ role: true, tenantId: true, password: true, active: true })
    const result = schema.safeParse(payload())
    let ok = result.success
    if (!result.success) {
      const first = applyIssues(errors, result.error.issues, new Set(stepFields[index]))
      if (first) focusFirstInvalid(first)
      else {
        formError.value = VALIDATION_FALLBACK_MESSAGE
        scrollToFormError()
      }
    }
    if (index === 1 && !editingId.value && !form.password) {
      errors.password = 'Informe a senha do novo usuário (mínimo 8 caracteres)'
      focusFirstInvalid('password')
      ok = false
    }
    if (
      index === 1 &&
      auth.isPlatformAdmin &&
      form.role !== 'platform_admin' &&
      !form.tenantId
    ) {
      errors.tenantId = 'Selecione a imobiliária do usuário'
      focusFirstInvalid('tenantId')
      ok = false
    }
    return ok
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
  const full = userInputSchema.safeParse(payload())
  if (!full.success) {
    const first = applyIssues(errors, full.error.issues)
    if (first) {
      current.value = stepFields.findIndex((fields) => fields.includes(first))
      if (current.value < 0) current.value = 0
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
      await api.patch(`/api/users/${editingId.value}`, full.data)
      toast.success('Usuário atualizado.')
    } else {
      await api.post('/api/users', full.data)
      toast.success('Usuário criado.')
    }
    await router.push('/users')
  } catch (e) {
    formError.value = e instanceof Error ? e.message : 'Falha ao salvar o usuário.'
    scrollToFormError()
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  loading.value = true
  try {
    if (auth.isPlatformAdmin) {
      const result = await api.list<Tenant>('/api/tenants', { perPage: 100 })
      tenants.value = result.data
    }
    if (editingId.value) {
      const user = await api.get<UserPublic>(`/api/users/${editingId.value}`)
      form.name = user.name
      form.email = user.email
      form.role = user.role
      form.tenantId = user.tenantId ?? ''
      form.active = user.active ? 'true' : 'false'
      maxReached.value = steps.length - 1
    }
  } catch (e) {
    formError.value = e instanceof Error ? e.message : 'Falha ao carregar o usuário.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <PageHeader
    :title="editingId ? 'Editar usuário' : 'Novo usuário'"
    subtitle="Dados, perfil de acesso e imobiliária"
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
            <label class="form-label" for="name">Nome</label>
            <input
              id="name"
              v-model="form.name"
              class="form-control"
              :class="{ 'is-invalid': errors.name }"
              autocomplete="name"
            />
            <div v-if="errors.name" class="invalid-feedback d-block">{{ errors.name }}</div>
          </div>
          <div class="mb-3">
            <label class="form-label" for="email">E-mail</label>
            <input
              id="email"
              v-model="form.email"
              type="email"
              class="form-control"
              :class="{ 'is-invalid': errors.email }"
              autocomplete="off"
            />
            <div v-if="errors.email" class="invalid-feedback d-block">
              {{ errors.email }}
            </div>
          </div>
        </div>

        <div v-show="current === 1">
          <div class="mb-3" data-field="role" tabindex="-1">
            <span class="form-label">Perfil</span>
            <div class="d-grid gap-2">
              <OptionCard
                v-for="role in roleOptions"
                :key="role"
                v-model="form.role"
                :value="role"
                :title="USER_ROLE_LABEL[role]"
              />
            </div>
            <div v-if="errors.role" class="invalid-feedback d-block">{{ errors.role }}</div>
          </div>

          <div v-if="auth.isPlatformAdmin" class="mb-3">
            <label class="form-label" for="tenantId">Imobiliária</label>
            <select
              id="tenantId"
              v-model="form.tenantId"
              class="form-select"
              :class="{ 'is-invalid': errors.tenantId }"
            >
              <option value="">Selecione a imobiliária</option>
              <option v-for="tenant in tenants" :key="tenant.id" :value="tenant.id">
                {{ tenant.name }}
              </option>
            </select>
            <div v-if="errors.tenantId" class="invalid-feedback d-block">
              {{ errors.tenantId }}
            </div>
            <div v-else-if="!tenants.length" class="form-hint">
              Nenhuma imobiliária cadastrada ainda.
            </div>
          </div>

          <div class="mb-3">
            <label class="form-label" for="password">Senha</label>
            <input
              id="password"
              v-model="form.password"
              type="password"
              class="form-control"
              :class="{ 'is-invalid': errors.password }"
              autocomplete="new-password"
            />
            <div v-if="errors.password" class="invalid-feedback d-block">
              {{ errors.password }}
            </div>
            <div v-else class="form-hint">
              {{ editingId ? 'Em branco mantém a senha atual.' : 'Mínimo 8 caracteres.' }}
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
          <button type="button" class="btn btn-outline" @click="router.push('/users')">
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
                    ? 'Salvar usuário'
                    : 'Criar usuário'
                : 'Avançar'
            }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
