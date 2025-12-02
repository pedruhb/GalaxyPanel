import Database from '../config/database'
import { Logger } from '../utils/logger'
import bcrypt from 'bcrypt'
import * as net from 'net'
import { Client } from 'ssh2'
import { readFile, writeFile, unlink, mkdir, rm } from 'fs/promises'
import path from 'path'
import { config } from '../config'

export class PHBToolsService {
  private db = Database.getInstance()

  /**
   * Obtém username pelo ID
   */
  async getUsernameById(id: number): Promise<string> {
    try {
      const sql = 'SELECT username FROM users WHERE id = ?'
      const rows = await this.db.query(sql, [id]) as any[]

      return rows.length > 0 ? rows[0].username : '?'
    } catch (error) {
      Logger.error('Erro ao obter username por ID:', error)
      return '?'
    }
  }

  /**
   * Conta usuários online
   */
  async getOnlineUsers(): Promise<number> {
    try {
      const sql = 'SELECT COUNT(*) as count FROM users WHERE online = 1'
      const rows = await this.db.query(sql) as any[]

      return rows[0].count || 0
    } catch (error) {
      Logger.error('Erro ao contar usuários online:', error)
      return 0
    }
  }

  /**
   * Conta quartos ativos
   */
  async getActiveRooms(): Promise<number> {
    try {
      const sql = 'SELECT COUNT(*) as count FROM rooms WHERE users > 0'
      const rows = await this.db.query(sql) as any[]

      return rows[0].count || 0
    } catch (error) {
      Logger.error('Erro ao contar quartos ativos:', error)
      return 0
    }
  }

  /**
   * Move arquivo enviado para o servidor
   */
  async moveUploadedFile(file: Express.Multer.File, destination: string): Promise<boolean> {
    try {
      // Para este exemplo, assumimos que o arquivo já foi processado pelo multer
      // Em um ambiente real, você implementaria a lógica de FTP ou cópia local
      await writeFile(destination, file.buffer || await readFile(file.path))
      return true
    } catch (error) {
      Logger.error('Erro ao mover arquivo:', error)
      return false
    }
  }

  /**
   * Copia arquivo
   */
  async copyFile(source: string, destination: string): Promise<boolean> {
    try {
      const content = await readFile(source)
      await writeFile(destination, content)
      return true
    } catch (error) {
      Logger.error('Erro ao copiar arquivo:', error)
      return false
    }
  }

  /**
   * Remove arquivo
   */
  async removeFile(filePath: string): Promise<boolean> {
    try {
      await unlink(filePath)
      return true
    } catch (error) {
      Logger.error('Erro ao remover arquivo:', error)
      return false
    }
  }

  /**
   * Verifica senha (MD5 ou bcrypt)
   */
  async checkPassword(password: string, dbPassword: string): Promise<boolean> {
    try {
      if (config.passwordHash?.algorithm === 'md5') {
        const hashedPassword = require('crypto').createHash('md5').update(require('crypto').createHash('md5').update(password).digest('hex')).digest('hex')
        return hashedPassword === dbPassword
      } else {
        return await bcrypt.compare(password, dbPassword)
      }
    } catch (error) {
      Logger.error('Erro ao verificar senha:', error)
      return false
    }
  }

  /**
   * Baixa arquivo da URL
   */
  async downloadFileFromUrl(url: string, filename: string): Promise<boolean> {
    try {
      const axios = require('axios')
      const response = await axios.get(url, { responseType: 'arraybuffer' })
      await writeFile(filename, response.data)
      return true
    } catch (error) {
      Logger.error('Erro ao baixar arquivo da URL:', error)
      return false
    }
  }

  /**
   * Remove diretório e arquivos recursivamente
   */
  async removeDirectoryRecursive(target: string): Promise<boolean> {
    try {
      await rm(target, { recursive: true, force: true })
      return true
    } catch (error) {
      Logger.error('Erro ao remover diretório:', error)
      return false
    }
  }

