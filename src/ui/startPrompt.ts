import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '@/config/constants';
import { chalkText } from '@/ui/text';
import { tr } from '@/core/i18n';

const PROMPT_TEXT = tr('Clique para começar a aula');
const PROMPT_SIZE = 10;
const PULSE_MS = 700;
const PULSE_MIN_ALPHA = 0.35;

function unlockAudio(scene: Phaser.Scene): void {
  if (!(scene.sound instanceof Phaser.Sound.WebAudioSoundManager)) return;
  if (scene.sound.context.state !== 'running') void scene.sound.context.resume();
}

export function waitForFirstInput(scene: Phaser.Scene, animated: boolean, onStart: () => void): void {
  const prompt = chalkText(scene, GAME_WIDTH / 2, GAME_HEIGHT / 2, PROMPT_TEXT, { size: PROMPT_SIZE, align: 'center' }).setOrigin(0.5);
  if (animated) scene.tweens.add({ targets: prompt, alpha: PULSE_MIN_ALPHA, duration: PULSE_MS, yoyo: true, repeat: -1 });
  const start = () => {
    scene.input.off(Phaser.Input.Events.POINTER_DOWN, start);
    scene.input.keyboard?.off(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, start);
    unlockAudio(scene);
    scene.tweens.killTweensOf(prompt);
    prompt.destroy();
    onStart();
  };
  scene.input.once(Phaser.Input.Events.POINTER_DOWN, start);
  scene.input.keyboard?.once(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, start);
}
