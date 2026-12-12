<script setup lang="ts">
import { IconArrowRight, IconBuilding, IconEye, IconEyeOff, IconLock, IconMail, IconUser } from '@tabler/icons-vue'
import { computed, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { setupInputSchema } from '@crm/shared'
import FormStepper from '@/components/forms/FormStepper.vue'
import AuthShell from '@/components/layout/AuthShell.vue'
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
const showPassword = ref(false)
const showPasswordConfirm = ref(false)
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
  <AuthShell
    title="Primeiro acesso"
    subtitle="Crie a primeira imobiliária e o administrador em dois passos."
  >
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
        <div class="input-icon">
          <span class="input-icon-addon"><IconBuilding /></span>
          <input
            id="tenantName"
            v-model="form.tenantName"
            class="form-control"
            :class="{ 'is-invalid': errors.tenantName }"
            placeholder="Ex.: Imobiliária Central"
          />
        </div>
        <div v-if="errors.tenantName" class="invalid-feedback d-block">
          {{ errors.tenantName }}
        </div>
      </div>

      <div v-show="current === 1">
        <div class="mb-3">
          <label class="form-label" for="adminName">Seu nome</label>
          <div class="input-icon">
            <span class="input-icon-addon"><IconUser /></span>
            <input
              id="adminName"
              v-model="form.adminName"
              class="form-control"
              :class="{ 'is-invalid': errors.adminName }"
              autocomplete="name"
              placeholder="Ex.: Jorge Miguel"
            />
          </div>
          <div v-if="errors.adminName" class="invalid-feedback d-block">
            {{ errors.adminName }}
          </div>
        </div>
        <div class="mb-3">
          <label class="form-label" for="adminEmail">E-mail</label>
          <div class="input-icon">
            <span class="input-icon-addon"><IconMail /></span>
            <input
              id="adminEmail"
              v-model="form.adminEmail"
              type="email"
              class="form-control"
              :class="{ 'is-invalid': errors.adminEmail }"
              autocomplete="username"
              placeholder="voce@imobiliaria.com.br"
            />
          </div>
          <div v-if="errors.adminEmail" class="invalid-feedback d-block">
            {{ errors.adminEmail }}
          </div>
        </div>
        <div class="mb-3">
          <label class="form-label" for="password">Senha</label>
          <div class="input-icon position-relative">
            <span class="input-icon-addon"><IconLock /></span>
            <input
              id="password"
              v-model="form.password"
              :type="showPassword ? 'text' : 'password'"
              class="form-control pe-5"
              :class="{ 'is-invalid': errors.password }"
              autocomplete="new-password"
              placeholder="Crie uma senha"
            />
            <button
              type="button"
              class="password-toggle"
              :aria-label="showPassword ? 'Ocultar senha' : 'Mostrar senha'"
              @click="showPassword = !showPassword"
            >
              <IconEyeOff v-if="showPassword" />
              <IconEye v-else />
            </button>
          </div>
          <div v-if="errors.password" class="invalid-feedback d-block">
            {{ errors.password }}
          </div>
          <div v-else class="form-hint">Mínimo 8 caracteres.</div>
        </div>
        <div class="mb-3">
          <label class="form-label" for="passwordConfirm">Confirmar senha</label>
          <div class="input-icon position-relative">
            <span class="input-icon-addon"><IconLock /></span>
            <input
              id="passwordConfirm"
              v-model="form.passwordConfirm"
              :type="showPasswordConfirm ? 'text' : 'password'"
              class="form-control pe-5"
              :class="{ 'is-invalid': errors.passwordConfirm }"
              autocomplete="new-password"
              placeholder="Repita a senha"
            />
            <button
              type="button"
              class="password-toggle"
              :aria-label="showPasswordConfirm ? 'Ocultar senha' : 'Mostrar senha'"
              @click="showPasswordConfirm = !showPasswordConfirm"
            >
              <IconEyeOff v-if="showPasswordConfirm" />
              <IconEye v-else />
            </button>
          </div>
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
          <span v-if="saving" class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
          {{ isLast ? (saving ? 'Criando...' : 'Criar imobiliária') : 'Avançar' }}
          <IconArrowRight v-if="!saving" class="ms-1" />
        </button>
      </div>
    </form>

    <p class="text-center text-secondary mt-4 mb-0">
      Já tem conta? <RouterLink to="/login">Entrar</RouterLink>
    </p>
  </AuthShell>
</template>
