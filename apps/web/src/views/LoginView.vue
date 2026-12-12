<script setup lang="ts">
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
  <div class="container container-tight py-5">
    <div class="text-center mb-4">
      <h1 class="h2">CRM Imobiliário</h1>
      <p class="text-secondary">Entre com seu e-mail e senha</p>
    </div>
    <div class="card card-md">
      <div class="card-body">
        <div v-if="formError" class="alert alert-danger" role="alert">{{ formError }}</div>

        <template v-if="choices.length">
          <h2 class="h3">Em qual imobiliária você quer entrar?</h2>
          <div class="d-grid gap-2">
            <button
              v-for="choice in choices"
              :key="choice.slug"
              type="button"
              class="btn btn-outline text-start"
              :disabled="saving"
              @click="submit(choice.slug)"
            >
              {{ choice.name }}
            </button>
          </div>
          <button type="button" class="btn btn-link mt-2" @click="choices = []">
            Voltar
          </button>
        </template>

        <form v-else @submit.prevent="submit()">
          <div class="mb-3">
            <label class="form-label" for="email">E-mail</label>
            <input
              id="email"
              v-model="form.email"
              type="email"
              class="form-control"
              :class="{ 'is-invalid': errors.email }"
              autocomplete="username"
              placeholder="voce@imobiliaria.com.br"
            />
            <div v-if="errors.email" class="invalid-feedback d-block">{{ errors.email }}</div>
          </div>
          <div class="mb-3">
            <label class="form-label" for="password">Senha</label>
            <input
              id="password"
              v-model="form.password"
              type="password"
              class="form-control"
              :class="{ 'is-invalid': errors.password }"
              autocomplete="current-password"
            />
            <div v-if="errors.password" class="invalid-feedback d-block">
              {{ errors.password }}
            </div>
          </div>
          <button type="submit" class="btn btn-primary w-100" :disabled="saving">
            {{ saving ? 'Entrando...' : 'Entrar' }}
          </button>
        </form>
      </div>
    </div>
    <p class="text-center text-secondary mt-3">
      Primeira vez? <RouterLink to="/setup">Criar a primeira imobiliária</RouterLink>
    </p>
  </div>
</template>
