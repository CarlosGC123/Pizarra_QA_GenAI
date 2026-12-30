import { Controller, Get, Param, Query } from '@nestjs/common';
import { ReportsService } from './reports.service';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  /**
   * GET /reports
   * Devuelve un listado de todas las sesiones.
   */
  @Get()
  getAllReports() {
    return this.reportsService.getAllReports();
  }

  /**
   * GET /reports/:sessionId
   * Genera y devuelve el reporte completo de una sesión.
   * ?summary=false para omitir el resumen IA (más rápido).
   */
  @Get(':sessionId')
  async getReport(
    @Param('sessionId') sessionId: string,
    @Query('summary') summary?: string,
  ) {
    const withSummary = summary !== 'false';
    const report = await this.reportsService.generateReport(sessionId, withSummary);
    if (!report) {
      return { error: `Sesión "${sessionId}" no encontrada.` };
    }
    return report;
  }
}
