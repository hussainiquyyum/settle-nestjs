import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type GroupDocument = Group & Document;

@Schema({ timestamps: true })
export class Group {
  @Prop({ type: Types.ObjectId, default: () => new Types.ObjectId() })
  _id: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop({ default: 'USD' })
  currency: string;

  @Prop()
  tripStartDate?: Date;

  @Prop()
  tripEndDate?: Date;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  createdByUserId: Types.ObjectId;

  createdAt: Date;
  updatedAt: Date;
}

export const GroupSchema = SchemaFactory.createForClass(Group);
