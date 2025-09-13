import { Controller, Get, Param, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { BalancesService } from './balances.service';
import { GroupBalancesDto } from './dto/balance.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Balances')
@Controller('balances')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class BalancesController {
  constructor(private readonly balancesService: BalancesService) {}

  @Get('group/:groupId')
  @ApiOperation({ summary: 'Get group balances and settlement suggestions' })
  @ApiParam({ name: 'groupId', description: 'Group ID' })
  @ApiResponse({ status: 200, description: 'Balances retrieved successfully', type: GroupBalancesDto })
  @ApiResponse({ status: 404, description: 'Group not found' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async getGroupBalances(@Param('groupId') groupId: string, @Request() req): Promise<GroupBalancesDto> {
    return this.balancesService.getGroupBalances(groupId, req.user._id.toString());
  }
}
