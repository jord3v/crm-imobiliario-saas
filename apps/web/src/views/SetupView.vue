<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { setupInputSchema } from '@crm/shared'
import FormStepper from '@/components/forms/FormStepper.vue'
import {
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
const router = useRouter()
const form = reactive({
  tenantName: '',
  adminName: '',
  adminEmail: '',
  password: '',
  passwordConfirm: '',
})
const errors = createFieldErrors()
watchFieldErrors(errors, form, { password: ['passwordConfirm'] })
const formError = ref<string | null>(null)
const current = ref(0)
const maxReached = ref(0)
const saving = ref(false)
const steps = [
  { id: 'tenant', title: 'A imobiliária' },
  { id: 'admin', title: 'Administrador' },
]
const stepFields = [['tenantName'], ['adminName', 'adminEmail', 'password', 'passwordConfirm']]
const stepSchemas = [
  setupInputSchema.pick({ tenantName: true }),
  setupInputSchema.pick({ adminName: true, adminEmail: true, password: true }),
]
const isLast = computed(() => current.value === steps.length - 1)

function validateStep(index: number): boolean {
  formError.value = null
  clearFieldErrors(errors, stepFields[index])
  try {
    const result = stepSchemas[index].safeParse(form)
    let ok = result.success
    if (!result.success) {
      const first = applyIssues(errors, result.error.issues, new Set(stepFields[index]))
      if (first) focusFirstInvalid(first)
      else {
        formError.value = 'Não foi possível validar esta etapa. Verifique os valores.'
        scrollToFormError()
      }
    }
    if (index === 1 && form.password && form.password !== form.passwordConfirm) {
      errors.passwordConfirm = 'As senhas não conferem.'
      focusFirstInvalid('passwordConfirm')
      ok = false
    }
    return ok
  } catch {
    formError.value = 'Não foi possível validar esta etapa. Verifique os valores.'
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
  saving.value = true
  try {
    await auth.setup({
      tenantName: form.tenantName,
      adminName: form.adminName,
      adminEmail: form.adminEmail,
      password: form.password,
    })
    toast.success('Imobiliária criada. Entre com seu e-mail e senha.')
    await router.push('/login')
  } catch (e) {
    formError.value = e instanceof Error ? e.message : 'Falha ao criar a conta.'
    scrollToFormError()
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="container container-tight py-5">
    <div class="text-center mb-4">
      <h1 class="h2">Primeiro acesso</h1>
      <p class="text-secondary">Crie a primeira imobiliária e o administrador</p>
    </div>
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

        <form class="mt-3" @submit.prevent="isLast ? save() : next()">
          <div v-show="current === 0" class="mb-3">
            <label class="form-label" for="tenantName">Nome da imobiliária</label>
            <input
              id="tenantName"
              v-model="form.tenantName"
              class="form-control"
              :class="{ 'is-invalid': errors.tenantName }"
              placeholder="Ex.: Imobiliária Central"
            />
            <div v-if="errors.tenantName" class="invalid-feedback d-block">
              {{ errors.tenantName }}
            </div>
          </div>

          <div v-show="current === 1">
            <div class="mb-3">
              <label class="form-label" for="adminName">Seu nome</label>
              <input
                id="adminName"
                v-model="form.adminName"
                class="form-control"
                :class="{ 'is-invalid': errors.adminName }"
                autocomplete="name"
              />
              <div v-if="errors.adminName" class="invalid-feedback d-block">
                {{ errors.adminName }}
              </div>
            </div>
            <div class="mb-3">
              <label class="form-label" for="adminEmail">E-mail</label>
              <input
                id="adminEmail"
                v-model="form.adminEmail"
                type="email"
                class="form-control"
                :class="{ 'is-invalid': errors.adminEmail }"
                autocomplete="username"
              />
              <div v-if="errors.adminEmail" class="invalid-feedback d-block">
                {{ errors.adminEmail }}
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
              <div v-else class="form-hint">Mínimo 8 caracteres.</div>
            </div>
            <div class="mb-3">
              <label class="form-label" for="passwordConfirm">Confirmar senha</label>
              <input
                id="passwordConfirm"
                v-model="form.passwordConfirm"
                type="password"
                class="form-control"
                :class="{ 'is-invalid': errors.passwordConfirm }"
                autocomplete="new-password"
              />
              <div v-if="errors.passwordConfirm" class="invalid-feedback d-block">
                {{ errors.passwordConfirm }}
              </div>
            </div>
          </div>

          <div class="form-actions">
            <button
              v-if="current > 0"
              type="button"
              class="btn btn-outline"
              @click="current--"
            >
              Voltar
            </button>
            <button type="submit" class="btn btn-primary ms-auto" :disabled="saving">
              {{ isLast ? (saving ? 'Criando...' : 'Criar imobiliária') : 'Avançar' }}
            </button>
          </div>
        </form>
      </div>
    </div>
    <p class="text-center text-secondary mt-3">
      Já tem conta? <RouterLink to="/login">Entrar</RouterLink>
    </p>
  </div>
</template>
