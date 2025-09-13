import { Controller, Get, Param, Query, UseGuards, Request, Res } from '@nestjs/common';
import type { Response } from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { ExportService } from './export.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Export')
@Controller('export')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class ExportController {
  constructor(private readonly exportService: ExportService) {}

  @Get('group/:groupId')
  @ApiOperation({ summary: 'Export group report' })
  @ApiParam({ name: 'groupId', description: 'Group ID' })
  @ApiQuery({ name: 'format', description: 'Export format', enum: ['csv', 'txt'], required: false })
  @ApiResponse({ status: 200, description: 'Report exported successfully' })
  @ApiResponse({ status: 404, description: 'Group not found' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async exportGroupReport(
    @Param('groupId') groupId: string,
    @Query('format') format: 'csv' | 'txt' = 'csv',
    @Request() req,
    @Res() res: Response
  ) {
    const report = await this.exportService.exportGroupReport(groupId, req.user._id.toString(), format);
    
    const filename = `group-${groupId}-report-${new Date().toISOString().split('T')[0]}.${format}`;
    const contentType = format === 'csv' ? 'text/csv' : 'text/plain';
    
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(report);
  }
}
