// Navegação lateral do CRM Imobiliário: seções do lib/nav.ts filtradas pelo papel
// do usuário logado. No mobile abre como gaveta sobre o conteúdo.
// Cada seção é um dropdown recolhível: o título é o botão que abre/fecha;
// a seção da rota atual abre sozinha ao navegar. O item ativo é calculado
// pelo caminho da rota atual (não pelo RouterLink): formulários como
// /members/new ou /finance/transactions/new são rotas próprias, então o
// link do menu ficaria sem destaque.
<script setup lang="ts">
import { IconChevronDown } from '@tabler/icons-vue'
import { USER_ROLE_LABEL } from '@crm/shared'
import BrandMark from '@/components/BrandMark.vue'
import { initials } from '@/lib/format'
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { NAV_SECTIONS, type NavItem } from '@/lib/nav'
import { useAuthStore } from '@/stores/auth'

defineProps<{ open: boolean }>()
const emit = defineEmits<{ (e: 'close'): void }>()

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const sections = computed(() =>
  NAV_SECTIONS.map((s) => ({
    ...s,
    items: s.items.filter((i) => auth.can(i.roles)),
  })).filter((s) => s.items.length > 0),
)

/** Caminho da rota de um item do menu (ex.: 'members' -> '/members'). */
function itemPath(item: NavItem): string {
  return router.resolve({ name: item.route }).path
}

/** O item corresponde à rota atual (a própria página ou uma sub-rota,
 * ex.: /members/new, /finance/transactions/new, /settings/users). */
function matches(item: NavItem): boolean {
  const path = itemPath(item)
  if (path === '/') return route.path === '/'
  return route.path === path || route.path.startsWith(`${path}/`)
}

/** Rota do item ativo — havendo mais de um correspondente (ex.:
 * 'Configurações' e 'Usuários' em /settings/users/new), vence o caminho
 * mais específico (mais longo). */
const activeRoute = computed(() => {
  let best: NavItem | null = null
  let bestLen = -1
  for (const section of sections.value) {
    for (const item of section.items) {
      if (matches(item) && itemPath(item).length > bestLen) {
        best = item
        bestLen = itemPath(item).length
      }
    }
  }
  return best?.route ?? null
})

/** Seções abertas (dropdowns). Todas começam fechadas — inclusive a da
 * página atual. A seção da rota atual abre sozinha ao NAVEGAR (troca de
 * rota depois do carregamento inicial); abrir uma seção não fecha as
 * outras — cada uma guarda o seu estado enquanto a sessão durar. */
const expanded = ref<Set<string>>(new Set())

function sectionOf(routeName: string | null): string | null {
  if (!routeName) return null
  const found = sections.value.find((s) => s.items.some((i) => i.route === routeName))
  return found?.title ?? null
}

/** Primeira navegação após o carregamento (redirect do login ou
 * link direto): pulada pelo watcher para não abrir nenhuma seção. */
let firstNavigation = true

watch(activeRoute, (current) => {
  // A primeira invocação é a navegação que traz o usuário para dentro
  // do app (redirect do login para / ou carregamento direto de um
  // link): ela é pulada para que TODAS as seções comecem fechadas no
  // primeiro carregamento, inclusive a Principal. Só as trocas de rota
  // seguintes abrem sozinhas a seção da rota atual.
  if (firstNavigation) {
    firstNavigation = false
    return
  }
  const title = sectionOf(current)
  if (title && !expanded.value.has(title)) expanded.value.add(title)
})

function toggleSection(title: string): void {
  if (expanded.value.has(title)) expanded.value.delete(title)
  else expanded.value.add(title)
}
</script>

<template>
  <div v-if="open" class="app-sidebar-backdrop" @click="emit('close')" />
  <aside class="app-sidebar" :class="{ open }">
    <RouterLink class="brand" to="/" @click="emit('close')">
      <BrandMark tagline="Gestão imobiliária" />
    </RouterLink>
    <nav aria-label="Navegação principal">
      <template v-for="section in sections" :key="section.title">
        <button
          type="button"
          class="nav-section-toggle"
          :aria-expanded="expanded.has(section.title)"
          @click="toggleSection(section.title)"
        >
          <component :is="section.icon" class="nav-section-icon" />
          <span class="nav-section-title">{{ section.title }}</span>
          <IconChevronDown
            class="nav-section-chevron"
            :class="{ open: expanded.has(section.title) }"
          />
        </button>
        <div v-show="expanded.has(section.title)" class="nav-items">
          <RouterLink
            v-for="item in section.items"
            :key="item.route"
            class="nav-link"
            :class="{ active: item.route === activeRoute }"
            :to="{ name: item.route }"
            @click="emit('close')"
          >
            <component :is="item.icon" />
            {{ item.label }}
          </RouterLink>
        </div>
      </template>
    </nav>
    <div class="sidebar-footer">
      <div class="sidebar-tenant">
        <span class="avatar-initials" aria-hidden="true">
          {{ initials(auth.tenant?.name ?? auth.user?.name) }}
        </span>
        <span class="min-w-0">
          <span class="sidebar-tenant-name d-block text-truncate">
            {{ auth.tenant?.name ?? 'Plataforma' }}
          </span>
          <span class="sidebar-tenant-role d-block text-truncate">
            {{ auth.user?.name }}
            <template v-if="auth.role"> · {{ USER_ROLE_LABEL[auth.role] }}</template>
          </span>
        </span>
      </div>
    </div>
  </aside>
</template>
