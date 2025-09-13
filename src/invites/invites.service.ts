import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import * as QRCode from 'qrcode';
import { Group, GroupDocument } from '../entities/group.entity';
import { GroupMember, GroupMemberDocument, GroupRole } from '../entities/group-member.entity';
import { InviteToken, InviteTokenDocument } from '../entities/invite-token.entity';
import { User, UserDocument } from '../entities/user.entity';
import { CreateInviteDto, InviteResponseDto, AcceptInviteDto, AcceptInviteResponseDto } from './dto/invite.dto';

@Injectable()
export class InvitesService {
  constructor(
    @InjectModel(Group.name) private groupModel: Model<GroupDocument>,
    @InjectModel(GroupMember.name) private groupMemberModel: Model<GroupMemberDocument>,
    @InjectModel(InviteToken.name) private inviteTokenModel: Model<InviteTokenDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  async createInvite(createInviteDto: CreateInviteDto, userId: string): Promise<InviteResponseDto> {
    const { groupId } = createInviteDto;

    // Verify user is admin of the group
    const membership = await this.groupMemberModel.findOne({
      groupId: new Types.ObjectId(groupId),
      userId: new Types.ObjectId(userId),
      role: GroupRole.ADMIN,
    });

    if (!membership) {
      throw new ForbiddenException('Only group admins can create invites');
    }

    // Get group details
    const group = await this.groupModel.findById(groupId);
    if (!group) {
      throw new NotFoundException('Group not found');
    }

    // Invalidate existing tokens for this group
    await this.inviteTokenModel.deleteMany({
      groupId: new Types.ObjectId(groupId),
    });

    // Create new invite token
    const token = uuidv4();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // Expires in 7 days

    const inviteToken = new this.inviteTokenModel({
      groupId: new Types.ObjectId(groupId),
      token,
      expiresAt,
    });

    await inviteToken.save();

    // Generate deep link
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:4200';
    const deepLink = `${baseUrl}/join?token=${token}`;

    // Generate QR code
    const qrCode = await QRCode.toDataURL(deepLink, {
      width: 256,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    });

    return {
      token,
      deepLink,
      qrCode,
      expiresAt,
      groupId: group._id.toString(),
      groupName: group.name,
    };
  }

  async acceptInvite(acceptInviteDto: AcceptInviteDto, userId: string): Promise<AcceptInviteResponseDto> {
    const { token } = acceptInviteDto;

    // Find valid invite token
    const inviteToken = await this.inviteTokenModel.findOne({
      token,
      expiresAt: { $gt: new Date() },
    }).populate('groupId');

    if (!inviteToken) {
      throw new BadRequestException('Invalid or expired invite token');
    }

    const group = inviteToken.groupId as any;

    // Check if user is already a member
    const existingMembership = await this.groupMemberModel.findOne({
      groupId: group._id,
      userId: new Types.ObjectId(userId),
    });

    if (existingMembership) {
      return {
        success: false,
        groupId: group._id.toString(),
        groupName: group.name,
        message: 'You are already a member of this group',
      };
    }

    // Add user to group
    await this.groupMemberModel.create({
      groupId: group._id,
      userId: new Types.ObjectId(userId),
      role: GroupRole.MEMBER,
    });

    return {
      success: true,
      groupId: group._id.toString(),
      groupName: group.name,
      message: 'Successfully joined the group',
    };
  }

  async validateInviteToken(token: string): Promise<{ valid: boolean; groupId?: string; groupName?: string }> {
    const inviteToken = await this.inviteTokenModel.findOne({
      token,
      expiresAt: { $gt: new Date() },
    }).populate('groupId');

    if (!inviteToken) {
      return { valid: false };
    }

    const group = inviteToken.groupId as any;
    return {
      valid: true,
      groupId: group._id.toString(),
      groupName: group.name,
    };
  }

  async getGroupInvites(groupId: string, userId: string): Promise<InviteResponseDto[]> {
    // Verify user is admin of the group
    const membership = await this.groupMemberModel.findOne({
      groupId: new Types.ObjectId(groupId),
      userId: new Types.ObjectId(userId),
      role: GroupRole.ADMIN,
    });

    if (!membership) {
      throw new ForbiddenException('Only group admins can view invites');
    }

    const inviteTokens = await this.inviteTokenModel
      .find({ groupId: new Types.ObjectId(groupId) })
      .populate('groupId')
      .exec();

    const invites: InviteResponseDto[] = [];

    for (const token of inviteTokens) {
      const group = token.groupId as any;
      const baseUrl = process.env.FRONTEND_URL || 'http://localhost:4200';
      const deepLink = `${baseUrl}/join?token=${token.token}`;

      const qrCode = await QRCode.toDataURL(deepLink, {
        width: 256,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
      });

      invites.push({
        token: token.token,
        deepLink,
        qrCode,
        expiresAt: token.expiresAt,
        groupId: group._id.toString(),
        groupName: group.name,
      });
    }

    return invites;
  }

  async revokeInvite(token: string, userId: string): Promise<void> {
    const inviteToken = await this.inviteTokenModel.findOne({ token });
    if (!inviteToken) {
      throw new NotFoundException('Invite token not found');
    }

    // Verify user is admin of the group
    const membership = await this.groupMemberModel.findOne({
      groupId: inviteToken.groupId,
      userId: new Types.ObjectId(userId),
      role: GroupRole.ADMIN,
    });

    if (!membership) {
      throw new ForbiddenException('Only group admins can revoke invites');
    }

    await this.inviteTokenModel.findByIdAndDelete(inviteToken._id);
  }
}
