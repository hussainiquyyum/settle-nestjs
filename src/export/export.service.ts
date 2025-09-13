import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Group, GroupDocument } from '../entities/group.entity';
import { GroupMember, GroupMemberDocument } from '../entities/group-member.entity';
import { Expense, ExpenseDocument } from '../entities/expense.entity';
import { ExpenseParticipant, ExpenseParticipantDocument } from '../entities/expense-participant.entity';
import { User, UserDocument } from '../entities/user.entity';

@Injectable()
export class ExportService {
  constructor(
    @InjectModel(Group.name) private groupModel: Model<GroupDocument>,
    @InjectModel(GroupMember.name) private groupMemberModel: Model<GroupMemberDocument>,
    @InjectModel(Expense.name) private expenseModel: Model<ExpenseDocument>,
    @InjectModel(ExpenseParticipant.name) private expenseParticipantModel: Model<ExpenseParticipantDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  async exportGroupReport(groupId: string, userId: string, format: 'csv' | 'txt' = 'csv'): Promise<string> {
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

    // Get all non-deleted expenses
    const expenses = await this.expenseModel
      .find({
        groupId: new Types.ObjectId(groupId),
        deletedAt: { $exists: false }
      })
      .populate('payerUserId')
      .sort({ date: -1, createdAt: -1 })
      .exec();

    // Get all expense participants
    const expenseParticipants = await this.expenseParticipantModel
      .find({
        expenseId: { $in: expenses.map(expense => expense._id) }
      })
      .populate('userId')
      .exec();

    if (format === 'csv') {
      return this.generateCSVReport(group, groupMembers, expenses, expenseParticipants);
    } else {
      return this.generateTextReport(group, groupMembers, expenses, expenseParticipants);
    }
  }

  private generateCSVReport(
    group: GroupDocument,
    groupMembers: any[],
    expenses: ExpenseDocument[],
    expenseParticipants: any[]
  ): string {
    let csv = '';

    // Group header
    csv += `Group Report: ${group.name}\n`;
    csv += `Currency: ${group.currency}\n`;
    csv += `Generated: ${new Date().toISOString()}\n`;
    csv += `\n`;

    // Expenses section
    csv += 'EXPENSES\n';
    csv += 'Date,Description,Amount,Paid By,Participants\n';

    for (const expense of expenses) {
      const participants = expenseParticipants
        .filter(p => p.expenseId.toString() === expense._id.toString())
        .map(p => (p.userId as any).name)
        .join('; ');

      csv += `"${expense.date.toISOString().split('T')[0]}","${expense.description}","${expense.amount}","${(expense.payerUserId as any).name}","${participants}"\n`;
    }

    csv += '\n';

    // Balances section
    csv += 'MEMBER BALANCES\n';
    csv += 'Name,Email,Total Paid,Total Owed,Net Balance\n';

    const memberBalances = this.calculateMemberBalances(groupMembers, expenses, expenseParticipants);
    for (const balance of memberBalances) {
      csv += `"${balance.userName}","${balance.userEmail}","${balance.totalPaid}","${balance.totalOwed}","${balance.netBalance}"\n`;
    }

    csv += '\n';

    // Summary
    const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    const totalMembers = groupMembers.length;
    const averagePerPerson = totalMembers > 0 ? totalExpenses / totalMembers : 0;

    csv += 'SUMMARY\n';
    csv += `Total Expenses,${totalExpenses}\n`;
    csv += `Total Members,${totalMembers}\n`;
    csv += `Average per Person,${averagePerPerson}\n`;

    return csv;
  }

  private generateTextReport(
    group: GroupDocument,
    groupMembers: any[],
    expenses: ExpenseDocument[],
    expenseParticipants: any[]
  ): string {
    let report = '';

    // Group header
    report += `========================================\n`;
    report += `GROUP REPORT: ${group.name.toUpperCase()}\n`;
    report += `========================================\n`;
    report += `Currency: ${group.currency}\n`;
    report += `Generated: ${new Date().toLocaleString()}\n`;
    report += `\n`;

    // Expenses section
    report += `EXPENSES (${expenses.length} total)\n`;
    report += `----------------------------------------\n`;

    if (expenses.length === 0) {
      report += `No expenses recorded.\n\n`;
    } else {
      for (const expense of expenses) {
        const participants = expenseParticipants
          .filter(p => p.expenseId.toString() === expense._id.toString())
          .map(p => (p.userId as any).name)
          .join(', ');

        report += `${expense.date.toISOString().split('T')[0]} - ${expense.description}\n`;
        report += `  Amount: ${expense.amount} ${group.currency}\n`;
        report += `  Paid by: ${(expense.payerUserId as any).name}\n`;
        report += `  Participants: ${participants}\n\n`;
      }
    }

    // Balances section
    report += `MEMBER BALANCES\n`;
    report += `----------------------------------------\n`;

    const memberBalances = this.calculateMemberBalances(groupMembers, expenses, expenseParticipants);
    for (const balance of memberBalances) {
      const status = balance.netBalance > 0 ? 'owed' : balance.netBalance < 0 ? 'owes' : 'settled';
      const amount = Math.abs(balance.netBalance);
      
      report += `${balance.userName} (${balance.userEmail})\n`;
      report += `  Total Paid: ${balance.totalPaid} ${group.currency}\n`;
      report += `  Total Owed: ${balance.totalOwed} ${group.currency}\n`;
      report += `  Net Balance: ${balance.netBalance} ${group.currency} (${status} ${amount} ${group.currency})\n\n`;
    }

    // Summary
    const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    const totalMembers = groupMembers.length;
    const averagePerPerson = totalMembers > 0 ? totalExpenses / totalMembers : 0;

    report += `SUMMARY\n`;
    report += `----------------------------------------\n`;
    report += `Total Expenses: ${totalExpenses} ${group.currency}\n`;
    report += `Total Members: ${totalMembers}\n`;
    report += `Average per Person: ${averagePerPerson.toFixed(2)} ${group.currency}\n`;

    return report;
  }

  private calculateMemberBalances(
    groupMembers: any[],
    expenses: ExpenseDocument[],
    expenseParticipants: any[]
  ): Array<{
    userName: string;
    userEmail: string;
    totalPaid: number;
    totalOwed: number;
    netBalance: number;
  }> {
    const balances = new Map<string, {
      totalPaid: number;
      totalOwed: number;
      userName: string;
      userEmail: string;
    }>();

    // Initialize balances for all members
    groupMembers.forEach(member => {
      balances.set(member.userId._id.toString(), {
        totalPaid: 0,
        totalOwed: 0,
        userName: member.userId.name,
        userEmail: member.userId.email,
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

    // Convert to array and calculate net balance
    return Array.from(balances.values()).map(balance => ({
      ...balance,
      netBalance: balance.totalPaid - balance.totalOwed,
    }));
  }
}
