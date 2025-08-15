import { Module } from '@nestjs/common';
import { AuditService } from './audit.service';
import { AuditConsumer } from './config/kafka.consumer';
import { PrismaService } from 'src/prisma.service';
import { AuditProducer } from './config/kafka.producer';

@Module({
  providers: [AuditService, AuditConsumer, AuditProducer, PrismaService],
  exports: [AuditProducer],
})
export class AuditModule {}
