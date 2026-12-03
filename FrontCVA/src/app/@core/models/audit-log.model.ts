export interface AuditLog {
  id: number;
  entityType: string;
  entityId: number;
  action: string;
  oldValue?: string;
  newValue?: string;
  userId?: number;
  userName?: string;
  userEmail?: string;
  ipAddress?: string;
  createdAt: string;
}

export enum AuditAction {
  CREATE        = 'CREATE',
  UPDATE        = 'UPDATE',
  DELETE        = 'DELETE',
  STATUS_CHANGE = 'STATUS_CHANGE',
  SUBMIT        = 'SUBMIT',
  VALIDATE      = 'VALIDATE',
  REJECT        = 'REJECT',
}
