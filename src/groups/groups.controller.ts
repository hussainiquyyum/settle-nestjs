import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody, ApiParam } from '@nestjs/swagger';
import { GroupsService } from './groups.service';
import { CreateGroupDto, UpdateGroupDto, GroupResponseDto, AddMemberDto } from './dto/group.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Groups')
@Controller('groups')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class GroupsController {
  constructor(private readonly groupsService: GroupsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new group' })
  @ApiResponse({ status: 201, description: 'Group successfully created', type: GroupResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiBody({ type: CreateGroupDto })
  async createGroup(@Body() createGroupDto: CreateGroupDto, @Request() req): Promise<GroupResponseDto> {
    return this.groupsService.createGroup(createGroupDto, req.user._id.toString());
  }

  @Get()
  @ApiOperation({ summary: 'Get all groups for current user' })
  @ApiResponse({ status: 200, description: 'Groups retrieved successfully', type: [GroupResponseDto] })
  async getUserGroups(@Request() req): Promise<GroupResponseDto[]> {
    return this.groupsService.getUserGroups(req.user._id.toString());
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get group by ID' })
  @ApiParam({ name: 'id', description: 'Group ID' })
  @ApiResponse({ status: 200, description: 'Group retrieved successfully', type: GroupResponseDto })
  @ApiResponse({ status: 404, description: 'Group not found' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async getGroupById(@Param('id') id: string, @Request() req): Promise<GroupResponseDto> {
    return this.groupsService.getGroupById(id, req.user._id.toString());
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update group' })
  @ApiParam({ name: 'id', description: 'Group ID' })
  @ApiResponse({ status: 200, description: 'Group updated successfully', type: GroupResponseDto })
  @ApiResponse({ status: 404, description: 'Group not found' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiBody({ type: UpdateGroupDto })
  async updateGroup(
    @Param('id') id: string,
    @Body() updateGroupDto: UpdateGroupDto,
    @Request() req
  ): Promise<GroupResponseDto> {
    return this.groupsService.updateGroup(id, updateGroupDto, req.user._id.toString());
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete group' })
  @ApiParam({ name: 'id', description: 'Group ID' })
  @ApiResponse({ status: 200, description: 'Group deleted successfully' })
  @ApiResponse({ status: 404, description: 'Group not found' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async deleteGroup(@Param('id') id: string, @Request() req): Promise<void> {
    return this.groupsService.deleteGroup(id, req.user._id.toString());
  }

  @Post(':id/members')
  @ApiOperation({ summary: 'Add member to group' })
  @ApiParam({ name: 'id', description: 'Group ID' })
  @ApiResponse({ status: 201, description: 'Member added successfully' })
  @ApiResponse({ status: 404, description: 'Group not found' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiBody({ type: AddMemberDto })
  async addMember(
    @Param('id') groupId: string,
    @Body() addMemberDto: AddMemberDto,
    @Request() req
  ) {
    return this.groupsService.addMember(groupId, addMemberDto, req.user._id.toString());
  }

  @Delete(':id/members/:userId')
  @ApiOperation({ summary: 'Remove member from group' })
  @ApiParam({ name: 'id', description: 'Group ID' })
  @ApiParam({ name: 'userId', description: 'User ID to remove' })
  @ApiResponse({ status: 200, description: 'Member removed successfully' })
  @ApiResponse({ status: 404, description: 'Group or member not found' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async removeMember(
    @Param('id') groupId: string,
    @Param('userId') memberUserId: string,
    @Request() req
  ): Promise<void> {
    return this.groupsService.removeMember(groupId, memberUserId, req.user._id.toString());
  }
}
