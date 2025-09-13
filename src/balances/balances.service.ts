import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Group, GroupDocument } from '../entities/group.entity';
import { GroupMember, GroupMemberDocument } from '../entities/group-member.entity';
import { Expense, ExpenseDocument } from '../entities/expense.entity';
import { ExpenseParticipant, ExpenseParticipantDocument } from '../entities/expense-participant.entity';
import { User, UserDocument } from '../entities/user.entity';
import { BalanceDto, SettlementDto, GroupBalancesDto } from './dto/balance.dto';

@Injectable()
export class BalancesService {
  constructor(
    @InjectModel(Group.name) private groupModel: Model<GroupDocument>,
    @InjectModel(GroupMember.name) private groupMemberModel: Model<GroupMemberDocument>,
    @InjectModel(Expense.name) private expenseModel: Model<ExpenseDocument>,
    @InjectModel(ExpenseParticipant.name) private expenseParticipantModel: Model<ExpenseParticipantDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  async getGroupBalances(groupId: string, userId: string): Promise<GroupBalancesDto> {
    // Verify user is a member of the group
    const membership = await this.groupMemberModel.findOne({
      groupId: new Types.ObjectId(groupId),
      userId: new Types.ObjectId(userId),
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this group');
    }

    // Get group details
    const group = await this.groupModel.findById(groupId);
    if (!group) {
      throw new NotFoundException('Group not found');
    }

    // Get all group members
    const groupMembers = await this.groupMemberModel
      .find({ groupId: new Types.ObjectId(groupId) })
      .populate('userId')
      .exec();

    // Get all non-deleted expenses for the group
    const expenses = await this.expenseModel
      .find({
        groupId: new Types.ObjectId(groupId),
        deletedAt: { $exists: false }
      })
      .populate('payerUserId')
      .exec();

    // Get all expense participants
    const expenseParticipants = await this.expenseParticipantModel
      .find({
        expenseId: { $in: expenses.map(expense => expense._id) }
      })
      .populate('userId')
      .exec();

    // Calculate balances for each member
    const balances = await this.calculateMemberBalances(groupMembers, expenses, expenseParticipants);
    
    // Calculate optimal settlements
    const settlements = this.calculateOptimalSettlements(balances);

    // Calculate summary
    const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    const totalMembers = groupMembers.length;
    const averagePerPerson = totalMembers > 0 ? totalExpenses / totalMembers : 0;
    const netBalance = balances.reduce((sum, balance) => sum + balance.netBalance, 0);

    return {
      groupId: group._id.toString(),
      groupName: group.name,
      currency: group.currency,
      totalExpenses,
      balances,
      settlements,
      summary: {
        totalMembers,
        totalExpenses,
        averagePerPerson,
        netBalance: Math.round(netBalance * 100) / 100, // Round to 2 decimal places
      },
    };
  }

  private async calculateMemberBalances(
    groupMembers: any[],
    expenses: ExpenseDocument[],
    expenseParticipants: any[]
  ): Promise<BalanceDto[]> {
    const balances = new Map<string, {
      totalPaid: number;
      totalOwed: number;
      user: any;
    }>();

    // Initialize balances for all members
    groupMembers.forEach(member => {
      balances.set(member.userId._id.toString(), {
        totalPaid: 0,
        totalOwed: 0,
        user: member.userId,
      });
    });

    // Calculate what each person paid
    expenses.forEach(expense => {
      const payerId = expense.payerUserId._id.toString();
      const balance = balances.get(payerId);
      if (balance) {
        balance.totalPaid += expense.amount;
      }
    });

    // Calculate what each person owes
    expenseParticipants.forEach(participant => {
      const participantId = participant.userId._id.toString();
      const expense = expenses.find(e => e._id.toString() === participant.expenseId.toString());
      
      if (expense) {
        const balance = balances.get(participantId);
        if (balance) {
          const shareAmount = expense.amount * participant.share;
          balance.totalOwed += shareAmount;
        }
      }
    });

    // Convert to BalanceDto array
    return Array.from(balances.values()).map(balance => ({
      userId: balance.user._id.toString(),
      userName: balance.user.name,
      userEmail: balance.user.email,
      userAvatarUrl: balance.user.avatarUrl,
      netBalance: balance.totalPaid - balance.totalOwed,
      totalPaid: balance.totalPaid,
      totalOwed: balance.totalOwed,
    }));
  }

  private calculateOptimalSettlements(balances: BalanceDto[]): SettlementDto[] {
    const settlements: SettlementDto[] = [];
    const balancesCopy = balances.map(b => ({ ...b }));

    // Sort balances: creditors (positive) first, then debtors (negative)
    balancesCopy.sort((a, b) => b.netBalance - a.netBalance);

    let i = 0; // creditor index
    let j = balancesCopy.length - 1; // debtor index

    while (i < j) {
      const creditor = balancesCopy[i];
      const debtor = balancesCopy[j];

      // If creditor is not owed anything or debtor doesn't owe anything, we're done
      if (creditor.netBalance <= 0 || debtor.netBalance >= 0) {
        break;
      }

      // Calculate settlement amount
      const settlementAmount = Math.min(creditor.netBalance, Math.abs(debtor.netBalance));

      if (settlementAmount > 0.01) { // Only create settlements for amounts > 1 cent
        settlements.push({
          fromUserId: debtor.userId,
          fromUserName: debtor.userName,
          toUserId: creditor.userId,
          toUserName: creditor.userName,
          amount: Math.round(settlementAmount * 100) / 100, // Round to 2 decimal places
        });

        // Update balances
        creditor.netBalance -= settlementAmount;
        debtor.netBalance += settlementAmount;
      }

      // Move to next creditor or debtor
      if (Math.abs(creditor.netBalance) < 0.01) {
        i++;
      }
      if (Math.abs(debtor.netBalance) < 0.01) {
        j--;
      }
    }

    return settlements;
  }
}
