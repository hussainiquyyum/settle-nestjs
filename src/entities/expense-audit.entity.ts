import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ExpenseAuditDocument = ExpenseAudit & Document;

export enum AuditAction {
  CREATED = 'created',
  UPDATED = 'updated',
  DELETED = 'deleted'
}

@Schema({ timestamps: true })
export class ExpenseAudit {
  @Prop({ type: Types.ObjectId, default: () => new Types.ObjectId() })
  _id: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Expense' })
  expenseId: Types.ObjectId;

  @Prop({ 
    required: true, 
    type: String, 
    enum: AuditAction 
  })
  action: AuditAction;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  byUserId: Types.ObjectId;

  @Prop({ type: Object })
  diff?: any; // Store the changes made

  createdAt: Date;
  updatedAt: Date;
}

export const ExpenseAuditSchema = SchemaFactory.createForClass(ExpenseAudit);
