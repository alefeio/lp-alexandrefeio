-- COM-PROMO-1.1: snapshot imutável de promoção no item do pedido (aditivo; null = legado / desconhecido).
ALTER TABLE "order_item" ADD COLUMN IF NOT EXISTS "promotionActive" BOOLEAN;
