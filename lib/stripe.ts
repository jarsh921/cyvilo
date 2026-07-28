import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export const STRIPE_PRICE_STANDARD = process.env.STRIPE_PRICE_STANDARD!;
export const STRIPE_COUPON_REFERRAL_50 = process.env.STRIPE_COUPON_REFERRAL_50!;
