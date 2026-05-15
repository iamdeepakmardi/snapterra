// TypeScript has a strict definition for NODE_ENV ("development" | "production" | "test").
// Since we are using custom values like "live_mode" and "test_mode" for Dodo Payments, 
// we cast to string to allow these comparisons.

const nodeEnv = process.env.NODE_ENV as string;

export const isProduction = nodeEnv === "production" || nodeEnv === "live_mode";

export const dodoEnvironment = 
  nodeEnv === "live_mode" || nodeEnv === "production" 
    ? "live_mode" 
    : "test_mode";
