import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type InviteTokenDocument = InviteToken & Document;

@Schema({ timestamps: true })
export class InviteToken {
  @Prop({ type: Types.ObjectId, default: () => new Types.ObjectId() })
  _id: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Group' })
  groupId: Types.ObjectId;

  @Prop({ required: true, unique: true })
  token: string;

  @Prop({ required: true, type: Date })
  expiresAt: Date;

  createdAt: Date;
  updatedAt: Date;
}

export const InviteTokenSchema = SchemaFactory.createForClass(InviteToken);
