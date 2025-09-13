import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ExportService } from './export.service';
import { ExportController } from './export.controller';
import { Group, GroupSchema } from '../entities/group.entity';
import { GroupMember, GroupMemberSchema } from '../entities/group-member.entity';
import { Expense, ExpenseSchema } from '../entities/expense.entity';
import { ExpenseParticipant, ExpenseParticipantSchema } from '../entities/expense-participant.entity';
import { User, UserSchema } from '../entities/user.entity';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Group.name, schema: GroupSchema },
      { name: GroupMember.name, schema: GroupMemberSchema },
      { name: Expense.name, schema: ExpenseSchema },
      { name: ExpenseParticipant.name, schema: ExpenseParticipantSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  providers: [ExportService],
  controllers: [ExportController],
  exports: [ExportService],
})
export class ExportModule {}
