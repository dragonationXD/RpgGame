import './styles/main.css';
import Phaser from 'phaser';
import { createGameConfig } from './config/gameConfig';
import { I18nManager } from './i18n/I18nManager';
import { UIManager } from './ui/UIManager';

document.documentElement.lang = I18nManager.getLocale();

const gameContainer = document.getElementById('game-container');
const uiRoot = document.getElementById('ui-root');

if (!gameContainer || !uiRoot) {
  throw new Error('Required root DOM containers (#game-container, #ui-root) are missing.');
}

new UIManager(uiRoot);
new Phaser.Game(createGameConfig(gameContainer));