  /**
   * Obtém IP do cliente
   */
  getClientIP(req: any): string {
    const forwarded = req.headers['x-forwarded-for']
    const realIP = req.headers['x-real-ip']
    const cfConnectingIP = req.headers['cf-connecting-ip']

    if (cfConnectingIP) {
      return cfConnectingIP as string
    } else if (forwarded) {
      return forwarded.split(',')[0].trim()
    } else if (realIP) {
      return realIP as string
    } else {
      return req.ip || req.connection.remoteAddress || '127.0.0.1'
    }
  }

  /**
   * Limpa domínio (remove protocolos e www)
   */
  cleanDomain(domain: string): string {
    return domain
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .replace(/[:/\\]/g, '')
  }

  /**
   * Envia arquivo via SSH
   */
  async sendFileSSH(serverId: number, localFile: string, remotePath: string): Promise<boolean> {
    return new Promise((resolve) => {
      // Obter dados do servidor do banco
      const sql = `
        SELECT servidores.*, planos.espaco
        FROM servidores, planos
        WHERE planos.id = servidores.plano AND servidores.id = ?
      `

      this.db.query(sql, [serverId]).then((rows: any) => {
        if (rows.length === 0) {
          resolve(false)
          return
        }

        const server = rows[0]
        const conn = new Client()

        conn.on('ready', () => {
          conn.sftp((err, sftp) => {
            if (err) {
              Logger.error('Erro no SFTP:', err)
              conn.end()
              resolve(false)
              return
            }

            sftp.fastPut(localFile, remotePath, (err) => {
              if (err) {
                Logger.error('Erro ao enviar arquivo:', err)
                resolve(false)
              } else {
                Logger.info(`Arquivo enviado com sucesso: ${remotePath}`)
                resolve(true)
              }
              conn.end()
            })
          })
        }).on('error', (err) => {
          Logger.error('Erro na conexão SSH:', err)
          resolve(false)
        }).connect({
          host: config.hestiaCP.host,
          port: 22,
          username: server.usuario,
          password: server.senha
        })
      }).catch((error) => {
        Logger.error('Erro ao obter dados do servidor:', error)
        resolve(false)
      })
    })
  }

  /**
   * Recebe arquivo via SSH
   */
  async receiveFileSSH(remoteFile: string, localPath: string): Promise<boolean> {
    return new Promise((resolve) => {
      const conn = new Client()

      conn.on('ready', () => {
        conn.sftp((err, sftp) => {
          if (err) {
            Logger.error('Erro no SFTP:', err)
            conn.end()
            resolve(false)
            return
          }

          sftp.fastGet(remoteFile, localPath, (err) => {
            if (err) {
              Logger.error('Erro ao receber arquivo:', err)
              resolve(false)
            } else {
              Logger.info(`Arquivo recebido com sucesso: ${localPath}`)
              resolve(true)
            }
            conn.end()
          })
        })
      }).on('error', (err) => {
        Logger.error('Erro na conexão SSH:', err)
        resolve(false)
      }).connect({
        host: config.hestiaCP.host,
        port: 22,
        username: config.hestiaCP.username,
        password: config.hestiaCP.password
      })
    })
  }

