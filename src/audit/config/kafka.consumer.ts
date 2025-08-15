import { Injectable, OnModuleInit } from '@nestjs/common';
import { Kafka, EachMessagePayload } from 'kafkajs';
import { AuditService } from '../audit.service';

@Injectable()
export class AuditConsumer implements OnModuleInit {
  constructor(private readonly auditService: AuditService) {}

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
          console.warn('Received message with null value, skipping...');
          return;
        }

        const event = JSON.parse(message.value.toString());
        await this.auditService.createAuditLog(event);
      },
    });
  }
}
