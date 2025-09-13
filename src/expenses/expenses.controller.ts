import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody, ApiParam } from '@nestjs/swagger';
import { ExpensesService } from './expenses.service';
import { CreateExpenseDto, UpdateExpenseDto, ExpenseResponseDto, ExpenseSummaryDto } from './dto/expense.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Expenses')
@Controller('expenses')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new expense' })
  @ApiResponse({ status: 201, description: 'Expense successfully created', type: ExpenseResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiBody({ type: CreateExpenseDto })
  async createExpense(@Body() createExpenseDto: CreateExpenseDto, @Request() req): Promise<ExpenseResponseDto> {
    return this.expensesService.createExpense(createExpenseDto, req.user._id.toString());
  }

  @Get('group/:groupId')
  @ApiOperation({ summary: 'Get all expenses for a group' })
  @ApiParam({ name: 'groupId', description: 'Group ID' })
  @ApiResponse({ status: 200, description: 'Expenses retrieved successfully', type: ExpenseSummaryDto })
  @ApiResponse({ status: 404, description: 'Group not found' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async getGroupExpenses(@Param('groupId') groupId: string, @Request() req): Promise<ExpenseSummaryDto> {
    return this.expensesService.getGroupExpenses(groupId, req.user._id.toString());
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get expense by ID' })
  @ApiParam({ name: 'id', description: 'Expense ID' })
  @ApiResponse({ status: 200, description: 'Expense retrieved successfully', type: ExpenseResponseDto })
  @ApiResponse({ status: 404, description: 'Expense not found' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async getExpenseById(@Param('id') id: string, @Request() req): Promise<ExpenseResponseDto> {
    return this.expensesService.getExpenseById(id, req.user._id.toString());
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update expense' })
  @ApiParam({ name: 'id', description: 'Expense ID' })
  @ApiResponse({ status: 200, description: 'Expense updated successfully', type: ExpenseResponseDto })
  @ApiResponse({ status: 404, description: 'Expense not found' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiBody({ type: UpdateExpenseDto })
  async updateExpense(
    @Param('id') id: string,
    @Body() updateExpenseDto: UpdateExpenseDto,
    @Request() req
  ): Promise<ExpenseResponseDto> {
    return this.expensesService.updateExpense(id, updateExpenseDto, req.user._id.toString());
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete expense' })
  @ApiParam({ name: 'id', description: 'Expense ID' })
  @ApiResponse({ status: 200, description: 'Expense deleted successfully' })
  @ApiResponse({ status: 404, description: 'Expense not found' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async deleteExpense(@Param('id') id: string, @Request() req): Promise<void> {
    return this.expensesService.deleteExpense(id, req.user._id.toString());
  }
}
