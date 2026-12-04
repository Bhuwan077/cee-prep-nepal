import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { HomePage } from '@/pages/public/HomePage';
import { PricingPage } from '@/pages/public/PricingPage';
import { OFFICIAL_DISCLAIMER } from '@/lib/constants';

describe('Public Pages', () => {
  it('renders homepage hero CTAs and MEC blueprint summary', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { name: /Prepare Smarter\. Practice Better\. Get CEE Ready\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Start Free Mock Test/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Explore Plans/i })).toBeInTheDocument();
    expect(screen.getByText(OFFICIAL_DISCLAIMER)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Physics' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mental Agility Test' })).toBeInTheDocument();
  });

  it('renders exact NPR pricing tiers on the pricing page', () => {
    render(
      <MemoryRouter>
        <PricingPage />
      </MemoryRouter>
    );

    expect(screen.getByText('NPR 0')).toBeInTheDocument();
    expect(screen.getByText('NPR 200')).toBeInTheDocument();
    expect(screen.getByText('NPR 350')).toBeInTheDocument();
    expect(screen.getByText('NPR 1,000')).toBeInTheDocument();
  });
});
