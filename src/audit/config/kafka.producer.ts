import { Injectable, OnModuleInit } from '@nestjs/common';
import { Kafka, Producer } from 'kafkajs';

@Injectable()
export class AuditProducer implements OnModuleInit {
  private producer: Producer;

  /**
   * Initializes the Kafka producer on module start.
   * Creates a Kafka client and producer instance, and connects to the Kafka broker.
   *
   * @returns Promise<void>
   */
  async onModuleInit() {
    const kafka = new Kafka({
      clientId: 'auth-service',
      brokers: [process.env.KAFKA_BROKER || 'localhost:9092'],
    });

    this.producer = kafka.producer();
    await this.producer.connect();
  }

  async emitLog(
    action: string,
    userId: string,
    details: Record<string, any>,
    ip?: string,
  ) {
    await this.producer.send({
      topic: 'audit.log',
      messages: [
        {
          value: JSON.stringify({ action, userId, details, ip }),
        },
      ],
    });
  }
}
