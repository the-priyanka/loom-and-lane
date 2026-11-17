export type CartLine = { variantId: string; quantity: number };
export type CartDetail = {
  variantId: string; productName: string; slug: string; size: string; color: string;
  imageUrl: string | null; unitPriceCents: number; stock: number; quantity: number;
};
export type CartProblem = { variantId: string; message: string; maxQuantity: number };
