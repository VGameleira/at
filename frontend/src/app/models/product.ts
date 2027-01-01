export interface ProductPayload {
  name: string;
  price: number;
  description: string | null;
  isActive: boolean;
}

export interface Product extends ProductPayload {
  id: number;
}
