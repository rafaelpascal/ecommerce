import { Injectable, OnModuleInit } from '@nestjs/common';
import { Kafka, EachMessagePayload } from 'kafkajs';
import { AuditService } from '../audit.service';
import { AppLogger } from '../../logger/logger.service';

@Injectable()
export class AuditConsumer implements OnModuleInit {
  /**
   * Constructs a new instance of the AuditConsumer class.
   *
   * @param {AuditService} auditService - The audit service.
   * @param {AppLogger} logger - The logger service.
   */
  constructor(
    private readonly auditService: AuditService,
    private readonly logger: AppLogger,
  ) {}

  /**
   * Initializes the Kafka consumer on module start.
   * Waits for 5 seconds before starting.
   * Subscribes to the 'audit.log' topic and processes each message.
   *
   * @returns Promise<void>
   */
  async onModuleInit() {
    await new Promise((res) => setTimeout(res, 5000));
    const kafka = new Kafka({
      clientId: 'audit-service',
      brokers: [process.env.KAFKA_BROKER || 'localhost:9092'],
    });

    const consumer = kafka.consumer({ groupId: 'audit-group' });
    await consumer.connect();
    await consumer.subscribe({ topic: 'audit.log', fromBeginning: true });

    await consumer.run({
      eachMessage: async ({ message }: EachMessagePayload) => {
        if (!message.value) {
          this.logger.warn('Received message with null value, skipping...');
          return;
        }

        const event = JSON.parse(message.value.toString());
        this.logger.log(`Processing audit log: ${JSON.stringify(event)}`);
        await this.auditService.createAuditLog(event);
      },
    });
  }
}
