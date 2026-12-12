export type ColumnFormat = 'text' | 'money' | 'date' | 'datetime' | 'bool' | 'badge'

export interface TableColumn {
  key: string
  label: string
  format?: ColumnFormat
  badgeMap?: Record<string, string>
}