  /**
   * Descompacta arquivo TAR via SSH
   */
  async extractTarSSH(serverId: number, tarFile: string, outputPath: string): Promise<boolean> {
    return new Promise((resolve) => {
      // Obter dados do servidor
      const sql = `
        SELECT servidores.*, planos.espaco
        FROM servidores, planos
        WHERE planos.id = servidores.plano AND servidores.id = ?
      `

      this.db.query(sql, [serverId]).then((rows: any) => {
        if (rows.length === 0) {
          resolve(false)
          return
        }

        const server = rows[0]
        const conn = new Client()

        conn.on('ready', () => {
          conn.exec(`cd "${outputPath}" && tar xf "${tarFile}" 2>tar.${Date.now()}.log`, (err, stream) => {
            if (err) {
              Logger.error('Erro ao executar tar:', err)
              resolve(false)
              return
            }

            stream.on('close', (code: number) => {
              Logger.info(`Tar extraído com código: ${code}`)
              resolve(code === 0)
              conn.end()
            }).on('data', (data: Buffer) => {
              Logger.info('Saída do tar:', data.toString())
            }).stderr.on('data', (data: Buffer) => {
              Logger.error('Erro do tar:', data.toString())
            })
          })
        }).on('error', (err) => {
          Logger.error('Erro na conexão SSH:', err)
          resolve(false)
        }).connect({
          host: config.hestiaCP.host,
          port: 22,
          username: server.usuario,
          password: server.senha
        })
      }).catch((error) => {
        Logger.error('Erro ao obter dados do servidor:', error)
        resolve(false)
      })
    })
  }

  /**
   * Recria public_html via SSH
   */
  async recreatePublicHtmlSSH(serverId: number): Promise<boolean> {
    return new Promise((resolve) => {
      // Obter dados do servidor
      const sql = `
        SELECT servidores.*, planos.espaco
        FROM servidores, planos
        WHERE planos.id = servidores.plano AND servidores.id = ?
      `

      this.db.query(sql, [serverId]).then((rows: any) => {
        if (rows.length === 0) {
          resolve(false)
          return
        }

        const server = rows[0]
        const conn = new Client()

        conn.on('ready', () => {
          const commands = [
            `cd /home/${server.usuario}/web/${server.hotel_url}/ && rm -rf public_html`,
            `cd /home/${server.usuario}/web/${server.hotel_url}/ && mkdir public_html`
          ]

          let commandIndex = 0

          const executeNext = () => {
            if (commandIndex >= commands.length) {
              resolve(true)
              conn.end()
              return
            }

            conn.exec(commands[commandIndex], (err, stream) => {
              if (err) {
                Logger.error(`Erro no comando ${commandIndex}:`, err)
                resolve(false)
                conn.end()
                return
              }

              stream.on('close', (code: number) => {
                if (code !== 0) {
                  Logger.error(`Comando ${commandIndex} falhou com código: ${code}`)
                  resolve(false)
                  conn.end()
                  return
                }

                commandIndex++
                executeNext()
              })
            })
          }

          executeNext()
        }).on('error', (err) => {
          Logger.error('Erro na conexão SSH:', err)
          resolve(false)
        }).connect({
          host: config.hestiaCP.host,
          port: 22,
          username: server.usuario,
          password: server.senha
        })
      }).catch((error) => {
        Logger.error('Erro ao obter dados do servidor:', error)
        resolve(false)
      })
    })
  }

  /**
   * Apaga arquivo via SSH
   */
  async deleteFileSSH(serverId: number, filePath: string): Promise<boolean> {
    return new Promise((resolve) => {
      // Obter dados do servidor
      const sql = `
        SELECT servidores.*, planos.espaco
        FROM servidores, planos
        WHERE planos.id = servidores.plano AND servidores.id = ?
      `

      this.db.query(sql, [serverId]).then((rows: any) => {
        if (rows.length === 0) {
          resolve(false)
          return
        }

        const server = rows[0]
        const conn = new Client()

        conn.on('ready', () => {
          conn.exec(`rm "${filePath}"`, (err, stream) => {
            if (err) {
              Logger.error('Erro ao executar rm:', err)
              resolve(false)
              return
            }

            stream.on('close', (code: number) => {
              resolve(code === 0)
              conn.end()
            })
          })
        }).on('error', (err) => {
          Logger.error('Erro na conexão SSH:', err)
          resolve(false)
        }).connect({
          host: config.hestiaCP.host,
          port: 22,
          username: server.usuario,
          password: server.senha
        })
      }).catch((error) => {
        Logger.error('Erro ao obter dados do servidor:', error)
        resolve(false)
      })
    })
  }

