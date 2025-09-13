import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Expense, ExpenseDocument } from '../entities/expense.entity';
import { ExpenseParticipant, ExpenseParticipantDocument } from '../entities/expense-participant.entity';
import { GroupMember, GroupMemberDocument, GroupRole } from '../entities/group-member.entity';
import { User, UserDocument } from '../entities/user.entity';
import { ExpenseAudit, ExpenseAuditDocument, AuditAction } from '../entities/expense-audit.entity';
import { CreateExpenseDto, UpdateExpenseDto, ExpenseResponseDto, ExpenseSummaryDto } from './dto/expense.dto';

@Injectable()
export class ExpensesService {
  constructor(
    @InjectModel(Expense.name) private expenseModel: Model<ExpenseDocument>,
    @InjectModel(ExpenseParticipant.name) private expenseParticipantModel: Model<ExpenseParticipantDocument>,
    @InjectModel(GroupMember.name) private groupMemberModel: Model<GroupMemberDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(ExpenseAudit.name) private expenseAuditModel: Model<ExpenseAuditDocument>,
  ) {}

  async createExpense(createExpenseDto: CreateExpenseDto, userId: string): Promise<ExpenseResponseDto> {
    // Verify user is a member of the group
    const membership = await this.groupMemberModel.findOne({
      groupId: new Types.ObjectId(createExpenseDto.groupId),
      userId: new Types.ObjectId(userId),
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this group');
    }

    // Verify payer is a member of the group
    const payerMembership = await this.groupMemberModel.findOne({
      groupId: new Types.ObjectId(createExpenseDto.groupId),
      userId: new Types.ObjectId(createExpenseDto.payerUserId),
    });

    if (!payerMembership) {
      throw new BadRequestException('Payer must be a member of the group');
    }

    // Get participants (default to all group members if not specified)
    let participantUserIds = createExpenseDto.participantUserIds;
    if (!participantUserIds || participantUserIds.length === 0) {
      const groupMembers = await this.groupMemberModel.find({
        groupId: new Types.ObjectId(createExpenseDto.groupId),
      });
      participantUserIds = groupMembers.map(member => member.userId.toString());
    }

    // Verify all participants are group members
    const participantMemberships = await this.groupMemberModel.find({
      groupId: new Types.ObjectId(createExpenseDto.groupId),
      userId: { $in: participantUserIds.map(id => new Types.ObjectId(id)) },
    });

    if (participantMemberships.length !== participantUserIds.length) {
      throw new BadRequestException('All participants must be members of the group');
    }

    // Create expense
    const expense = new this.expenseModel({
      groupId: new Types.ObjectId(createExpenseDto.groupId),
      payerUserId: new Types.ObjectId(createExpenseDto.payerUserId),
      amount: createExpenseDto.amount,
      description: createExpenseDto.description,
      date: new Date(createExpenseDto.date),
      createdByUserId: new Types.ObjectId(userId),
    });

    const savedExpense = await expense.save();

    // Create participants with equal split
    const sharePerPerson = 1 / participantUserIds.length;
    const participants = participantUserIds.map(participantUserId => ({
      expenseId: savedExpense._id,
      userId: new Types.ObjectId(participantUserId),
      share: sharePerPerson,
    }));

    await this.expenseParticipantModel.insertMany(participants);

    // Create audit log
    await this.expenseAuditModel.create({
      expenseId: savedExpense._id,
      action: AuditAction.CREATED,
      byUserId: new Types.ObjectId(userId),
    });

    return this.getExpenseById(savedExpense._id.toString(), userId);
  }

  async getGroupExpenses(groupId: string, userId: string): Promise<ExpenseSummaryDto> {
    // Verify user is a member of the group
    const membership = await this.groupMemberModel.findOne({
      groupId: new Types.ObjectId(groupId),
      userId: new Types.ObjectId(userId),
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this group');
    }

    const expenses = await this.expenseModel
      .find({ 
        groupId: new Types.ObjectId(groupId),
        deletedAt: { $exists: false }
      })
      .populate('payerUserId')
      .sort({ date: -1, createdAt: -1 })
      .exec();

    const expensesWithParticipants = await Promise.all(
      expenses.map(expense => this.formatExpenseResponse(expense))
    );

    const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    const totalParticipants = await this.groupMemberModel.countDocuments({
      groupId: new Types.ObjectId(groupId),
    });
    const averagePerPerson = totalParticipants > 0 ? totalExpenses / totalParticipants : 0;

    return {
      totalExpenses,
      totalParticipants,
      averagePerPerson,
      expenses: expensesWithParticipants,
    };
  }

  async getExpenseById(expenseId: string, userId: string): Promise<ExpenseResponseDto> {
    const expense = await this.expenseModel
      .findById(expenseId)
      .populate('payerUserId')
      .exec();

    if (!expense || expense.deletedAt) {
      throw new NotFoundException('Expense not found');
    }

    // Verify user is a member of the group
    const membership = await this.groupMemberModel.findOne({
      groupId: expense.groupId,
      userId: new Types.ObjectId(userId),
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this group');
    }

    return this.formatExpenseResponse(expense);
  }

  async updateExpense(expenseId: string, updateExpenseDto: UpdateExpenseDto, userId: string): Promise<ExpenseResponseDto> {
    const expense = await this.expenseModel.findById(expenseId);

    if (!expense || expense.deletedAt) {
      throw new NotFoundException('Expense not found');
    }

    // Verify user is a member of the group
    const membership = await this.groupMemberModel.findOne({
      groupId: expense.groupId,
      userId: new Types.ObjectId(userId),
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this group');
    }

    // Check if user can edit (creator or admin)
    const isAdmin = membership.role === GroupRole.ADMIN;
    const isCreator = expense.createdByUserId.toString() === userId;

    if (!isAdmin && !isCreator) {
      throw new ForbiddenException('You can only edit your own expenses');
    }

    // Store old values for audit
    const oldValues = {
      amount: expense.amount,
      description: expense.description,
      date: expense.date,
    };

    // Update expense
    const updatedExpense = await this.expenseModel.findByIdAndUpdate(
      expenseId,
      {
        ...updateExpenseDto,
        updatedAt: new Date(),
      },
      { new: true }
    ).populate('payerUserId');

    if (!updatedExpense) {
      throw new NotFoundException('Expense not found');
    }

    // Update participants if participantUserIds provided
    if (updateExpenseDto.participantUserIds) {
      // Remove old participants
      await this.expenseParticipantModel.deleteMany({
        expenseId: new Types.ObjectId(expenseId),
      });

      // Add new participants with equal split
      const sharePerPerson = 1 / updateExpenseDto.participantUserIds.length;
      const participants = updateExpenseDto.participantUserIds.map(participantUserId => ({
        expenseId: new Types.ObjectId(expenseId),
        userId: new Types.ObjectId(participantUserId),
        share: sharePerPerson,
      }));

      await this.expenseParticipantModel.insertMany(participants);
    }

    // Create audit log
    await this.expenseAuditModel.create({
      expenseId: new Types.ObjectId(expenseId),
      action: AuditAction.UPDATED,
      byUserId: new Types.ObjectId(userId),
      diff: {
        old: oldValues,
        new: {
          amount: updatedExpense.amount,
          description: updatedExpense.description,
          date: updatedExpense.date,
        },
      },
    });

    return this.formatExpenseResponse(updatedExpense);
  }

  async deleteExpense(expenseId: string, userId: string): Promise<void> {
    const expense = await this.expenseModel.findById(expenseId);

    if (!expense || expense.deletedAt) {
      throw new NotFoundException('Expense not found');
    }

    // Verify user is a member of the group
    const membership = await this.groupMemberModel.findOne({
      groupId: expense.groupId,
      userId: new Types.ObjectId(userId),
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this group');
    }

    // Check if user can delete (creator or admin)
    const isAdmin = membership.role === GroupRole.ADMIN;
    const isCreator = expense.createdByUserId.toString() === userId;

    if (!isAdmin && !isCreator) {
      throw new ForbiddenException('You can only delete your own expenses');
    }

    // Soft delete
    await this.expenseModel.findByIdAndUpdate(expenseId, {
      deletedAt: new Date(),
      updatedAt: new Date(),
    });

    // Create audit log
    await this.expenseAuditModel.create({
      expenseId: new Types.ObjectId(expenseId),
      action: AuditAction.DELETED,
      byUserId: new Types.ObjectId(userId),
    });
  }

  private async formatExpenseResponse(expense: ExpenseDocument): Promise<ExpenseResponseDto> {
    const participants = await this.expenseParticipantModel
      .find({ expenseId: expense._id })
      .populate('userId', 'name email avatarUrl')
      .exec();

    const formattedParticipants = participants.map(participant => ({
      id: participant._id.toString(),
      userId: participant.userId._id.toString(),
      share: participant.share,
      user: {
        id: participant.userId._id.toString(),
        name: (participant.userId as any).name,
        email: (participant.userId as any).email,
        avatarUrl: (participant.userId as any).avatarUrl,
      },
    }));

    return {
      id: expense._id.toString(),
      groupId: expense.groupId.toString(),
      payerUserId: expense.payerUserId._id.toString(),
      amount: expense.amount,
      description: expense.description,
      date: expense.date,
      createdByUserId: expense.createdByUserId.toString(),
      createdAt: expense.createdAt,
      updatedAt: expense.updatedAt,
      participants: formattedParticipants,
      payer: {
        id: expense.payerUserId._id.toString(),
        name: (expense.payerUserId as any).name,
        email: (expense.payerUserId as any).email,
        avatarUrl: (expense.payerUserId as any).avatarUrl,
      },
    };
  }
}
