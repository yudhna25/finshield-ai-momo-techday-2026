import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { resolveSurfaceConfig, resolveSurfaceTheme } from '@/components/shared/surface-theme';
import { normalizeBboxStyle } from '@/components/shield/ReceiptForensicsOverlay';
import { layoutEntityGraphNodes } from '@/components/ops/graph-layout';

describe('ADR-006 World-Class ZEN Kaiz Design System Contracts', () => {
  it('enforces Adaptive Dual-Geometry and locks /guardian/* permanently to Light AAA mode', () => {
    const consumer = resolveSurfaceConfig('/');
    expect(consumer).toEqual({
      role: 'consumer',
      defaultTheme: 'dark',
      radius: 'rounded',
      density: 'comfortable',
      allowThemeToggle: true,
    });

    const guardian = resolveSurfaceConfig('/guardian/sample-token-123');
    expect(guardian).toEqual({
      role: 'guardian',
      defaultTheme: 'light',
      radius: 'rounded',
      density: 'comfortable',
      allowThemeToggle: false,
    });

    const ops = resolveSurfaceConfig('/ops');
    expect(ops).toEqual({
      role: 'ops',
      defaultTheme: 'dark',
      radius: 'standard',
      density: 'compact',
      allowThemeToggle: true,
    });

    const devs = resolveSurfaceConfig('/developers');
    expect(devs).toEqual({
      role: 'developers',
      defaultTheme: 'dark',
      radius: 'standard',
      density: 'compact',
      allowThemeToggle: true,
    });

    expect(resolveSurfaceTheme('/guardian/abc')).toBe('light');
    expect(resolveSurfaceTheme('/ops')).toBe('dark');
  });

  it('clamps normalized ReceiptForensicsOverlay bbox coordinates safely within 0..100%', () => {
    expect(normalizeBboxStyle({ x: 0.18, y: 0.32, w: 0.64, h: 0.14 })).toEqual({
      left: '18.0%',
      top: '32.0%',
      width: '64.0%',
      height: '14.0%',
    });

    // Oversized or negative coords must not overflow viewport bounds
    expect(normalizeBboxStyle({ x: -0.2, y: 0.9, w: 2.0, h: 0.5 })).toEqual({
      left: '0.0%',
      top: '90.0%',
      width: '100.0%',
      height: '10.0%',
    });
  });

  it('assigns custom entityCard node type for ReactFlow graph nodes', () => {
    const nodes = layoutEntityGraphNodes({
      caseId: 'c-zen-1',
      nodes: [
        { id: 'm1', type: 'MULE_ACCOUNT', label: 'TK Mule ***8821', riskScore: 98, meta: { accountAgeDays: 145 } },
      ],
      edges: [],
    });
    expect(nodes).toHaveLength(1);
    expect(nodes[0].type).toBe('entityCard');
  });

  it('eliminates raw structural emojis from Guardian CTA and Realtime Policy Banner', () => {
    const guardianSrc = readFileSync(
      join(process.cwd(), 'src/components/shield/GuardianResponsePage.tsx'),
      'utf8',
    );
    const bannerSrc = readFileSync(
      join(process.cwd(), 'src/components/consumer/RealtimePolicyBanner.tsx'),
      'utf8',
    );
    expect(guardianSrc).not.toContain('🛑');
    expect(bannerSrc).not.toContain('🛡️');
  });

  it('defines the black/white redesign tokens (white light, soft-black user, pure-black specialist), .pressable and reduced-motion guard', () => {
    const css = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8');
    expect(css).toContain('--fs-canvas: #ffffff');
    expect(css).toContain('--fs-canvas: #0a0a0a');
    expect(css).toContain('--fs-canvas: #000000');
    expect(css).toContain('--fs-brand: #ffffff');
    expect(css).not.toContain('#c6ff3d');
    expect(css).toContain('.fs-stage');
    expect(css).toContain('.pressable');
    expect(css).toContain('prefers-reduced-motion: reduce');
  });
});
