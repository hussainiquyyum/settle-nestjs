import { Controller, Get, Post, Delete, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody, ApiParam, ApiQuery } from '@nestjs/swagger';
import { InvitesService } from './invites.service';
import { CreateInviteDto, InviteResponseDto, AcceptInviteDto, AcceptInviteResponseDto } from './dto/invite.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Invites')
@Controller('invites')
export class InvitesController {
  constructor(private readonly invitesService: InvitesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create a new group invite' })
  @ApiResponse({ status: 201, description: 'Invite created successfully', type: InviteResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiBody({ type: CreateInviteDto })
  async createInvite(@Body() createInviteDto: CreateInviteDto, @Request() req): Promise<InviteResponseDto> {
    return this.invitesService.createInvite(createInviteDto, req.user._id.toString());
  }

  @Post('accept')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Accept a group invite' })
  @ApiResponse({ status: 200, description: 'Invite accepted successfully', type: AcceptInviteResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid or expired token' })
  @ApiResponse({ status: 409, description: 'Already a member' })
  @ApiBody({ type: AcceptInviteDto })
  async acceptInvite(@Body() acceptInviteDto: AcceptInviteDto, @Request() req): Promise<AcceptInviteResponseDto> {
    return this.invitesService.acceptInvite(acceptInviteDto, req.user._id.toString());
  }

  @Get('validate')
  @ApiOperation({ summary: 'Validate an invite token' })
  @ApiQuery({ name: 'token', description: 'Invite token to validate' })
  @ApiResponse({ status: 200, description: 'Token is valid' })
  @ApiResponse({ status: 400, description: 'Invalid or expired token' })
  async validateInviteToken(@Query('token') token: string) {
    return this.invitesService.validateInviteToken(token);
  }

  @Get('group/:groupId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get all invites for a group' })
  @ApiParam({ name: 'groupId', description: 'Group ID' })
  @ApiResponse({ status: 200, description: 'Invites retrieved successfully', type: [InviteResponseDto] })
  @ApiResponse({ status: 404, description: 'Group not found' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async getGroupInvites(@Param('groupId') groupId: string, @Request() req): Promise<InviteResponseDto[]> {
    return this.invitesService.getGroupInvites(groupId, req.user._id.toString());
  }

  @Delete(':token')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Revoke an invite token' })
  @ApiParam({ name: 'token', description: 'Invite token to revoke' })
  @ApiResponse({ status: 200, description: 'Invite revoked successfully' })
  @ApiResponse({ status: 404, description: 'Invite not found' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async revokeInvite(@Param('token') token: string, @Request() req): Promise<void> {
    return this.invitesService.revokeInvite(token, req.user._id.toString());
  }
}
