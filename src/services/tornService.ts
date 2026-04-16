import { TornItemsResponse, TornMarketResponse, Weav3rMarketResponse } from "../types";

const PROXY_URL = "/api/torn";

export const tornService = {
  async getItems(apiKey: string): Promise<TornItemsResponse> {
    const response = await fetch(`${PROXY_URL}/torn/?selections=items&key=${apiKey}`);
    if (!response.ok) throw new Error("Failed to fetch items");
    return response.json();
  },

  async getMarketData(itemId: string, apiKey: string): Promise<TornMarketResponse> {
    // Using Torn API v2 as requested
    const response = await fetch(`${PROXY_URL}/v2/market/?selections=bazaar,itemmarket&id=${itemId}&key=${apiKey}`);
    if (!response.ok) throw new Error("Failed to fetch market data");
    return response.json();
  },

  async getWeav3rMarketData(itemId: string): Promise<Weav3rMarketResponse> {
    const response = await fetch(`/api/marketplace/${itemId}`);
    if (!response.ok) throw new Error("Failed to fetch Weav3r market data");
    return response.json();
  },

  async getSellerName(sellerId: number, apiKey: string): Promise<string> {
    const response = await fetch(`${PROXY_URL}/user/${sellerId}?selections=profile&key=${apiKey}`);
    if (!response.ok) throw new Error("Failed to fetch seller profile");
    const data = await response.json();
    return data.name || `User ${sellerId}`;
  },

  async getPlayerProfile(playerId: number, apiKey: string): Promise<any> {
    const response = await fetch(`${PROXY_URL}/user/${playerId}?selections=profile&key=${apiKey}`);
    if (!response.ok) throw new Error("Failed to fetch player profile");
    return response.json();
  }
};
