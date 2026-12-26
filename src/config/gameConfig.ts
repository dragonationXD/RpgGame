import Phaser from 'phaser';
import { ApartmentScene } from '../scenes/ApartmentScene';
import { BootScene } from '../scenes/BootScene';
import { CombatScene } from '../scenes/CombatScene';
import { DoctorMinigameScene } from '../scenes/DoctorMinigameScene';
import { TitleScene } from '../scenes/TitleScene';
import { WorldScene } from '../scenes/WorldScene';

export function createGameConfig(parent: HTMLElement): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: 1280,
    height: 720,
    backgroundColor: '#0b0f14',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: [BootScene, TitleScene, ApartmentScene, WorldScene, DoctorMinigameScene, CombatScene],
  };
}
