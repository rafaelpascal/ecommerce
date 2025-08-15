export class CreateAuditDto {
  action: string;
  userId: string;
  details: Record<string, any>;
  ip?: string;
}
