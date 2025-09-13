export class BalanceDto {
  userId: string;
  userName: string;
  userEmail: string;
  userAvatarUrl?: string;
  netBalance: number; // Positive means they are owed money, negative means they owe money
  totalPaid: number;
  totalOwed: number;
}

export class SettlementDto {
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  amount: number;
}

export class GroupBalancesDto {
  groupId: string;
  groupName: string;
  currency: string;
  totalExpenses: number;
  balances: BalanceDto[];
  settlements: SettlementDto[];
  summary: {
    totalMembers: number;
    totalExpenses: number;
    averagePerPerson: number;
    netBalance: number; // Should always be 0
  };
}
