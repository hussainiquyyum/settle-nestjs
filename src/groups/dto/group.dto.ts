import { IsString, IsOptional, IsDateString, IsEnum, IsArray, IsMongoId } from 'class-validator';
import { GroupRole } from '../../entities/group-member.entity';

export class CreateGroupDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  currency?: string = 'USD';

  @IsOptional()
  @IsDateString()
  tripStartDate?: string;

  @IsOptional()
  @IsDateString()
  tripEndDate?: string;
}

export class UpdateGroupDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsDateString()
  tripStartDate?: string;

  @IsOptional()
  @IsDateString()
  tripEndDate?: string;
}

export class GroupResponseDto {
  id: string;
  name: string;
  currency: string;
  tripStartDate?: Date;
  tripEndDate?: Date;
  createdByUserId: string;
  createdAt: Date;
  updatedAt: Date;
  members: GroupMemberResponseDto[];
}

export class GroupMemberResponseDto {
  id: string;
  userId: string;
  role: GroupRole;
  joinedAt: Date;
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string;
  };
}

export class AddMemberDto {
  @IsMongoId()
  userId: string;

  @IsOptional()
  @IsEnum(GroupRole)
  role?: GroupRole = GroupRole.MEMBER;
}
