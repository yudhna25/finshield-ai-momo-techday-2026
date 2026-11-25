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

      const { data, error } = await client
        .from('api_keys_demo')
        .select('id, api_key, key_prefix, rate_limit_per_min, request_count, is_active')
        .eq('api_key', trimmed)
        .eq('is_active', true)
        .maybeSingle<ApiKeyRow>();

      if (error) throw new Error(`Failed to verify API key: ${error.message}`);
      if (!data) return false;

      const { error: updateErr } = await client
        .from('api_keys_demo')
        .update({ request_count: Number(data.request_count) + 1 })
        .eq('id', data.id);

      if (updateErr) throw new Error(`Failed to increment API key usage: ${updateErr.message}`);
      return true;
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
