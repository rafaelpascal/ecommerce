import { Module } from '@nestjs/common';
import { AuditService } from './audit.service';
import { AuditConsumer } from './config/kafka.consumer';
import { PrismaService } from 'src/prisma.service';
import { AuditProducer } from './config/kafka.producer';
import { LoggerModule } from 'src/logger/logger.module';

@Module({
  imports: [LoggerModule],
  providers: [
    AuditService,
    LoggerModule,
    AuditConsumer,
    AuditProducer,
    PrismaService,
  ],
  exports: [AuditProducer, LoggerModule],
})
export class AuditModule {}
