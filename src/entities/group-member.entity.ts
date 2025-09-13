import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type GroupMemberDocument = GroupMember & Document;

export enum GroupRole {
  ADMIN = 'admin',
  MEMBER = 'member'
}

@Schema({ timestamps: true })
export class GroupMember {
  @Prop({ type: Types.ObjectId, default: () => new Types.ObjectId() })
  _id: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Group' })
  groupId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  userId: Types.ObjectId;

  @Prop({ 
    type: String, 
    enum: GroupRole, 
    default: GroupRole.MEMBER 
  })
  role: GroupRole;

  @Prop({ default: Date.now })
  joinedAt: Date;
}

export const GroupMemberSchema = SchemaFactory.createForClass(GroupMember);
