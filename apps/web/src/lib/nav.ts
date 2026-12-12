import {
  IconBuilding,
  IconCreditCard,
  IconDashboard,
  IconLayoutGrid,
  IconListDetails,
  IconSettings,
  IconShieldCheck,
  IconUsers,
} from '@tabler/icons-vue'
import type { Component } from 'vue'
import type { UserRole } from '@crm/shared'

export interface NavItem {
  route: string
  label: string
  icon: Component
  roles: UserRole[]
}
export interface NavSection {
  title: string
  icon: Component
  items: NavItem[]
}

const ALL: UserRole[] = ['platform_admin', 'admin', 'corretor', 'assistente']
const ADMINS: UserRole[] = ['platform_admin', 'admin']
const PLATFORM: UserRole[] = ['platform_admin']

// Estrutura inicial: módulos do CRM (imóveis, leads, funil...) entram aqui
// depois, cada um com rota, menu, lista no servidor e formulário.
export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Principal',
    icon: IconLayoutGrid,
    items: [
      { route: 'dashboard', label: 'Painel', icon: IconDashboard, roles: ALL },
      { route: 'users', label: 'Usuários', icon: IconUsers, roles: ADMINS },
    ],
  },
  {
    title: 'Administração',
    icon: IconShieldCheck,
    items: [
      { route: 'tenants', label: 'Imobiliárias', icon: IconBuilding, roles: PLATFORM },
      { route: 'plans', label: 'Planos', icon: IconCreditCard, roles: PLATFORM },
      { route: 'audit-logs', label: 'Auditoria', icon: IconListDetails, roles: ADMINS },
    ],
  },
  {
    title: 'Sistema',
    icon: IconSettings,
    items: [
      { route: 'settings', label: 'Configurações', icon: IconSettings, roles: ALL },
    ],
  },
]
