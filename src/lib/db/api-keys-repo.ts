import type { SupabaseClient } from '@supabase/supabase-js';
import type { ApiKeysRepo } from '@/shared/db-interfaces';

interface ApiKeyRow {
  id: string;
  api_key: string;
  key_prefix: string;
  rate_limit_per_min: number;
  request_count: number;
  is_active: boolean;
}

export function createApiKeysRepo(client: SupabaseClient): ApiKeysRepo {
  return {
    async verifyAndIncrement(apiKey: string): Promise<boolean> {
      const trimmed = apiKey.trim();
      if (!trimmed) return false;

      // P2 #9: Atomic SQL increment via increment_api_key_usage RPC (no lost updates under concurrency)
      const { data, error } = await client.rpc('increment_api_key_usage', {
        p_api_key: trimmed,
      });

      if (error) {
        throw new Error(`Failed to verify and increment API key: ${error.message}`);
      }
      return Boolean(data);
    },

    async getKeyStats(
      apiKey: string,
    ): Promise<{ keyPrefix: string; requestCount: number; rateLimitPerMin: number } | null> {
      const trimmed = apiKey.trim();
      if (!trimmed) return null;

      const { data, error } = await client
        .from('api_keys_demo')
        .select('key_prefix, request_count, rate_limit_per_min, is_active')
        .eq('api_key', trimmed)
        .eq('is_active', true)
        .maybeSingle<Pick<ApiKeyRow, 'key_prefix' | 'request_count' | 'rate_limit_per_min' | 'is_active'>>();

      if (error) throw new Error(`Failed to fetch API key stats: ${error.message}`);
      if (!data) return null;

      return {
        keyPrefix: data.key_prefix,
        requestCount: Number(data.request_count),
        rateLimitPerMin: Number(data.rate_limit_per_min),
      };
    },
  };
}
