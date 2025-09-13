import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ExpenseParticipantDocument = ExpenseParticipant & Document;

@Schema()
export class ExpenseParticipant {
  @Prop({ type: Types.ObjectId, default: () => new Types.ObjectId() })
  _id: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Expense' })
  expenseId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  userId: Types.ObjectId;

  @Prop({ type: Number, default: 1 })
  share: number; // For equal split, this will be 1/number of participants
}

export const ExpenseParticipantSchema = SchemaFactory.createForClass(ExpenseParticipant);
