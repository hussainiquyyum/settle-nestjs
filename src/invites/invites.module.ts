import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { InvitesService } from './invites.service';
import { InvitesController } from './invites.controller';
import { Group, GroupSchema } from '../entities/group.entity';
import { GroupMember, GroupMemberSchema } from '../entities/group-member.entity';
import { InviteToken, InviteTokenSchema } from '../entities/invite-token.entity';
import { User, UserSchema } from '../entities/user.entity';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Group.name, schema: GroupSchema },
      { name: GroupMember.name, schema: GroupMemberSchema },
      { name: InviteToken.name, schema: InviteTokenSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  providers: [InvitesService],
  controllers: [InvitesController],
  exports: [InvitesService],
})
export class InvitesModule {}
