export interface CMS {
  id: number
  name: string
  filename: string
  version?: string
  size?: number
  description?: string
  screenshot1?: string
  screenshot2?: string
  screenshot3?: string
  screenshot4?: string
  screenshot5?: string
  screenshot6?: string
  screenshot7?: string
  screenshot8?: string
  screenshot9?: string
  screenshot10?: string
  screenshots?: string[] // Array com todos os screenshots
  file_path: string
  config_path: string
  config_content: string
  run_composer_install: boolean
  is_active: boolean
  is_default?: boolean
  allowed_plans?: number[]
  created_at: Date
  updated_at: Date
}

export interface CMSCreateInput {
  name: string
  filename: string
  version?: string
  size?: number
  description?: string
  is_active?: boolean
  is_default?: boolean
  screenshot1?: string
  screenshot2?: string
  screenshot3?: string
  screenshot4?: string
  screenshot5?: string
  screenshot6?: string
  screenshot7?: string
  screenshot8?: string
  screenshot9?: string
  screenshot10?: string
  file_path: string
  config_path: string
  config_content: string
  run_composer_install?: boolean
  allowed_plans?: number[]
}

export interface CMSUpdateInput {
  name?: string
  filename?: string
  version?: string
  size?: number
  description?: string
  is_active?: boolean
  is_default?: boolean
  screenshot1?: string
  screenshot2?: string
  screenshot3?: string
  screenshot4?: string
  screenshot5?: string
  screenshot6?: string
  screenshot7?: string
  screenshot8?: string
  screenshot9?: string
  screenshot10?: string
  file_path?: string
  config_path?: string
  config_content?: string
  run_composer_install?: boolean
  allowed_plans?: number[]
}
