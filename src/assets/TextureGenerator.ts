import type Phaser from 'phaser';
import type { LimbPart, PermanentLosses } from '../core/types';

function makeCanvas(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, width, height);
  if (!tex) return;
  const ctx = tex.getContext();
  draw(ctx, width, height);
  tex.refresh();
}

function drawPersonSprite(
  ctx: CanvasRenderingContext2D,
  options: {
    coat: string;
    accent: string;
    hair: string;
    skin: string;
    badge?: 'cross' | 'wrench' | 'book' | 'bag' | 'diamond' | 'helmet';
  },
): void {
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(24, 41, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs / boots
  ctx.fillStyle = '#252c36';
  ctx.fillRect(17, 31, 6, 10);
  ctx.fillRect(25, 31, 6, 10);

  // Torso / coat
  ctx.fillStyle = options.coat;
  ctx.beginPath();
  ctx.roundRect(13, 18, 22, 16, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Accent strap / vest
  ctx.fillStyle = options.accent;
  ctx.fillRect(21, 19, 6, 14);

  // Arms
  ctx.fillStyle = options.coat;
  ctx.beginPath();
  ctx.roundRect(8, 20, 6, 12, 3);
  ctx.roundRect(34, 20, 6, 12, 3);
  ctx.fill();

  // Hands
  ctx.fillStyle = options.skin;
  ctx.beginPath();
  ctx.arc(11, 32, 3, 0, Math.PI * 2);
  ctx.arc(37, 32, 3, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = options.skin;
  ctx.beginPath();
  ctx.arc(24, 13, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.stroke();

  // Hair / helmet
  ctx.fillStyle = options.hair;
  ctx.beginPath();
  ctx.arc(24, 11, 8.2, Math.PI, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = '#1b2028';
  ctx.fillRect(20.5, 13, 2, 2.5);
  ctx.fillRect(25.5, 13, 2, 2.5);

  // Role badge / prop
  if (options.badge === 'cross') {
    ctx.fillStyle = '#e84c4c';
    ctx.fillRect(22.5, 22, 3, 9);
    ctx.fillRect(19.5, 25, 9, 3);
  } else if (options.badge === 'wrench') {
    ctx.fillStyle = '#d4dde6';
    ctx.fillRect(35, 23, 3, 12);
    ctx.beginPath();
    ctx.arc(36.5, 22, 3.5, 0.4, Math.PI * 1.7);
    ctx.fill();
  } else if (options.badge === 'book') {
    ctx.fillStyle = '#6aa9f5';
    ctx.fillRect(33, 24, 8, 9);
    ctx.fillStyle = '#dceaff';
    ctx.fillRect(34.5, 26, 5, 1.5);
    ctx.fillRect(34.5, 29, 5, 1.5);
  } else if (options.badge === 'bag') {
    ctx.fillStyle = '#d49d4a';
    ctx.fillRect(33, 25, 8, 7);
  } else if (options.badge === 'diamond') {
    ctx.fillStyle = '#c4a1ff';
    ctx.beginPath();
    ctx.moveTo(24, 21);
    ctx.lineTo(28, 26);
    ctx.lineTo(24, 31);
    ctx.lineTo(20, 26);
    ctx.closePath();
    ctx.fill();
  } else if (options.badge === 'helmet') {
    ctx.fillStyle = '#f2b450';
    ctx.beginPath();
    ctx.arc(24, 10, 9, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(14, 9.5, 20, 2.5);
  }
}

export const TextureGenerator = {
  generateAll(scene: Phaser.Scene): void {
    // Ground Tiles (48x48)
    makeCanvas(scene, 'tile_grass', 48, 48, (ctx, w, h) => {
      ctx.fillStyle = '#2d4034';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#364d3f';
      for (let i = 0; i < 12; i += 1) {
        const x = (i * 19 + 7) % 44;
        const y = (i * 29 + 5) % 44;
        ctx.fillRect(x, y, 3, 2);
      }
      ctx.fillStyle = '#25352b';
      ctx.fillRect(12, 16, 4, 2);
      ctx.fillRect(30, 34, 5, 2);
    });

    makeCanvas(scene, 'tile_camp', 48, 48, (ctx, w, h) => {
      ctx.fillStyle = '#475049';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
      ctx.fillStyle = '#535e56';
      ctx.fillRect(8, 12, 6, 4);
      ctx.fillRect(28, 30, 5, 3);
    });

    makeCanvas(scene, 'tile_road', 48, 48, (ctx, w, h) => {
      ctx.fillStyle = '#3c4148';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#4a5059';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = 'rgba(220,220,200,0.08)';
      ctx.fillRect(6, 18, 8, 2);
      ctx.fillRect(28, 32, 10, 2);
    });

    makeCanvas(scene, 'tile_foundry', 48, 48, (ctx, w, h) => {
      ctx.fillStyle = '#423632';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#2e2421';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, 20, 20);
      ctx.strokeRect(26, 2, 20, 20);
      ctx.strokeRect(2, 26, 20, 20);
      ctx.strokeRect(26, 26, 20, 20);
      ctx.fillStyle = 'rgba(180, 100, 60, 0.14)';
      ctx.fillRect(10, 10, 10, 6);
    });

    makeCanvas(scene, 'tile_rock', 48, 48, (ctx, w, h) => {
      ctx.fillStyle = '#4f4a45';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#605a54';
      ctx.beginPath();
      ctx.arc(14, 18, 8, 0, Math.PI * 2);
      ctx.arc(34, 34, 9, 0, Math.PI * 2);
      ctx.fill();
    });

    makeCanvas(scene, 'tile_wall', 48, 48, (ctx, w, h) => {
      ctx.fillStyle = '#22272f';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#363d48';
      ctx.fillRect(2, 2, w - 4, 28);
      ctx.strokeStyle = '#4b5563';
      ctx.lineWidth = 2;
      ctx.strokeRect(3, 3, w - 6, 26);
      ctx.fillStyle = '#1b2027';
      ctx.fillRect(0, 30, w, 18);
    });

    makeCanvas(scene, 'tile_tree', 48, 48, (ctx, w, h) => {
      ctx.fillStyle = '#2a3d30';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(24, 39, 15, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5a3f28';
      ctx.fillRect(20, 26, 8, 13);
      ctx.fillStyle = '#1f5a38';
      ctx.beginPath();
      ctx.arc(24, 21, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2b7a4b';
      ctx.beginPath();
      ctx.arc(20, 17, 10, 0, Math.PI * 2);
      ctx.fill();
    });

    makeCanvas(scene, 'tile_water', 48, 48, (ctx, w, h) => {
      ctx.fillStyle = '#204966';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(130, 210, 255, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6, 16);
      ctx.quadraticCurveTo(18, 12, 28, 16);
      ctx.moveTo(16, 32);
      ctx.quadraticCurveTo(28, 28, 42, 32);
      ctx.stroke();
    });

    // Characters
    makeCanvas(scene, 'player', 48, 48, (ctx) =>
      drawPersonSprite(ctx, {
        coat: '#34697a',
        accent: '#57d6be',
        hair: '#3a2a20',
        skin: '#f0c5a0',
        badge: 'helmet',
      }),
    );

    makeCanvas(scene, 'npc_doctor', 48, 48, (ctx) =>
      drawPersonSprite(ctx, {
        coat: '#edf2f7',
        accent: '#d8e3ed',
        hair: '#2b1e1a',
        skin: '#e6b793',
        badge: 'cross',
      }),
    );

    makeCanvas(scene, 'npc_mechanic', 48, 48, (ctx) =>
      drawPersonSprite(ctx, {
        coat: '#d47431',
        accent: '#3b424c',
        hair: '#4a2b18',
        skin: '#ecc29f',
        badge: 'wrench',
      }),
    );

    makeCanvas(scene, 'npc_investigator', 48, 48, (ctx) => {
      drawPersonSprite(ctx, {
        coat: '#425269',
        accent: '#8db7f0',
        hair: '#2c3038',
        skin: '#e4b897',
        badge: 'book',
      });
      // Valeria Cole's side hair locks
      ctx.fillStyle = '#2c3038';
      ctx.fillRect(15.5, 11, 3, 9);
      ctx.fillRect(29.5, 11, 3, 9);
    });

    makeCanvas(scene, 'npc_merchant_supply', 48, 48, (ctx) =>
      drawPersonSprite(ctx, {
        coat: '#367554',
        accent: '#e0b15a',
        hair: '#3c251c',
        skin: '#d9a47e',
        badge: 'bag',
      }),
    );

    makeCanvas(scene, 'npc_merchant_intel', 48, 48, (ctx) =>
      drawPersonSprite(ctx, {
        coat: '#563c78',
        accent: '#a985f0',
        hair: '#1f1c26',
        skin: '#e9c4a5',
        badge: 'diamond',
      }),
    );

    makeCanvas(scene, 'person_alive', 48, 48, (ctx) => {
      // Soft green beacon halo
      ctx.fillStyle = 'rgba(88, 207, 133, 0.2)';
      ctx.beginPath();
      ctx.arc(24, 24, 21, 0, Math.PI * 2);
      ctx.fill();
      drawPersonSprite(ctx, {
        coat: '#489668',
        accent: '#b7f5cf',
        hair: '#3a2b22',
        skin: '#efc4a0',
      });
    });

    makeCanvas(scene, 'person_deceased', 48, 48, (ctx) => {
      // Muted purple forensic marker ring
      ctx.strokeStyle = 'rgba(177, 140, 245, 0.65)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(24, 26, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Fallen silhouette
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(24, 30, 17, 7, -0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#5a5f6b';
      ctx.beginPath();
      ctx.roundRect(10, 22, 22, 11, 5);
      ctx.fill();
      ctx.fillStyle = '#b18cf5';
      ctx.fillRect(18, 23, 5, 9);
      ctx.fillStyle = '#b8a89d';
      ctx.beginPath();
      ctx.arc(34, 24, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Patrolling Wasteland Fighters (Mortal Kombat-inspired rivals)
    const enemySpecs: Array<{
      key: string;
      coat: string;
      accent: string;
      hair: string;
      skin: string;
      eyeGlow?: string;
    }> = [
      { key: 'enemy_scorch', coat: '#1a1c24', accent: '#f5c542', hair: '#f5c542', skin: '#e0b08a', eyeGlow: '#ff9d2e' },
      { key: 'enemy_frostbite', coat: '#132038', accent: '#38bdf8', hair: '#0ea5e9', skin: '#d9c3b8', eyeGlow: '#a5f3fc' },
      { key: 'enemy_volt', coat: '#dce4ee', accent: '#38e8ff', hair: '#1e3a5f', skin: '#e3bfa0', eyeGlow: '#66e3ff' },
      { key: 'enemy_ironjaw', coat: '#262b33', accent: '#e84c4c', hair: '#3b424c', skin: '#c99778', eyeGlow: '#ff5252' },
      { key: 'enemy_shade', coat: '#12131c', accent: '#9d6de8', hair: '#181826', skin: '#8b7fa3', eyeGlow: '#d8b4fe' },
    ];
    for (const spec of enemySpecs) {
      makeCanvas(scene, spec.key, 48, 48, (ctx) => {
        drawPersonSprite(ctx, {
          coat: spec.coat,
          accent: spec.accent,
          hair: spec.hair,
          skin: spec.skin,
        });
        // Iconic lower face mask
        ctx.fillStyle = spec.accent;
        ctx.beginPath();
        ctx.roundRect(17, 15, 14, 6, 2);
        ctx.fill();
        if (spec.eyeGlow) {
          ctx.fillStyle = spec.eyeGlow;
          ctx.fillRect(20, 12.6, 2.6, 2);
          ctx.fillRect(25.4, 12.6, 2.6, 2);
        }
      });
    }

    // Clearable Obstacles
    makeCanvas(scene, 'obstacle_rubble', 48, 48, (ctx) => {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(24, 38, 19, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      const blocks = [
        [8, 16, 18, 16, '#7b8088'],
        [22, 12, 18, 18, '#666b73'],
        [14, 24, 20, 14, '#8d929b'],
      ] as const;
      for (const [x, y, w, h, c] of blocks) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 4);
        ctx.fill();
        ctx.strokeStyle = '#333840';
        ctx.stroke();
      }
      ctx.fillStyle = '#f2b450';
      ctx.fillRect(10, 20, 28, 3);
    });

    makeCanvas(scene, 'obstacle_log', 48, 48, (ctx) => {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(24, 36, 20, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#754d2b';
      ctx.beginPath();
      ctx.roundRect(4, 18, 40, 16, 7);
      ctx.fill();
      ctx.strokeStyle = '#472d17';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#b08354';
      ctx.beginPath();
      ctx.ellipse(8, 26, 4, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    makeCanvas(scene, 'obstacle_gate', 48, 48, (ctx) => {
      ctx.fillStyle = '#3c434d';
      ctx.fillRect(4, 6, 40, 36);
      ctx.fillStyle = '#6c7785';
      for (let x = 8; x <= 36; x += 7) {
        ctx.fillRect(x, 8, 4, 32);
      }
      ctx.fillStyle = '#d9893d';
      ctx.fillRect(4, 19, 40, 5);
      ctx.fillStyle = '#f2b450';
      ctx.fillRect(18, 22, 12, 8);
    });

    makeCanvas(scene, 'obstacle_boulder', 48, 48, (ctx) => {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(24, 39, 19, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#706a64';
      ctx.beginPath();
      ctx.moveTo(8, 34);
      ctx.lineTo(12, 14);
      ctx.lineTo(28, 10);
      ctx.lineTo(40, 20);
      ctx.lineTo(38, 36);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#3d3935';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = '#a89f96';
      ctx.beginPath();
      ctx.moveTo(16, 18);
      ctx.lineTo(26, 16);
      ctx.lineTo(31, 24);
      ctx.stroke();
    });

    // Pickups & Clues
    const drawPickup = (key: string, color: string, icon: 'box' | 'cross' | 'gear' | 'star') => {
      makeCanvas(scene, key, 32, 32, (ctx) => {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(16, 26, 9, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(7, 8, 18, 16, 4);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#11161d';
        if (icon === 'cross') {
          ctx.fillStyle = '#fff';
          ctx.fillRect(14.5, 11, 3, 10);
          ctx.fillRect(11, 14.5, 10, 3);
        } else if (icon === 'star') {
          ctx.fillStyle = '#fff6c2';
          ctx.beginPath();
          ctx.moveTo(16, 10);
          ctx.lineTo(18.5, 15);
          ctx.lineTo(23, 16);
          ctx.lineTo(18.5, 17.5);
          ctx.lineTo(16, 22);
          ctx.lineTo(13.5, 17.5);
          ctx.lineTo(9, 16);
          ctx.lineTo(13.5, 15);
          ctx.closePath();
          ctx.fill();
        } else if (icon === 'gear') {
          ctx.fillStyle = '#eef4fa';
          ctx.beginPath();
          ctx.arc(16, 16, 4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.fillRect(10, 14, 12, 3);
        }
      });
    };

    drawPickup('pickup_generic', '#58b37a', 'box');
    drawPickup('pickup_med', '#e05c5c', 'cross');
    drawPickup('pickup_scrap', '#6f8ea8', 'gear');
    drawPickup('pickup_relic', '#a882f0', 'star');

    makeCanvas(scene, 'clue_marker', 32, 32, (ctx) => {
      ctx.fillStyle = 'rgba(106,169,245,0.28)';
      ctx.beginPath();
      ctx.arc(16, 16, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7db8ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(14, 14, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(18.5, 18.5);
      ctx.lineTo(24, 24);
      ctx.stroke();
    });

    makeCanvas(scene, 'hazard_steam', 48, 48, (ctx) => {
      ctx.fillStyle = 'rgba(234, 97, 97, 0.2)';
      ctx.beginPath();
      ctx.arc(24, 24, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 190, 120, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(24, 24, 11, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Camp landmarks (decorative)
    makeCanvas(scene, 'tent_med', 96, 68, (ctx) => {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(48, 60, 44, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dce5ee';
      ctx.beginPath();
      ctx.roundRect(8, 10, 80, 46, 8);
      ctx.fill();
      ctx.fillStyle = '#e85858';
      ctx.fillRect(42, 20, 12, 28);
      ctx.fillRect(34, 28, 28, 12);
      ctx.strokeStyle = '#6f8194';
      ctx.lineWidth = 3;
      ctx.strokeRect(8, 10, 80, 46);
    });

    makeCanvas(scene, 'tent_camp', 92, 64, (ctx) => {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(46, 56, 40, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5f6f58';
      ctx.beginPath();
      ctx.roundRect(8, 10, 76, 42, 8);
      ctx.fill();
      ctx.strokeStyle = '#33402e';
      ctx.lineWidth = 3;
      ctx.strokeRect(8, 10, 76, 42);
      ctx.fillStyle = '#d49a47';
      ctx.fillRect(8, 18, 76, 5);
    });

    // Doctor POV Patient Body (Top-down torso & limbs centered on surgical table)
    makeCanvas(scene, 'patient_body', 420, 440, (ctx) => {
      // Sterile sheet under patient
      ctx.fillStyle = '#253947';
      ctx.beginPath();
      ctx.roundRect(22, 16, 376, 408, 18);
      ctx.fill();
      ctx.strokeStyle = '#3d5c70';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Subtle grid lines on sheet
      ctx.strokeStyle = 'rgba(130, 200, 230, 0.08)';
      ctx.lineWidth = 1;
      for (let y = 48; y < 410; y += 36) {
        ctx.beginPath();
        ctx.moveTo(28, y);
        ctx.lineTo(392, y);
        ctx.stroke();
      }

      // Shadow under body
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(214, 240, 130, 165, 0, 0, Math.PI * 2);
      ctx.fill();

      // Legs (draped)
      ctx.fillStyle = '#334e63';
      ctx.beginPath();
      ctx.roundRect(142, 310, 62, 118, 22);
      ctx.roundRect(216, 310, 62, 118, 22);
      ctx.fill();

      // Arms
      ctx.fillStyle = '#e7b995';
      ctx.beginPath();
      ctx.roundRect(78, 130, 52, 185, 24);
      ctx.roundRect(290, 130, 52, 185, 24);
      ctx.fill();
      ctx.strokeStyle = '#b98965';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Torso
      ctx.fillStyle = '#ecc29f';
      ctx.beginPath();
      ctx.roundRect(124, 108, 172, 220, 46);
      ctx.fill();
      ctx.strokeStyle = '#bc8d68';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Collarbone & chest definition
      ctx.strokeStyle = 'rgba(165, 115, 82, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(156, 136);
      ctx.quadraticCurveTo(210, 152, 264, 136);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(158, 198);
      ctx.quadraticCurveTo(186, 206, 204, 198);
      ctx.moveTo(216, 198);
      ctx.quadraticCurveTo(234, 206, 262, 198);
      ctx.stroke();

      // Surgical drape over lower pelvis
      ctx.fillStyle = '#2d596b';
      ctx.beginPath();
      ctx.roundRect(122, 290, 176, 62, 12);
      ctx.fill();
      ctx.strokeStyle = '#4c859c';
      ctx.stroke();

      // Neck & head
      ctx.fillStyle = '#e3b48f';
      ctx.fillRect(190, 82, 40, 34);
      ctx.fillStyle = '#ecc29f';
      ctx.beginPath();
      ctx.ellipse(210, 54, 38, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b98965';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Hair & closed eyes
      ctx.fillStyle = '#3b2b20';
      ctx.beginPath();
      ctx.arc(210, 44, 39, Math.PI * 0.96, Math.PI * 2.04);
      ctx.fill();
      ctx.strokeStyle = '#4e392d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(188, 56);
      ctx.quadraticCurveTo(196, 61, 204, 56);
      ctx.moveTo(216, 56);
      ctx.quadraticCurveTo(224, 61, 232, 56);
      ctx.stroke();
    });

    // Doctor POV Centered Face Close-Up (460x440, centered at 640,355 -> TL 410,135)
    // Eyes: Left (164, 173), Right (296, 173) | Open Mouth: (230, 310)
    makeCanvas(scene, 'patient_face_closeup', 460, 440, (ctx) => {
      // Sterile surgical pillow backdrop
      ctx.fillStyle = '#203340';
      ctx.beginPath();
      ctx.roundRect(14, 12, 432, 416, 26);
      ctx.fill();
      ctx.strokeStyle = '#3d6073';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Subtle pillow fold shadows
      ctx.strokeStyle = 'rgba(130, 200, 230, 0.1)';
      ctx.lineWidth = 2;
      ctx.strokeRect(32, 28, 396, 384);

      // Soft drop shadow beneath head
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(234, 240, 152, 184, 0, 0, Math.PI * 2);
      ctx.fill();

      // Neck base
      ctx.fillStyle = '#deae88';
      ctx.beginPath();
      ctx.roundRect(172, 360, 116, 72, 20);
      ctx.fill();

      // Ears
      ctx.fillStyle = '#e3b48e';
      ctx.beginPath();
      ctx.ellipse(84, 212, 22, 42, -0.1, 0, Math.PI * 2);
      ctx.ellipse(376, 212, 22, 42, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b98965';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Head / face oval
      ctx.fillStyle = '#edc4a2';
      ctx.beginPath();
      ctx.ellipse(230, 218, 146, 178, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b98965';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Subtle cheek shading
      ctx.fillStyle = 'rgba(218, 154, 122, 0.2)';
      ctx.beginPath();
      ctx.ellipse(144, 244, 34, 24, 0, 0, Math.PI * 2);
      ctx.ellipse(316, 244, 34, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hair crown
      ctx.fillStyle = '#3b2b20';
      ctx.beginPath();
      ctx.ellipse(230, 96, 146, 78, 0, Math.PI * 0.92, Math.PI * 2.08);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(92, 134);
      ctx.quadraticCurveTo(160, 62, 230, 72);
      ctx.quadraticCurveTo(300, 62, 368, 134);
      ctx.quadraticCurveTo(334, 108, 290, 114);
      ctx.quadraticCurveTo(230, 96, 170, 114);
      ctx.quadraticCurveTo(126, 108, 92, 134);
      ctx.closePath();
      ctx.fill();

      // Eyebrows
      ctx.strokeStyle = '#3b2b20';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(126, 140);
      ctx.quadraticCurveTo(164, 126, 200, 138);
      ctx.moveTo(260, 138);
      ctx.quadraticCurveTo(296, 126, 334, 140);
      ctx.stroke();

      // Helper for eyes
      const drawEye = (cx: number, cy: number) => {
        // Eye socket shading
        ctx.fillStyle = 'rgba(160, 112, 82, 0.25)';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 42, 24, 0, 0, Math.PI * 2);
        ctx.fill();

        // Sclera (white)
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(cx, cy, 34, 19, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#6c4d3b';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Iris
        ctx.fillStyle = '#3e6f7a';
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.fill();

        // Pupil
        ctx.fillStyle = '#121820';
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, Math.PI * 2);
        ctx.fill();

        // Specular catchlight
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx - 4, cy - 4, 2.5, 0, Math.PI * 2);
        ctx.fill();
      };

      drawEye(164, 173);
      drawEye(296, 173);

      // Nose bridge & tip
      ctx.strokeStyle = 'rgba(155, 108, 78, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(222, 184);
      ctx.lineTo(212, 232);
      ctx.quadraticCurveTo(230, 244, 248, 232);
      ctx.lineTo(238, 184);
      ctx.stroke();

      // Nostrils
      ctx.fillStyle = 'rgba(120, 74, 52, 0.55)';
      ctx.beginPath();
      ctx.ellipse(219, 236, 5, 3.5, -0.2, 0, Math.PI * 2);
      ctx.ellipse(241, 236, 5, 3.5, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Open Mouth for dental exams (centered at 230, 310)
      ctx.fillStyle = '#c87777';
      ctx.beginPath();
      ctx.ellipse(230, 310, 62, 34, 0, 0, Math.PI * 2);
      ctx.fill();

      // Inner dark mouth cavity
      ctx.fillStyle = '#4a1b22';
      ctx.beginPath();
      ctx.ellipse(230, 310, 52, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Upper row of teeth
      ctx.fillStyle = '#f6f7f2';
      for (let i = 0; i < 6; i += 1) {
        const tx = 186 + i * 15;
        ctx.beginPath();
        ctx.roundRect(tx, 290, 13, 14, 3);
        ctx.fill();
        ctx.strokeStyle = '#cbd2c9';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Lower row of teeth
      for (let i = 0; i < 6; i += 1) {
        const tx = 186 + i * 15;
        ctx.beginPath();
        ctx.roundRect(tx, 315, 13, 13, 3);
        ctx.fill();
        ctx.strokeStyle = '#cbd2c9';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    });

    // Allergen ground patches (48x48)
    const drawAllergenPatch = (key: string, primary: string, secondary: string) => {
      makeCanvas(scene, key, 48, 48, (ctx) => {
        const grad = ctx.createRadialGradient(24, 24, 4, 24, 24, 22);
        grad.addColorStop(0, primary);
        grad.addColorStop(0.65, secondary);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(24, 24, 22, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = primary;
        const dots = [
          [16, 18], [30, 16], [22, 28], [32, 30], [15, 31],
        ];
        for (const [dx, dy] of dots) {
          ctx.beginPath();
          ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    };

    drawAllergenPatch('allergen_pine_pollen', 'rgba(232,207,84,0.72)', 'rgba(232,207,84,0.22)');
    drawAllergenPatch('allergen_rust_dust', 'rgba(201,111,67,0.72)', 'rgba(201,111,67,0.22)');
    drawAllergenPatch('allergen_toxic_spores', 'rgba(157,109,232,0.72)', 'rgba(157,109,232,0.22)');
    drawAllergenPatch('allergen_latex', 'rgba(232,238,245,0.78)', 'rgba(232,238,245,0.22)');
    drawAllergenPatch('allergen_chemical_fumes', 'rgba(103,217,108,0.72)', 'rgba(103,217,108,0.22)');
    drawAllergenPatch('allergen_cocoa_allergy', 'rgba(176,109,67,0.75)', 'rgba(176,109,67,0.22)');
    drawAllergenPatch('allergen_food_dye', 'rgba(242,112,156,0.75)', 'rgba(242,112,156,0.22)');
    drawAllergenPatch('allergen_caffeine_sensitivity', 'rgba(56,232,255,0.72)', 'rgba(56,232,255,0.22)');
    drawAllergenPatch('allergen_sawdust_resin', 'rgba(196,141,79,0.74)', 'rgba(196,141,79,0.22)');
    drawAllergenPatch('allergen_wasp_venom', 'rgba(250,204,21,0.80)', 'rgba(250,204,21,0.24)');
    drawAllergenPatch('allergen_mold_mildew', 'rgba(82,143,104,0.76)', 'rgba(82,143,104,0.22)');
    drawAllergenPatch('allergen_nickel_alloy', 'rgba(148,163,184,0.78)', 'rgba(148,163,184,0.22)');

    // --- Apartment HQ Tiles (Level 1) ---
    makeCanvas(scene, 'tile_apt_wood', 48, 48, (ctx, w, h) => {
      ctx.fillStyle = '#5a4332';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#664d3a';
      for (let row = 0; row < 4; row += 1) {
        ctx.fillRect(0, row * 12, w, 10);
      }
      ctx.strokeStyle = 'rgba(32, 20, 12, 0.35)';
      ctx.lineWidth = 1;
      for (let row = 0; row < 4; row += 1) {
        ctx.beginPath();
        ctx.moveTo(0, row * 12);
        ctx.lineTo(w, row * 12);
        ctx.stroke();
        const seam = (row % 2 === 0 ? 18 : 34);
        ctx.beginPath();
        ctx.moveTo(seam, row * 12);
        ctx.lineTo(seam, (row + 1) * 12);
        ctx.stroke();
      }
    });

    makeCanvas(scene, 'tile_apt_rug', 48, 48, (ctx, w, h) => {
      ctx.fillStyle = '#244b52';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(242, 180, 80, 0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = 'rgba(87, 214, 190, 0.12)';
      ctx.fillRect(10, 10, w - 20, h - 20);
    });

    makeCanvas(scene, 'tile_apt_tile', 48, 48, (ctx, w, h) => {
      ctx.fillStyle = '#47505c';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#515b69';
      ctx.fillRect(2, 2, 21, 21);
      ctx.fillRect(25, 25, 21, 21);
      ctx.strokeStyle = 'rgba(20, 26, 34, 0.3)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
    });

    makeCanvas(scene, 'tile_apt_wall', 48, 48, (ctx, w, h) => {
      ctx.fillStyle = '#202630';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#3c4552';
      ctx.fillRect(0, 0, w, 34);
      ctx.fillStyle = '#4e5868';
      ctx.fillRect(2, 2, w - 4, 24);
      // Warm wooden baseboard
      ctx.fillStyle = '#4a3525';
      ctx.fillRect(0, 34, w, 14);
      ctx.fillStyle = '#634832';
      ctx.fillRect(0, 34, w, 3);
    });

    // --- Apartment Furniture & Props ---
    makeCanvas(scene, 'apt_briefing_table', 96, 64, (ctx, w, h) => {
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.roundRect(6, 10, w - 8, h - 8, 8);
      ctx.fill();
      ctx.fillStyle = '#593d28';
      ctx.beginPath();
      ctx.roundRect(2, 2, w - 8, h - 12, 6);
      ctx.fill();
      ctx.strokeStyle = '#362315';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Valley map pinned on table
      ctx.fillStyle = '#efe5cf';
      ctx.fillRect(14, 10, 62, 34);
      ctx.fillStyle = '#477a66';
      ctx.fillRect(22, 16, 16, 10);
      ctx.fillStyle = '#7d6352';
      ctx.fillRect(46, 16, 20, 12);
      ctx.fillStyle = '#556e4d';
      ctx.fillRect(24, 30, 18, 10);
      // Red investigation pins & string
      ctx.strokeStyle = '#c83232';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(28, 22);
      ctx.lineTo(54, 20);
      ctx.lineTo(35, 35);
      ctx.stroke();
      for (const [px, py] of [[28, 22], [54, 20], [35, 35]]) {
        ctx.fillStyle = '#e53935';
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    makeCanvas(scene, 'apt_workbench', 80, 48, (ctx) => {
      ctx.fillStyle = '#454e59';
      ctx.fillRect(2, 6, 76, 36);
      ctx.fillStyle = '#6c7785';
      ctx.fillRect(4, 8, 72, 28);
      ctx.strokeStyle = '#262b33';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 6, 76, 36);
      // Tools & scrap
      ctx.fillStyle = '#d47431';
      ctx.fillRect(10, 14, 18, 12);
      ctx.fillStyle = '#dbe4ee';
      ctx.fillRect(40, 18, 24, 4);
      ctx.fillStyle = '#57d6be';
      ctx.beginPath();
      ctx.arc(62, 24, 5, 0, Math.PI * 2);
      ctx.fill();
    });

    makeCanvas(scene, 'apt_pantry', 80, 48, (ctx) => {
      ctx.fillStyle = '#38463e';
      ctx.fillRect(2, 6, 76, 36);
      ctx.strokeStyle = '#1f2924';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 6, 76, 36);
      // Supply crates & medbox
      ctx.fillStyle = '#d9a452';
      ctx.fillRect(10, 12, 18, 22);
      ctx.fillStyle = '#f2f5f7';
      ctx.fillRect(34, 14, 16, 16);
      ctx.fillStyle = '#e54545';
      ctx.fillRect(40.5, 17, 3, 10);
      ctx.fillRect(37, 20.5, 10, 3);
      ctx.fillStyle = '#58cf85';
      ctx.fillRect(56, 14, 14, 20);
    });

    makeCanvas(scene, 'apt_radio_desk', 80, 48, (ctx) => {
      ctx.fillStyle = '#3b2d47';
      ctx.fillRect(2, 6, 76, 36);
      ctx.strokeStyle = '#211829';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 6, 76, 36);
      // Monitor & radio
      ctx.fillStyle = '#101824';
      ctx.fillRect(10, 11, 28, 20);
      ctx.fillStyle = '#57d6be';
      ctx.fillRect(13, 14, 22, 2);
      ctx.fillRect(13, 19, 14, 2);
      ctx.fillRect(13, 24, 18, 2);
      ctx.fillStyle = '#b18cf5';
      ctx.fillRect(48, 13, 22, 18);
      ctx.fillStyle = '#e8cf54';
      ctx.beginPath();
      ctx.arc(54, 22, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    makeCanvas(scene, 'apt_sofa', 80, 44, (ctx) => {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.roundRect(4, 12, 74, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#2e5963';
      ctx.beginPath();
      ctx.roundRect(2, 4, 76, 34, 8);
      ctx.fill();
      ctx.fillStyle = '#3b717d';
      ctx.fillRect(10, 14, 60, 20);
      ctx.fillStyle = '#57d6be';
      ctx.fillRect(16, 16, 14, 10);
      ctx.fillRect(50, 16, 14, 10);
    });

    makeCanvas(scene, 'apt_bed', 56, 76, (ctx) => {
      ctx.fillStyle = '#3a2b20';
      ctx.fillRect(2, 2, 52, 72);
      ctx.fillStyle = '#e8eef5';
      ctx.fillRect(6, 6, 44, 18);
      ctx.fillStyle = '#476885';
      ctx.fillRect(6, 26, 44, 44);
      ctx.fillStyle = '#57d6be';
      ctx.fillRect(6, 26, 44, 6);
    });

    makeCanvas(scene, 'apt_clinic_door', 64, 48, (ctx) => {
      ctx.fillStyle = '#5e432b';
      ctx.fillRect(6, 4, 52, 40);
      ctx.strokeStyle = '#f2b450';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(6, 4, 52, 40);
      // Red cross plaque indicating town clinic exit
      ctx.fillStyle = '#edf2f7';
      ctx.beginPath();
      ctx.roundRect(21, 12, 22, 22, 4);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(30, 16, 4, 14);
      ctx.fillRect(25, 21, 14, 4);
      // Door handle
      ctx.fillStyle = '#f2b450';
      ctx.beginPath();
      ctx.arc(50, 26, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    makeCanvas(scene, 'squad_van', 96, 58, (ctx) => {
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(48, 48, 44, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      // Body
      ctx.fillStyle = '#2d4b59';
      ctx.beginPath();
      ctx.roundRect(6, 12, 84, 34, 8);
      ctx.fill();
      ctx.strokeStyle = '#57d6be';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Windshield
      ctx.fillStyle = '#9be7f5';
      ctx.beginPath();
      ctx.roundRect(66, 16, 18, 16, 3);
      ctx.fill();
      // Rescue stripe & cross accent
      ctx.fillStyle = '#f2b450';
      ctx.fillRect(8, 30, 80, 4);
      ctx.fillStyle = '#edf2f7';
      ctx.fillRect(24, 16, 20, 12);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(32.5, 17.5, 3, 9);
      ctx.fillRect(29.5, 20.5, 9, 3);
      // Wheels
      ctx.fillStyle = '#141920';
      ctx.beginPath();
      ctx.arc(24, 45, 7, 0, Math.PI * 2);
      ctx.arc(72, 45, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(24, 45, 3, 0, Math.PI * 2);
      ctx.arc(72, 45, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  },

  /**
   * Generates/refreshes the in-world player sprite reflecting any permanent
   * surgical losses (amputated legs/arms, lost eyes) and installed metal prosthetics.
   */
  refreshPlayerTexture(
    scene: Phaser.Scene,
    losses: PermanentLosses,
    prostheticLimbs: LimbPart[] = [],
  ): string {
    const key = 'player_dynamic';
    let tex = scene.textures.exists(key)
      ? (scene.textures.get(key) as Phaser.Textures.CanvasTexture)
      : scene.textures.createCanvas(key, 48, 48);
    if (!tex) return 'player';

    const ctx = tex.getContext();
    ctx.clearRect(0, 0, 48, 48);

    const lostLeftLeg = losses.lostLimbs.includes('left_leg');
    const lostRightLeg = losses.lostLimbs.includes('right_leg');
    const lostLeftArm = losses.lostLimbs.includes('left_arm');
    const lostRightArm = losses.lostLimbs.includes('right_arm');
    const metalLeftLeg = prostheticLimbs.includes('left_leg');
    const metalRightLeg = prostheticLimbs.includes('right_leg');
    const metalLeftArm = prostheticLimbs.includes('left_arm');
    const metalRightArm = prostheticLimbs.includes('right_arm');
    const lostLeftEye = losses.lostEyes.includes('left_eye');
    const lostRightEye = losses.lostEyes.includes('right_eye');

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(24, 41, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs (normal boot, steel prosthetic, or bandaged amputation stump)
    if (metalLeftLeg) {
      ctx.fillStyle = '#9aa8b8';
      ctx.fillRect(17, 31, 6, 10);
      ctx.fillStyle = '#dce6f0';
      ctx.fillRect(18, 31, 2, 10);
      ctx.fillStyle = '#57d6be';
      ctx.fillRect(16.5, 34.5, 7, 2);
    } else if (!lostLeftLeg) {
      ctx.fillStyle = '#252c36';
      ctx.fillRect(17, 31, 6, 10);
    } else {
      ctx.fillStyle = '#252c36';
      ctx.fillRect(17, 31, 6, 4);
      ctx.fillStyle = '#eef4f8';
      ctx.fillRect(16.5, 34, 7, 3);
    }
    if (metalRightLeg) {
      ctx.fillStyle = '#9aa8b8';
      ctx.fillRect(25, 31, 6, 10);
      ctx.fillStyle = '#dce6f0';
      ctx.fillRect(26, 31, 2, 10);
      ctx.fillStyle = '#57d6be';
      ctx.fillRect(24.5, 34.5, 7, 2);
    } else if (!lostRightLeg) {
      ctx.fillStyle = '#252c36';
      ctx.fillRect(25, 31, 6, 10);
    } else {
      ctx.fillStyle = '#252c36';
      ctx.fillRect(25, 31, 6, 4);
      ctx.fillStyle = '#eef4f8';
      ctx.fillRect(24.5, 34, 7, 3);
    }

    // Small field crutch when exactly one leg is missing
    if (lostLeftLeg !== lostRightLeg) {
      const cx = lostLeftLeg ? 6 : 40;
      ctx.fillStyle = '#8b99a8';
      ctx.fillRect(cx, 20, 2.5, 20);
      ctx.fillRect(cx - 2, 19, 6.5, 2.5);
    }

    // Torso / coat
    ctx.fillStyle = '#34697a';
    ctx.beginPath();
    ctx.roundRect(13, 18, 22, 16, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Accent strap / vest
    ctx.fillStyle = '#57d6be';
    ctx.fillRect(21, 19, 6, 14);

    // Arms (normal arm/hand, metallic arm, or bandaged shoulder stump)
    if (metalLeftArm) {
      ctx.fillStyle = '#9aa8b8';
      ctx.beginPath();
      ctx.roundRect(8, 20, 6, 12, 3);
      ctx.fill();
      ctx.fillStyle = '#57d6be';
      ctx.fillRect(8, 24.5, 6, 2);
      ctx.fillStyle = '#dce6f0';
      ctx.beginPath();
      ctx.arc(11, 32, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (!lostLeftArm) {
      ctx.fillStyle = '#34697a';
      ctx.beginPath();
      ctx.roundRect(8, 20, 6, 12, 3);
      ctx.fill();
      ctx.fillStyle = '#f0c5a0';
      ctx.beginPath();
      ctx.arc(11, 32, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#eef4f8';
      ctx.beginPath();
      ctx.roundRect(9, 20, 5, 6, 2);
      ctx.fill();
    }

    if (metalRightArm) {
      ctx.fillStyle = '#9aa8b8';
      ctx.beginPath();
      ctx.roundRect(34, 20, 6, 12, 3);
      ctx.fill();
      ctx.fillStyle = '#57d6be';
      ctx.fillRect(34, 24.5, 6, 2);
      ctx.fillStyle = '#dce6f0';
      ctx.beginPath();
      ctx.arc(37, 32, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (!lostRightArm) {
      ctx.fillStyle = '#34697a';
      ctx.beginPath();
      ctx.roundRect(34, 20, 6, 12, 3);
      ctx.fill();
      ctx.fillStyle = '#f0c5a0';
      ctx.beginPath();
      ctx.arc(37, 32, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#eef4f8';
      ctx.beginPath();
      ctx.roundRect(34, 20, 5, 6, 2);
      ctx.fill();
    }

    // Head
    ctx.fillStyle = '#f0c5a0';
    ctx.beginPath();
    ctx.arc(24, 13, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.stroke();

    // Helmet
    ctx.fillStyle = '#f2b450';
    ctx.beginPath();
    ctx.arc(24, 10, 9, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(14, 9.5, 20, 2.5);

    // Eyes (normal or eyepatch when lost)
    ctx.fillStyle = '#1b2028';
    if (!lostLeftEye) {
      ctx.fillRect(20.5, 13, 2, 2.5);
    } else {
      ctx.fillStyle = '#12151c';
      ctx.fillRect(19, 12.2, 4.2, 3.6);
      ctx.fillRect(16, 13, 3.5, 1);
    }
    ctx.fillStyle = '#1b2028';
    if (!lostRightEye) {
      ctx.fillRect(25.5, 13, 2, 2.5);
    } else {
      ctx.fillStyle = '#12151c';
      ctx.fillRect(24.8, 12.2, 4.2, 3.6);
      ctx.fillRect(28.5, 13, 3.5, 1);
    }

    tex.refresh();
    return key;
  },
};