  /**
   * Obtém próxima porta TCP disponível
   */
  async getNextTcpPort(): Promise<number> {
    try {
      const sql = 'SELECT porta_tcp FROM servidores ORDER BY id DESC LIMIT 1'
      const rows = await this.db.query(sql) as any[]

      const lastPort = rows.length > 0 ? rows[0].porta_tcp : 3499
      return lastPort + 3
    } catch (error) {
      Logger.error('Erro ao obter próxima porta TCP:', error)
      return 3500
    }
  }

  /**
   * Obtém próxima porta MUS disponível
   */
  async getNextMusPort(): Promise<number> {
    try {
      const sql = 'SELECT porta_mus FROM servidores ORDER BY id DESC LIMIT 1'
      const rows = await this.db.query(sql) as any[]

      const lastPort = rows.length > 0 ? rows[0].porta_mus : 3500
      return lastPort + 3
    } catch (error) {
      Logger.error('Erro ao obter próxima porta MUS:', error)
      return 3501
    }
  }

  /**
   * Obtém próxima porta Nitro disponível
   */
  async getNextNitroPort(): Promise<number> {
    try {
      const sql = 'SELECT porta_nitro FROM servidores ORDER BY id DESC LIMIT 1'
      const rows = await this.db.query(sql) as any[]

      const lastPort = rows.length > 0 ? rows[0].porta_nitro : 3501
      return lastPort + 3
    } catch (error) {
      Logger.error('Erro ao obter próxima porta Nitro:', error)
      return 3502
    }
  }

  /**
   * Verifica qual CMS está sendo usada
   */
  async getCMS(serverId: number): Promise<string> {
    try {
      const sql = 'SELECT cms FROM servidores WHERE id = ?'
      const rows = await this.db.query(sql, [serverId]) as any[]

      if (rows.length === 0) {
        return this.updateCMS(serverId)
      }

      const cms = rows[0].cms
      if (['cosmic', 'brain'].includes(cms)) {
        return cms
      }

      return this.updateCMS(serverId)
    } catch (error) {
      Logger.error('Erro ao obter CMS:', error)
      return 'cosmic'
    }
  }

  /**
   * Atualiza qual CMS está sendo usada
   */
  async updateCMS(serverId: number): Promise<string> {
    return new Promise((resolve) => {
      // Obter dados do servidor
      const sql = `
        SELECT servidores.*, planos.espaco
        FROM servidores, planos
        WHERE planos.id = servidores.plano AND servidores.id = ?
      `

      this.db.query(sql, [serverId]).then((rows: any) => {
        if (rows.length === 0) {
          resolve('cosmic')
          return
        }

        const server = rows[0]
        const conn = new Client()

        conn.on('ready', () => {
          conn.exec(`if [ -d /home/${server.usuario}/web/${server.hotel_url}/public_html/system/ ]; then echo 'brain'; else echo 'cosmic'; fi`, (err, stream) => {
            if (err) {
              Logger.error('Erro ao executar comando:', err)
              resolve('cosmic')
              conn.end()
              return
            }

            let output = ''
            stream.on('data', (data: Buffer) => {
              output += data.toString()
            }).on('close', async (code: number) => {
              const cms = output.trim() || 'cosmic'

              // Atualizar no banco
              try {
                await this.db.query('UPDATE servidores SET cms = ? WHERE id = ?', [cms, serverId])
                resolve(cms)
              } catch (error) {
                Logger.error('Erro ao atualizar CMS no banco:', error)
                resolve('cosmic')
              }

              conn.end()
            })
          })
        }).on('error', (err) => {
          Logger.error('Erro na conexão SSH:', err)
          resolve('cosmic')
        }).connect({
          host: config.hestiaCP.host,
          port: 22,
          username: server.usuario,
          password: server.senha
        })
      }).catch((error) => {
        Logger.error('Erro ao obter dados do servidor:', error)
        resolve('cosmic')
      })
    })
  }
}
