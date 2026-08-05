import { easeOutCubic, formatCurrency } from '../utils/format';

/** Анимация крупной цифры экономии «как касса» */
export class AnimatedCounter {
  private frame = 0;
  private readonly el: HTMLElement;
  private readonly symbol: string;

  constructor(el: HTMLElement, symbol = '$') {
    this.el = el;
    this.symbol = symbol;
  }

  animate(to: number, durationMs = 1600): Promise<void> {
    cancelAnimationFrame(this.frame);
    const from = 0;
    const start = performance.now();

    return new Promise((resolve) => {
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / durationMs);
        const eased = easeOutCubic(t);
        const current = from + (to - from) * eased;
        this.el.textContent = formatCurrency(current, this.symbol);
        this.el.setAttribute('aria-valuenow', String(Math.round(current)));

        if (t < 1) {
          this.frame = requestAnimationFrame(tick);
        } else {
          this.el.textContent = formatCurrency(to, this.symbol);
          resolve();
        }
      };

      this.frame = requestAnimationFrame(tick);
    });
  }

  destroy(): void {
    cancelAnimationFrame(this.frame);
  }
}
