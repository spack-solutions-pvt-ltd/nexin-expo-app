export const initial = (name: string) => (name.trim().match(/[a-z0-9]/i)?.[0] ?? '').toUpperCase();
