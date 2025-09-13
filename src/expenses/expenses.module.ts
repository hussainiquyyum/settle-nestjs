import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ExpensesService } from './expenses.service';
import { ExpensesController } from './expenses.controller';
import { Expense, ExpenseSchema } from '../entities/expense.entity';
import { ExpenseParticipant, ExpenseParticipantSchema } from '../entities/expense-participant.entity';
import { GroupMember, GroupMemberSchema } from '../entities/group-member.entity';
import { User, UserSchema } from '../entities/user.entity';
import { ExpenseAudit, ExpenseAuditSchema } from '../entities/expense-audit.entity';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Expense.name, schema: ExpenseSchema },
      { name: ExpenseParticipant.name, schema: ExpenseParticipantSchema },
      { name: GroupMember.name, schema: GroupMemberSchema },
      { name: User.name, schema: UserSchema },
      { name: ExpenseAudit.name, schema: ExpenseAuditSchema },
    ]),
  ],
  providers: [ExpensesService],
  controllers: [ExpensesController],
  exports: [ExpensesService],
})
export class ExpensesModule {}
