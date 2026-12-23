export type ProductCategory =
  | 'laptops'
  | 'smartphones'
  | 'audio'
  | 'wearables'
  | 'accessories';

export type LaptopUseCase = 'business' | 'gaming' | 'creative' | 'everyday';

export type CollectionTag =
  | 'featured'
  | 'best-seller'
  | 'new-arrival'
  | 'special-offer'
  | 'recommended';

export type Model3DType =
  | 'laptop'
  | 'smartphone'
  | 'headphones'
  | 'smartwatch'
  | 'charger'
  | 'keyboard'
  | 'mouse'
  | 'powerbank';

export interface ColorOption {
  id: string;
  name: string;
  hex: string;
  roughness?: number;
  metalness?: number;
}

export interface StorageOption {
  id: string;
  label: string;
  priceDelta: number;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: ProductCategory;
  laptopUseCase?: LaptopUseCase;
  collections: CollectionTag[];
  price: number;
  discountPrice?: number;
  rating: number;
  reviewCount: number;
  stock: number;
  availability: 'In Stock' | 'Low Stock' | 'Pre-Order';
  shortTagline: string;
  description: string;
  image: string;
  gallery: string[];
  /** Optional custom CSS visual framing when reusing shared hero photography */
  imageFocus?: string;
  modelType: Model3DType;
  colors: ColorOption[];
  storageOptions: StorageOption[];
  specs: ProductSpec[];
  highlights: string[];
}

export interface CartItem {
  key: string;
  productId: string;
  colorId: string;
  storageId: string;
  quantity: number;
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  deliveryMethod: 'express' | 'priority' | 'white-glove';
  paymentMethod: 'card' | 'digital' | 'cod';
  items: {
    name: string;
    brand: string;
    colorName: string;
    storageLabel: string;
    quantity: number;
    unitPrice: number;
    image: string;
  }[];
  subtotal: number;
  shipping: number;
  total: number;
  status: 'Confirmed — Preparing Shipment';
}

export interface InfoModalContent {
  title: string;
  subtitle: string;
  sections: { heading: string; body: string }[];
}
