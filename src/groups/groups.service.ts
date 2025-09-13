import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Group, GroupDocument } from '../entities/group.entity';
import { GroupMember, GroupMemberDocument, GroupRole } from '../entities/group-member.entity';
import { User, UserDocument } from '../entities/user.entity';
import { CreateGroupDto, UpdateGroupDto, GroupResponseDto, GroupMemberResponseDto, AddMemberDto } from './dto/group.dto';

@Injectable()
export class GroupsService {
  constructor(
    @InjectModel(Group.name) private groupModel: Model<GroupDocument>,
    @InjectModel(GroupMember.name) private groupMemberModel: Model<GroupMemberDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  async createGroup(createGroupDto: CreateGroupDto, userId: string): Promise<GroupResponseDto> {
    const group = new this.groupModel({
      ...createGroupDto,
      createdByUserId: new Types.ObjectId(userId),
    });

    const savedGroup = await group.save();

    // Add creator as admin member
    await this.groupMemberModel.create({
      groupId: savedGroup._id,
      userId: new Types.ObjectId(userId),
      role: GroupRole.ADMIN,
    });

    return this.getGroupById(savedGroup._id.toString(), userId);
  }

  async getUserGroups(userId: string): Promise<GroupResponseDto[]> {
    const userGroups = await this.groupMemberModel
      .find({ userId: new Types.ObjectId(userId) })
      .populate('groupId')
      .exec();

    const groups = userGroups.map(member => member.groupId as any);
    
    return Promise.all(groups.map(group => this.formatGroupResponse(group, userId)));
  }

  async getGroupById(groupId: string, userId: string): Promise<GroupResponseDto> {
    // Check if user is a member of the group
    const membership = await this.groupMemberModel.findOne({
      groupId: new Types.ObjectId(groupId),
      userId: new Types.ObjectId(userId),
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this group');
    }

    const group = await this.groupModel.findById(groupId);
    if (!group) {
      throw new NotFoundException('Group not found');
    }

    return this.formatGroupResponse(group, userId);
  }

  async updateGroup(groupId: string, updateGroupDto: UpdateGroupDto, userId: string): Promise<GroupResponseDto> {
    // Check if user is admin of the group
    const membership = await this.groupMemberModel.findOne({
      groupId: new Types.ObjectId(groupId),
      userId: new Types.ObjectId(userId),
      role: GroupRole.ADMIN,
    });

    if (!membership) {
      throw new ForbiddenException('Only group admins can update group details');
    }

    const group = await this.groupModel.findByIdAndUpdate(
      groupId,
      { ...updateGroupDto, updatedAt: new Date() },
      { new: true }
    );

    if (!group) {
      throw new NotFoundException('Group not found');
    }

    return this.formatGroupResponse(group, userId);
  }

  async deleteGroup(groupId: string, userId: string): Promise<void> {
    // Check if user is admin of the group
    const membership = await this.groupMemberModel.findOne({
      groupId: new Types.ObjectId(groupId),
      userId: new Types.ObjectId(userId),
      role: GroupRole.ADMIN,
    });

    if (!membership) {
      throw new ForbiddenException('Only group admins can delete the group');
    }

    // Delete all related data
    await this.groupMemberModel.deleteMany({ groupId: new Types.ObjectId(groupId) });
    await this.groupModel.findByIdAndDelete(groupId);
  }

  async addMember(groupId: string, addMemberDto: AddMemberDto, userId: string): Promise<GroupMemberResponseDto> {
    // Check if user is admin of the group
    const adminMembership = await this.groupMemberModel.findOne({
      groupId: new Types.ObjectId(groupId),
      userId: new Types.ObjectId(userId),
      role: GroupRole.ADMIN,
    });

    if (!adminMembership) {
      throw new ForbiddenException('Only group admins can add members');
    }

    // Check if user exists
    const user = await this.userModel.findById(addMemberDto.userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if user is already a member
    const existingMember = await this.groupMemberModel.findOne({
      groupId: new Types.ObjectId(groupId),
      userId: new Types.ObjectId(addMemberDto.userId),
    });

    if (existingMember) {
      throw new ConflictException('User is already a member of this group');
    }

    const member = new this.groupMemberModel({
      groupId: new Types.ObjectId(groupId),
      userId: new Types.ObjectId(addMemberDto.userId),
      role: addMemberDto.role || GroupRole.MEMBER,
    });

    const savedMember = await member.save();
    await savedMember.populate('userId');

    return this.formatMemberResponse(savedMember);
  }

  async removeMember(groupId: string, memberUserId: string, userId: string): Promise<void> {
    // Check if user is admin of the group
    const adminMembership = await this.groupMemberModel.findOne({
      groupId: new Types.ObjectId(groupId),
      userId: new Types.ObjectId(userId),
      role: GroupRole.ADMIN,
    });

    if (!adminMembership) {
      throw new ForbiddenException('Only group admins can remove members');
    }

    // Don't allow removing the group creator
    const group = await this.groupModel.findById(groupId);
    if (group && group.createdByUserId.toString() === memberUserId) {
      throw new ForbiddenException('Cannot remove the group creator');
    }

    await this.groupMemberModel.findOneAndDelete({
      groupId: new Types.ObjectId(groupId),
      userId: new Types.ObjectId(memberUserId),
    });
  }

  private async formatGroupResponse(group: GroupDocument, userId: string): Promise<GroupResponseDto> {
    const members = await this.groupMemberModel
      .find({ groupId: group._id })
      .populate('userId')
      .exec();

    const formattedMembers = members.map(member => this.formatMemberResponse(member));

    return {
      id: group._id.toString(),
      name: group.name,
      currency: group.currency,
      tripStartDate: group.tripStartDate,
      tripEndDate: group.tripEndDate,
      createdByUserId: group.createdByUserId.toString(),
      createdAt: group.createdAt,
      updatedAt: group.updatedAt,
      members: formattedMembers,
    };
  }

  private formatMemberResponse(member: any): GroupMemberResponseDto {
    return {
      id: member._id.toString(),
      userId: member.userId._id.toString(),
      role: member.role,
      joinedAt: member.joinedAt,
      user: {
        id: member.userId._id.toString(),
        name: member.userId.name,
        email: member.userId.email,
        avatarUrl: member.userId.avatarUrl,
      },
    };
  }
}
