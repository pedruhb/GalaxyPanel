import { Request, Response } from 'express'
import { ServerService } from '@/services/ServerService'
import { ResellerService } from '@/services/ResellerService'
import { AuditService } from '@/services/AuditService'
import { HotelDashboardService } from '@/services/HotelDashboardService'
import { SystemMonitorService } from '@/services/SystemMonitorService'

export class AdminStatsController {
  private serverService: ServerService
  private resellerService: ResellerService
  private auditService: AuditService
  private hotelDashboardService: HotelDashboardService
  private systemMonitorService: SystemMonitorService

  constructor() {
    this.serverService = new ServerService()
    this.resellerService = new ResellerService()
    this.auditService = new AuditService()
    this.hotelDashboardService = new HotelDashboardService()
    this.systemMonitorService = new SystemMonitorService()
  }

  async stats(req: Request, res: Response) {
    try {
      // Buscar estatísticas dos servidores
      const serversStats = await this.getServersStats()
      const resellersStats = await this.getResellersStats()

      // Buscar métricas do sistema
      const systemMetrics = await this.systemMonitorService.getSystemMetrics()

      // Calcular estatísticas gerais
      const stats = {
        servidores_ativos: serversStats.ativos,
        servidores_suspensos: serversStats.suspensos,
        revendas_ativas: resellersStats.ativas,
        emblemas_hospedados: serversStats.emblemas_hospedados,
        // Métricas do sistema
        uso_cpu: systemMetrics.cpu.usage,
        uso_ram: systemMetrics.memory.usage,
        uptime: systemMetrics.uptime.formatted,
        // Informações adicionais do sistema
        cpu_info: {
          modelo: systemMetrics.cpu.model,
          nucleos: systemMetrics.cpu.cores,
          velocidade: systemMetrics.cpu.speed
        },
        memoria_info: {
          total_gb: systemMetrics.memory.total,
          usada_gb: systemMetrics.memory.used
        },
        disco_info: {
          total_gb: systemMetrics.disk.total,
          usado_gb: systemMetrics.disk.used,
          uso_percentual: systemMetrics.disk.usage
        }
      }

      res.json({
        success: true,
        data: stats
      })
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  async recentHotels(req: Request, res: Response) {
    try {
      // Buscar hotéis criados recentemente
      const recentHotels = await this.hotelDashboardService.getRecentHotels(5)

      res.json({
        success: true,
        data: recentHotels
      })
    } catch (error) {
      console.error('Erro ao buscar hotéis recentes:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }

  async recentLogs(req: Request, res: Response) {
    try {
      // Buscar logs de auditoria recentes
      const recentLogs = await this.auditService.getRecentLogs(10)

      res.json({
        success: true,
        data: recentLogs
      })
    } catch (error) {
      console.error('Erro ao buscar logs recentes:', error)
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor'
      })
    }
  }


  private async getServersStats() {
    try {
      // Buscar servidores ativos
      const activeServers = await this.serverService.getActiveServers()
      const suspendedServers = await this.serverService.getSuspendedServers()

      // Calcular total de emblemas hospedados
      let totalBadges = 0
      if (activeServers.length > 0) {
        for (const server of activeServers) {
          const badges = await this.serverService.getServerBadges(server.id)
          totalBadges += badges.length
        }
      }

      return {
        ativos: activeServers.length,
        suspensos: suspendedServers.length,
        emblemas_hospedados: totalBadges
      }
    } catch (error) {
      console.error('Erro ao calcular estatísticas dos servidores:', error)
      return {
        ativos: 0,
        suspensos: 0,
        emblemas_hospedados: 0
      }
    }
  }

  private async getResellersStats() {
    try {
      // Buscar revendas ativas
      const activeResellers = await this.resellerService.getActiveResellers()

      return {
        ativas: activeResellers.length
      }
    } catch (error) {
      console.error('Erro ao calcular estatísticas das revendas:', error)
      return {
        ativas: 0
      }
    }
  }
}
