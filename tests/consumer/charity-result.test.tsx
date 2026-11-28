import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CharityResult } from '@/components/consumer/CharityResult';

describe('donation result and checklist', () => {
  it('always shows the checklist when the account is not listed', () => {
    const html = renderToStaticMarkup(<CharityResult signals={[]} />);
    expect(html).toContain('Không có trong danh sách chính thức');
    expect(html).toContain('Trước khi quyên góp');
    expect(html).toContain('sao kê');
    expect(html).not.toContain('href=');
  });

  it('links an active match to the sourced record and keeps its note', () => {
    const html = renderToStaticMarkup(<CharityResult signals={[{ id: 'charity-match:mttq-qvn-vietinbank' }]} />);
    expect(html).toContain('Khớp tài khoản công bố trên trang chính thức');
    expect(html).toContain('https://');
    expect(html).toContain('mattran.org.vn');
    expect(html).toContain('Trước khi quyên góp');
    expect(html).toContain('không phải bảo đảm');
  });

  it('never calls an expired match active and keeps the source and checklist', () => {
    const html = renderToStaticMarkup(<CharityResult signals={[{ id: 'charity-expired:mttq-bao3-vietcombank' }]} />);
    expect(html).toContain('đã kết thúc');
    expect(html).not.toContain('Khớp tài khoản công bố');
    expect(html).toContain('mattran.org.vn');
    expect(html).toContain('Trước khi quyên góp');
  });
});
