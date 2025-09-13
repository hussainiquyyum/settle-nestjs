import { IsString, IsMongoId } from 'class-validator';

export class CreateInviteDto {
  @IsMongoId()
  groupId: string;
}

export class InviteResponseDto {
  token: string;
  deepLink: string;
  qrCode: string; // Base64 encoded QR code image
  expiresAt: Date;
  groupId: string;
  groupName: string;
}

export class AcceptInviteDto {
  @IsString()
  token: string;
}

export class AcceptInviteResponseDto {
  success: boolean;
  groupId: string;
  groupName: string;
  message: string;
}
