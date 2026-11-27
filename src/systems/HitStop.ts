import type Phaser from 'phaser';
import { HitStopClock } from '@/core/combatJuice';

export class HitStop {
  private readonly clock = new HitStopClock();
  private frozen = false;

  constructor(private readonly scene: Phaser.Scene) {}

  request(ms: number): void {
    if (!this.clock.request(this.scene.time.now, ms)) return;
    this.freeze();
  }

  holds(now: number): boolean {
    if (!this.frozen) return false;
    if (this.clock.isFrozen(now)) return true;
    this.thaw();
    return false;
  }

  release(): void {
    this.clock.cancel();
    if (this.frozen) this.thaw();
  }

  private freeze(): void {
    if (this.frozen) return;
    this.frozen = true;
    this.scene.physics.pause();
    this.scene.time.paused = true;
  }

  private thaw(): void {
    this.frozen = false;
    this.scene.time.paused = false;
    if (this.scene.physics.world) this.scene.physics.resume();
  }
}
