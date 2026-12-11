import { Injectable } from '@nestjs/common';
import { AccountsService } from '../accounts/accounts.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UserResponse } from './dto/user.response.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accountsService: AccountsService,
  ) {}

  async findByName(name: string): Promise<UserResponse | null> {
    const user = await this.prisma.user.findFirst({
      where: { name },
      select: {
        id: true,
        name: true,
      },
    });

    if (!user) {
      return null;
    }

    const accounts = await this.accountsService.findForUser(user.id);

    return {
      name: user.name,
      accounts,
    };
  }
}
