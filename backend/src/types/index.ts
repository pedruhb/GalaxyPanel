// Core types and interfaces for GalaxyPanel

export interface AuthRequest extends Request {
  user?: {
    id: number
    username: string
    role: 'admin' | 'reseller' | 'user'
    resellerId?: number
    email?: string
  }
  body: any
  query: any
  params: any
  ip?: string
  get?: (name: string) => string | undefined
}

export interface Server {
  id: number
  client_email: string
  username: string
  password: string
  is_suspended: boolean
  plan_id: number
  hotel_name: string
  hotel_url: string
  cms_type: 'cosmic' | 'brain'
  tcp_port: number
  mus_port: number
  nitro_port: number
  porta_tcp?: number
  porta_mus?: number
  porta_nitro?: number
  dono_tipo?: 'admin' | 'reseller'
  reseller_id?: number
  status?: 'active' | 'suspended' | 'pending' | 'terminated'
  created_at: Date
  updated_at: Date
  data_criacao?: Date
  cms?: any
  domain?: string
  // campos de compatibilidade
  usuario?: string
  cliente_email?: string
  senha?: string
  plano?: any
  hotel_nome?: string
  bloqueado?: boolean
  memoria_ram_emulador?: number
}

export interface Plan {
  id: number
  nome: string
  codigo_hestiacp: string
  espaco: number
  memoria_ram_emulador: number
  status: 'ativo' | 'inativo'
  description?: string
  price?: number
  name?: string // campo antigo para compatibilidade
  hestia_name?: string // campo antigo para compatibilidade
  disk_space?: number // campo antigo para compatibilidade
  bandwidth?: number
  max_databases?: number
  max_domains?: number
  is_active?: boolean // campo antigo para compatibilidade
  created_at?: Date
  updated_at?: Date
}

export interface User {
  id: number
  username: string
  senha: string
  email?: string
  role?: 'admin' | 'reseller' | 'user'
  is_active?: boolean
  online: boolean
  last_login?: Date
  reseller_id?: number
  created_at?: Date
  updated_at?: Date
}

export interface CMS {
  id: number
  tipo: 'cosmic' | 'brain'
  nome: string
  name?: string
  nome_arquivo: string
  versao?: string
  tamanho: string
  data_upload: Date
  status: 'ativo' | 'inativo'
  is_default?: boolean
  print1?: string
  print2?: string
  print3?: string
  plano_minimo: number
  arquivo_path: string
  config_path: string
  config_content: string
  is_active: boolean
  run_composer_install?: boolean
  created_at: Date
  updated_at: Date
}

export interface EmulatorConfig {
  database: {
    host: string
    port: number
    username: string
    password: string
    name: string
  }
  game: {
    host: string
    port: number
    maxConnections?: number
  }
  mus: {
    host: string
    port: number
    enabled: boolean
  }
  nitro?: {
    host: string
    port: number
  }
  hotel_name: string
  hotel_url: string
  max_users: number
  max_rooms: number
  port?: number
  mus_port?: number
  nitro_port?: number
}

export interface EmulatorInstance {
  id: number
  servidor_id: number
  username: string
  status: 'stopped' | 'starting' | 'running' | 'stopping' | 'error'
  screen_name: string
  config_path: string
  log_file: string
  pid?: number
  started_at?: Date
  stopped_at?: Date
  last_error?: string
  created_at: Date
  updated_at: Date
}


export interface LogEntry {
  id: number
  servidor: number
  ip: string
  log: string
  data: Date
  user_username?: string
}

export interface Permission {
  id?: number
  chave: string
  valor: boolean
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean
  message?: string
  data?: T
  errors?: Record<string, string>
  timestamp?: string
  metadata?: any
  pagination?: {
    page: number
    limit: number
    total: number
    pages: number
    has_next?: boolean
    has_prev?: boolean
  }
}

// Service interfaces
export interface IFileService {
  upload(file: Express.Multer.File, destination: string): Promise<string>
  download(url: string, filename: string): Promise<boolean>
  delete(path: string): Promise<boolean>
  copy(source: string, destination: string): Promise<boolean>
  exists(path: string): Promise<boolean>
}

export interface ISSHService {
  connect(host: string, username: string, password: string, port?: number): Promise<ISSHConnection>
  executeCommand(command: string): Promise<{ code: number; stdout: string; stderr: string }>
  uploadFile(localPath: string, remotePath: string): Promise<boolean>
  downloadFile(remotePath: string, localPath: string): Promise<boolean>
}

export interface ISSHConnection {
  executeCommand(command: string): Promise<{ code: number; stdout: string; stderr: string }>
  uploadFile(localPath: string, remotePath: string): Promise<boolean>
  downloadFile(remotePath: string, localPath: string): Promise<boolean>
  disconnect(): void
}

export interface ISocketService {
  connect(host: string, port: number): Promise<ISocketConnection>
  sendMessage(message: string): Promise<string>
}

export interface ISocketConnection {
  send(message: string): Promise<string>
  disconnect(): void
  isConnected(): boolean
}

