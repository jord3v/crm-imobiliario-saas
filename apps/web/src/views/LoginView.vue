<script setup lang="ts">
import { IconArrowRight, IconChevronRight, IconEye, IconEyeOff, IconLock, IconMail } from '@tabler/icons-vue'
import { reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { loginInputSchema, type LoginTenant } from '@crm/shared'
import { ApiError } from '@/lib/api'
import {
  applyIssues,
  clearFieldErrors,
  createFieldErrors,
  focusFirstInvalid,
  watchFieldErrors,
} from '@/lib/form'
import AuthShell from '@/components/layout/AuthShell.vue'
import { initials } from '@/lib/format'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

const auth = useAuthStore()
const toast = useToastStore()
const router = useRouter()
const form = reactive({ email: '', password: '' })
const errors = createFieldErrors()
watchFieldErrors(errors, form)
const formError = ref<string | null>(null)
const choices = ref<LoginTenant[]>([])
const saving = ref(false)
const showPassword = ref(false)

async function submit(tenantSlug?: string) {
  formError.value = null
  clearFieldErrors(errors)
  const parsed = loginInputSchema.safeParse({ ...form, tenantSlug })
  if (!parsed.success) {
    const first = applyIssues(errors, parsed.error.issues)
    if (first) focusFirstInvalid(first)
    else formError.value = 'Verifique os campos e tente novamente.'
    return
  }
  saving.value = true
  try {
    await auth.login(parsed.data)
    toast.success('Bem-vindo!')
    await router.push('/')
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) {
      const data = e.data as { tenants?: LoginTenant[] } | undefined
      choices.value = data?.tenants ?? []
      if (!choices.value.length) formError.value = e.message
    } else {
      formError.value = e instanceof Error ? e.message : 'Falha ao entrar.'
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AuthShell title="Bem-vindo de volta" subtitle="Entre com seu e-mail e senha para continuar.">
    <div v-if="formError" class="alert alert-danger" role="alert">{{ formError }}</div>

    <template v-if="choices.length">
      <h3 class="h4 mb-1">Em qual imobiliária você quer entrar?</h3>
      <p class="text-secondary mb-3">Seu e-mail está cadastrado em mais de uma imobiliária.</p>
      <div class="d-grid gap-2">
        <button
          v-for="choice in choices"
          :key="choice.slug"
          type="button"
          class="tenant-choice"
          :disabled="saving"
          @click="submit(choice.slug)"
        >
          <span class="avatar-initials" aria-hidden="true">{{ initials(choice.name) }}</span>
          <span class="text-truncate">{{ choice.name }}</span>
          <IconChevronRight class="tenant-choice-chevron" />
        </button>
      </div>
      <button type="button" class="btn btn-link mt-2 px-0" @click="choices = []">
        Voltar
      </button>
    </template>

    <form v-else @submit.prevent="submit()">
      <div class="mb-3">
        <label class="form-label" for="email">E-mail</label>
        <div class="input-icon">
          <span class="input-icon-addon"><IconMail /></span>
          <input
            id="email"
            v-model="form.email"
            type="email"
            class="form-control"
            :class="{ 'is-invalid': errors.email }"
            autocomplete="username"
            placeholder="voce@imobiliaria.com.br"
          />
        </div>
        <div v-if="errors.email" class="invalid-feedback d-block">{{ errors.email }}</div>
      </div>
      <div class="mb-4">
        <label class="form-label" for="password">Senha</label>
        <div class="input-icon position-relative">
          <span class="input-icon-addon"><IconLock /></span>
          <input
            id="password"
            v-model="form.password"
            :type="showPassword ? 'text' : 'password'"
            class="form-control pe-5"
            :class="{ 'is-invalid': errors.password }"
            autocomplete="current-password"
            placeholder="Sua senha"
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
      </div>
      <button type="submit" class="btn btn-primary auth-submit" :disabled="saving">
        <span v-if="saving" class="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
        {{ saving ? 'Entrando...' : 'Entrar' }}
        <IconArrowRight v-if="!saving" />
      </button>
    </form>

    <p class="text-center text-secondary mt-4 mb-0">
      Primeira vez? <RouterLink to="/setup">Criar a primeira imobiliária</RouterLink>
    </p>
  </AuthShell>
</template>
