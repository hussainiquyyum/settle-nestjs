import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BalancesService } from './balances.service';
import { BalancesController } from './balances.controller';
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
  providers: [BalancesService],
  controllers: [BalancesController],
  exports: [BalancesService],
})
export class BalancesModule {}
