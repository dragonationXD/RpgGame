import Phaser from 'phaser';
import { TextureGenerator } from '../assets/TextureGenerator';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    TextureGenerator.generateAll(this);
    this.scene.start('TitleScene');
  }
}
