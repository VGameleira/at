export interface User {
  id: number;
  fullName: string | null;
  email: string;
  role: 'ADMIN' | 'OPERATOR';
}
