import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { getDatabaseConfig } from './config/database.config';
import { AuthModule } from './auth/auth.module';
import { GroupsModule } from './groups/groups.module';
import { ExpensesModule } from './expenses/expenses.module';
import { BalancesModule } from './balances/balances.module';
import { InvitesModule } from './invites/invites.module';
import { ExportModule } from './export/export.module';
import { HealthController } from './health/health.controller';
import { User, UserSchema } from './entities/user.entity';
import { Group, GroupSchema } from './entities/group.entity';
import { GroupMember, GroupMemberSchema } from './entities/group-member.entity';
import { Expense, ExpenseSchema } from './entities/expense.entity';
import { ExpenseParticipant, ExpenseParticipantSchema } from './entities/expense-participant.entity';
import { InviteToken, InviteTokenSchema } from './entities/invite-token.entity';
import { ExpenseAudit, ExpenseAuditSchema } from './entities/expense-audit.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: getDatabaseConfig,
      inject: [ConfigService],
    }),
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Group.name, schema: GroupSchema },
      { name: GroupMember.name, schema: GroupMemberSchema },
      { name: Expense.name, schema: ExpenseSchema },
      { name: ExpenseParticipant.name, schema: ExpenseParticipantSchema },
      { name: InviteToken.name, schema: InviteTokenSchema },
      { name: ExpenseAudit.name, schema: ExpenseAuditSchema },
    ]),
    AuthModule,
    GroupsModule,
    ExpensesModule,
    BalancesModule,
    InvitesModule,
    ExportModule,
  ],
  controllers: [AppController, HealthController],
  providers: [AppService],
})
export class AppModule {}