export interface IHestiaCPService {
  createAccount(username: string, password: string, email: string, plan: string): Promise<boolean>
  suspendAccount(username: string): Promise<boolean>
  unsuspendAccount(username: string): Promise<boolean>
  deleteAccount(username: string): Promise<boolean>
  addDomain(username: string, domain: string): Promise<boolean>
  removeDomain(username: string, domain: string): Promise<boolean>
  createDatabase(username: string, dbName: string): Promise<boolean>
}

// Validation types
export interface CreateServerRequest {
  hotel_name: string
  username: string
  client_email: string
  hotel_url: string
  password: string
  plan_id: number
  reseller_id?: number
  cms_id?: number
  domain?: string
  plano?: string // compatibilidade
  usuario?: string // compatibilidade
  cliente_email?: string // compatibilidade
  senha?: string // compatibilidade
  cms?: string // compatibilidade
}

export interface UpdateServerRequest {
  hotel_name?: string
  client_email?: string
  hotel_url?: string
  is_suspended?: boolean
  plan_id?: number
  max_users?: number
  plano?: string // compatibilidade
  cliente_email?: string // compatibilidade
  hotel_nome?: string // compatibilidade
  bloqueado?: boolean // compatibilidade
}

// Error types
export class AppError extends Error {
  public readonly statusCode: number
  public readonly isOperational: boolean

  constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
    super(message)
    this.statusCode = statusCode
    this.isOperational = isOperational

    Error.captureStackTrace(this, this.constructor)
  }
}

export class ValidationError extends AppError {
  constructor(message: string, public readonly errors: Record<string, string>) {
    super(message, 400)
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(`${resource} não encontrado`, 404)
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Não autorizado') {
    super(message, 401)
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Acesso proibido') {
    super(message, 403)
  }
}

// Text and Configuration types
export interface EmulatorText {
  id: number
  key: string
  value: string
  created_at: Date
  updated_at: Date
}

export interface EmulatorSetting {
  id: number
  key: string
  value: string | null
  created_at: Date
  updated_at: Date
}

export interface UpdateTextRequest {
  value: string
}

export interface BulkUpdateSettingsRequest {
  [key: string]: string | null
}

// Badge types
export interface Badge {
  id: number
  code: string
  name: string
  description?: string
  image?: string
  is_active: boolean
  created_by: number
  created_at: Date
  updated_at: Date
}

export interface UserBadge {
  id: number
  user_id: number
  badge_code: string
  badge_name?: string
  badge_description?: string
  badge_image?: string
  assigned_by: number
  assigned_at: Date
  expires_at?: Date
  is_permanent: boolean
}

// Catalog types
export interface CatalogPage {
  id: number
  parent_id?: number
  caption: string
  caption_save: string
  icon_color: number
  icon_image: number
  enabled: boolean
  min_rank: number
  club_only: boolean
  order_num: number
  page_layout: string
  page_headline?: string
  page_teaser?: string
  page_special?: string
  page_text_1?: string
  page_text_2?: string
  page_text_details?: string
  page_text_teaser?: string
  created_at: Date
  updated_at: Date
}

export interface CatalogItem {
  id: number
  page_id: number
  item_id: number
  catalog_name: string
  cost_credits: number
  cost_points: number
  points_type?: number
  amount: number
  vip: boolean
  achievement?: number
  song_id?: number
  limited_stack?: number
  limited_sells?: number
  order_number: number
  offer_id?: number
  club_level?: number
  giftable: boolean
  bundle?: string
  created_at: Date
  updated_at: Date
}

// File Manager types
export interface FileItem {
  name: string
  path: string
  type: 'file' | 'directory'
  size?: number
  modified?: Date
  permissions?: string
  readable: boolean
  writable: boolean
  executable: boolean
}

export interface FileManagerSession {
  id: string
  server_id: number
  user_id: number
  created_at: Date
  expires_at: Date
}

// Reseller system types
export interface ResellerPlan {
  id: number
  nome: string
  espaco: number
  memoria_ram: number
  max_servidores: number
  status: 'ativo' | 'inativo'
  description?: string
  price?: number
  name?: string // campo antigo para compatibilidade
  max_hotels?: number // campo antigo para compatibilidade
  max_disk_space?: number // campo antigo para compatibilidade
  is_active?: boolean // campo antigo para compatibilidade
  created_at?: Date
  updated_at?: Date
}

export interface ResellerAccount {
  id: number
  username: string
  email: string
  plan_id: number
  plan: ResellerPlan
  user_id: number // ID do usuário associado
  used_hotels: number
  used_disk_space: number // MB
  used_memory: number // MB - RAM utilizada pelos servidores
  is_active: boolean
  created_by: number // admin que criou
  created_at: Date
  updated_at: Date
}

export interface CreateResellerPlanRequest {
  name: string
  description?: string
  max_hotels: number
  max_disk_space: number
  price: number
}

export interface UpdateResellerPlanRequest {
  name?: string
  description?: string
  max_hotels?: number
  max_disk_space?: number
  price?: number
  is_active?: boolean
}

export interface CreateResellerAccountRequest {
  username: string
  email: string
  password: string
  plan_id: number
}

export interface UpdateResellerAccountRequest {
  email?: string
  plan_id?: number
  is_active?: boolean
}
