import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma.service';
import { CreateAuditDto } from './dto/create-audit.dto';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  /**
   * Creates a new audit log entry.
   *
   * @param {CreateAuditDto} data - The data for the new audit log entry.
   * @returns {Promise<AuditLog>} A promise that resolves to the newly created audit log entry.
   */
  async createAuditLog(data: CreateAuditDto) {
    return await this.prisma.auditLog.create({ data });
  }
}
