export interface ClientPayload {
  name: string;
  phone: string;
  email: string | null;
}

export interface Client extends ClientPayload {
  id: number;
}
