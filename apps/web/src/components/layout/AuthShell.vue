// Casca das telas públicas (login e primeiro acesso): painel de marca
// azul-marinho à esquerda e formulário limpo à direita. No celular o
// painel vira um cabeçalho compacto no topo.
<script setup lang="ts">
import { IconBuildingSkyscraper, IconChartBar, IconShieldCheck, IconUsers } from '@tabler/icons-vue'
import BrandMark from '@/components/BrandMark.vue'

defineProps<{
  title: string
  subtitle: string
}>()

const features = [
  {
    icon: IconBuildingSkyscraper,
    title: 'Sua imobiliária organizada',
    text: 'Imóveis, clientes e equipe em um só lugar, sem planilha solta.',
  },
  {
    icon: IconUsers,
    title: 'Equipe com papéis claros',
    text: 'Administrador, corretor e assistente, cada um com o seu acesso.',
  },
  {
    icon: IconShieldCheck,
    title: 'Dados isolados por imobiliária',
    text: 'Cada empresa enxerga somente os próprios registros.',
  },
]
</script>


<template>
  <div class="auth-shell">
    <section class="auth-brand">
      <div class="auth-brand-inner">
        <div class="brand-row">
          <BrandMark large tagline="Gestão imobiliária" />
        </div>
        <div>
          <h1 class="auth-headline">A imobiliária inteira, em um painel só.</h1>
          <p class="auth-subheadline mt-2">
            Controle usuários, planos e a operação da sua imobiliária com a
            clareza de um produto feito para o dia a dia do corretor.
          </p>
        </div>
        <ul class="auth-features">
          <li v-for="feature in features" :key="feature.title" class="auth-feature">
            <span class="auth-feature-icon"><component :is="feature.icon" /></span>
            <span>
              <strong>{{ feature.title }}</strong>
              <span>{{ feature.text }}</span>
            </span>
          </li>
        </ul>
        <p class="d-none d-lg-flex align-items-center gap-2 mb-0" style="color: rgb(219 231 245 / 0.6); font-size: 0.8125rem">
          <IconChartBar style="width: 1rem; height: 1rem" />
          Feito para imobiliárias que querem crescer sem perder o controle.
        </p>
      </div>
    </section>

    <main class="auth-panel">
      <div class="auth-form-wrap">
        <h2 class="auth-title">{{ title }}</h2>
        <p class="auth-subtitle">{{ subtitle }}</p>
        <slot />
      </div>
    </main>
  </div>
</template>
