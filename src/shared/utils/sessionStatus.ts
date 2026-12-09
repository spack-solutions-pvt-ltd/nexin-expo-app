// TODO(backend): #27. Until the codes are confirmed, 0 and 2 both count as active.
export const SESSION_STATUS = {
  completed: [1],
  active: [0, 2],
} as const;

export type SessionCodeStatus = 'completed' | 'active' | 'failed';

export function sessionStatusOf(code: number): SessionCodeStatus {
  if ((SESSION_STATUS.completed as readonly number[]).includes(code)) return 'completed';
  if ((SESSION_STATUS.active as readonly number[]).includes(code)) return 'active';
  return 'failed';
}
