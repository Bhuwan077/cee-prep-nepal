import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { MathText } from '@/components/ui/MathText';

describe('MathText KaTeX renderer', () => {
  it('renders plain text cleanly without KaTeX spans', () => {
    const { container } = render(<MathText text="System of classification used by Linnaeus was" />);
    expect(container.textContent).toBe('System of classification used by Linnaeus was');
    expect(container.querySelector('.katex')).toBeNull();
  });

  it('renders inline Physics LaTeX delimiters via KaTeX', () => {
    const { container } = render(
      <MathText text={'Dimensions of stress are $[ML^{-1}T^{-2}]$ and energy is $\\frac{1}{2}mv^2$.'} />
    );
    expect(container.querySelectorAll('.katex').length).toBe(2);
    expect(container.textContent).toContain('Dimensions of stress are');
  });
});
