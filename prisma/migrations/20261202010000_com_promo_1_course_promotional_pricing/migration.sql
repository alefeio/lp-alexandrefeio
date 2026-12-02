-- COM-PROMO-1: preço promocional de curso (aditivo; sem ativar promoções nem alterar preços efetivos).
ALTER TABLE "course" ADD COLUMN IF NOT EXISTS "promotionalPriceCents" INTEGER;
ALTER TABLE "course" ADD COLUMN IF NOT EXISTS "promotionEnabled" BOOLEAN NOT NULL DEFAULT false;
