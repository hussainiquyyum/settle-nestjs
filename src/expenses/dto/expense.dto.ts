import { IsString, IsNumber, IsDateString, IsArray, IsMongoId, IsOptional, Min } from 'class-validator';

export class CreateExpenseDto {
  @IsMongoId()
  groupId: string;

  @IsMongoId()
  payerUserId: string;

  @IsNumber()
  @Min(0.01)
  amount: number;

  @IsString()
  description: string;

  @IsDateString()
  date: string;

  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  participantUserIds?: string[]; // If not provided, will include all group members
}

export class UpdateExpenseDto {
  @IsOptional()
  @IsNumber()
  @Min(0.01)
  amount?: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsDateString()
  date?: string;

  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  participantUserIds?: string[];
}

export class ExpenseResponseDto {
  id: string;
  groupId: string;
  payerUserId: string;
  amount: number;
  description: string;
  date: Date;
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
  participants: ExpenseParticipantResponseDto[];
  payer: {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string;
  };
}

export class ExpenseParticipantResponseDto {
  id: string;
  userId: string;
  share: number;
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string;
  };
}

export class ExpenseSummaryDto {
  totalExpenses: number;
  totalParticipants: number;
  averagePerPerson: number;
  expenses: ExpenseResponseDto[];
}
