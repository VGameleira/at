import { Client } from './client';

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'finished' | 'cancelled';

export interface OrderItemPayload {
  productId: number;
  quantity: number;
}

export interface OrderItem extends OrderItemPayload {
  id: number;
  /** Nome no momento da compra */
  productName: string;
  unitPrice: number;
  total: number;
}

export interface Order {
  id: number;
  clientId: number;
  status: OrderStatus;
  allowedTransitions: OrderStatus[];
  total: number;
  createdAt: string;
  client: Client;
  items: OrderItem[];
}
