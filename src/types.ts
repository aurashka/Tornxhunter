export interface TornItem {
  name: string;
  description: string;
  type: string;
  buy_price: number;
  sell_price: number;
  market_value: number;
  circulation: number;
  image: string;
}

export interface PlayerIntel {
  level: number;
  age: number;
  last_action: {
    status: 'Online' | 'Idle' | 'Offline';
    timestamp: number;
    relative: string;
  };
  status: {
    description: string;
    state: 'Okay' | 'Hospital' | 'Abroad' | 'Jail' | 'Travel';
    color: string;
    until: number;
  };
}

export interface MarketListing {
  ID: number;
  cost: number;
  quantity: number;
  seller?: number;
  sellerName?: string;
  source?: 'Bazaar' | 'ItemMarket';
  intel?: PlayerIntel;
  updatedAt?: number;
}

export interface MarketData {
  bazaar?: MarketListing[];
  itemmarket?: MarketListing[];
}

export interface TornItemsResponse {
  items: Record<string, TornItem>;
  error?: {
    code: number;
    error: string;
  };
}

export interface TornMarketResponse {
  bazaar?: MarketListing[] | Record<string, MarketListing>;
  itemmarket?: MarketListing[] | Record<string, MarketListing>;
  error?: {
    code: number;
    error: string;
  };
}

export interface Weav3rListing {
  item_id: number;
  player_id: number;
  player_name: string;
  quantity: number;
  price: number;
  content_updated: number;
}

export interface Weav3rMarketResponse {
  item_id: number;
  item_name: string;
  market_price: number;
  bazaar_average: number;
  total_listings: number;
  listings: Weav3rListing[];
}

export interface ComparisonResult {
  itemId: string;
  itemName: string;
  marketValue: number;
  lastUpdate: string;
  bazaarList: (MarketListing & { sellerName?: string, source?: 'Bazaar' | 'ItemMarket' })[];
}
