// 📦 MODÈLES DE DONNÉES - Exemples TypeScript

/**
 * Exemple de modèle User (Utilisateur)
 */
export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'user' | 'guest';
  avatar?: string;
  createdAt: Date;
  updatedAt?: Date;
}

/**
 * Exemple de modèle Product (Produit)
 */
export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  inStock: boolean;
  imageUrl?: string;
  tags?: string[];
}

/**
 * Exemple de modèle Order (Commande)
 */
export interface Order {
  id: number;
  userId: number;
  products: OrderItem[];
  total: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  orderDate: Date;
  deliveryAddress: Address;
}

export interface OrderItem {
  productId: number;
  productName: string;
  quantity: number;
  price: number;
}

export interface Address {
  street: string;
  city: string;
  postalCode: string;
  country: string;
}

/**
 * Exemple de réponse API paginée
 */
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

/**
 * Exemple de réponse API standard
 */
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

// 💡 UTILISATION dans un composant:
/*

import { User } from '../../@core/models';

export class MyComponent {
  users: User[] = [];
  currentUser: User;

  // ...
}

*/
