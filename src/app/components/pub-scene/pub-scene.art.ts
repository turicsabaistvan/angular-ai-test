import * as THREE from 'three';
import type { PubCharacter } from '../../core/pub-scene.models';

const INK = '#17130f';
const OUTLINE = 9;
const CHARACTER_WIDTH = 360;
const CHARACTER_HEIGHT = 620;

type Paint = CanvasRenderingContext2D;
type Direction = -1 | 1;

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function toTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function roundedRect(
  ctx: Paint,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function fillOutlined(ctx: Paint, fill: string, lineWidth = OUTLINE): void {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function ellipsePath(
  ctx: Paint,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  rotation = 0,
): void {
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, rotation, 0, Math.PI * 2);
}

function strokePath(ctx: Paint, color: string, lineWidth: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function line(
  ctx: Paint,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  lineWidth: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  strokePath(ctx, color, lineWidth);
}

function seededRandom(seed: number): () => number {
  let value = seed >>> 0;

  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 0xffffffff;
  };
}

interface FigureGeometry {
  readonly centerX: number;
  readonly bodyWidth: number;
  readonly headX: number;
  readonly headY: number;
  readonly headRadiusX: number;
  readonly headRadiusY: number;
  readonly shoulderY: number;
  readonly hipY: number;
  readonly legTop: number;
  readonly legBottom: number;
  readonly legWidth: number;
}

function figureGeometry(character: PubCharacter): FigureGeometry {
  const { build } = character.look;
  const bodyWidth = build === 'stocky' ? 150 : build === 'slim' ? 104 : 126;
  const headRadiusX = build === 'slim' ? 45 : build === 'stocky' ? 52 : 49;

  return {
    centerX: CHARACTER_WIDTH / 2,
    bodyWidth,
    headX: CHARACTER_WIDTH / 2,
    headY: 126,
    headRadiusX,
    headRadiusY: headRadiusX + 7,
    shoulderY: 208,
    hipY: 388,
    legTop: 382,
    legBottom: 560,
    legWidth: bodyWidth * 0.31,
  };
}

function drawLeg(
  ctx: Paint,
  x: number,
  geometry: FigureGeometry,
  color: string,
  shoeColor: string,
  direction: Direction,
): void {
  const { legTop, legBottom, legWidth } = geometry;

  roundedRect(ctx, x - legWidth / 2, legTop, legWidth, legBottom - legTop, legWidth * 0.42);
  fillOutlined(ctx, color);

  const shoeWidth = legWidth * 1.3;
  const shoeX = direction === -1 ? x - legWidth / 2 - 10 : x - legWidth / 2;
  roundedRect(ctx, shoeX, legBottom - 10, shoeWidth, 40, 15);
  fillOutlined(ctx, shoeColor);

  line(ctx, shoeX + 8, legBottom + 22, shoeX + shoeWidth - 8, legBottom + 22, INK, 4);
}

function drawArm(
  ctx: Paint,
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  sleeveWidth: number,
  sleeveColor: string,
  skin: string,
): void {
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(endX, endY);
  strokePath(ctx, INK, sleeveWidth + OUTLINE * 2);

  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(endX, endY);
  strokePath(ctx, sleeveColor, sleeveWidth);

  ellipsePath(ctx, endX, endY, sleeveWidth * 0.44, sleeveWidth * 0.44);
  fillOutlined(ctx, skin, 6);
}

function drawPonytailBack(
  ctx: Paint,
  character: PubCharacter,
  geometry: FigureGeometry,
): void {
  const { headX, headY, headRadiusX, headRadiusY } = geometry;
  const { palette } = character;

  ctx.beginPath();
  ctx.moveTo(headX + headRadiusX - 6, headY - headRadiusY + 12);
  ctx.bezierCurveTo(
    headX + headRadiusX + 52,
    headY - headRadiusY + 2,
    headX + headRadiusX + 62,
    headY + 96,
    headX + headRadiusX + 18,
    headY + 178,
  );
  ctx.bezierCurveTo(
    headX + headRadiusX - 6,
    headY + 202,
    headX + headRadiusX - 24,
    headY + 158,
    headX + headRadiusX - 4,
    headY + 116,
  );
  ctx.closePath();
  fillOutlined(ctx, palette.hair);

  ctx.beginPath();
  ctx.moveTo(headX + headRadiusX + 2, headY - headRadiusY + 34);
  ctx.bezierCurveTo(
    headX + headRadiusX + 34,
    headY - headRadiusY + 44,
    headX + headRadiusX + 44,
    headY + 64,
    headX + headRadiusX + 14,
    headY + 120,
  );
  strokePath(ctx, palette.hairShade, 8);

  roundedRect(ctx, headX + headRadiusX - 12, headY - headRadiusY + 22, 30, 18, 8);
  fillOutlined(ctx, character.palette.detail, 5);
}

function drawHair(ctx: Paint, character: PubCharacter, geometry: FigureGeometry): void {
  const { headX, headY, headRadiusX, headRadiusY } = geometry;
  const { hair } = character.look;
  const { palette } = character;

  if (hair === 'bald') {
    ctx.beginPath();
    ctx.ellipse(
      headX - headRadiusX * 0.32,
      headY - headRadiusY * 0.62,
      headRadiusX * 0.3,
      headRadiusY * 0.16,
      -0.5,
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fill();
    return;
  }

  ctx.beginPath();
  ctx.ellipse(headX, headY - 2, headRadiusX + 3, headRadiusY + 1, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(headX + headRadiusX + 3, headY + 12);
  ctx.quadraticCurveTo(headX, headY - 22, headX - headRadiusX - 3, headY + 12);
  ctx.closePath();
  fillOutlined(ctx, palette.hair);

  const sideburnLength = hair === 'ponytail' ? 30 : 20;

  roundedRect(ctx, headX - headRadiusX - 2, headY + 2, 13, sideburnLength, 6);
  fillOutlined(ctx, palette.hair, 5);
  roundedRect(ctx, headX + headRadiusX - 11, headY + 2, 13, sideburnLength, 6);
  fillOutlined(ctx, palette.hair, 5);

  if (hair === 'ponytail') {
    ctx.beginPath();
    ctx.ellipse(headX, headY - 6, headRadiusX * 0.86, headRadiusY * 0.42, 0, Math.PI, Math.PI * 2);
    ctx.fillStyle = palette.hairShade;
    ctx.fill();
  }
}

function drawFace(ctx: Paint, character: PubCharacter, geometry: FigureGeometry): void {
  const { headX, headY, headRadiusX } = geometry;
  const { palette, look } = character;
  const eyeY = headY + 2;
  const eyeOffset = headRadiusX * 0.42;
  const eyeRadiusX = 12.5;
  const eyeRadiusY = 15;

  // Soft cel-shading on the right side of the face.
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.ellipse(headX + headRadiusX * 0.46, headY + 8, 18, 34, 0, -Math.PI / 2, Math.PI / 2);
  ctx.fillStyle = palette.skinShade;
  ctx.fill();
  ctx.restore();

  if (look.glasses === 'sunglasses') {
    for (const side of [-1, 1] as const) {
      roundedRect(
        ctx,
        headX + side * eyeOffset - 20,
        eyeY - 15,
        40,
        28,
        8,
      );
      fillOutlined(ctx, '#101114', 6);

      roundedRect(
        ctx,
        headX + side * eyeOffset - 16,
        eyeY - 11,
        32,
        20,
        6,
      );
      ctx.fillStyle = palette.accent;
      ctx.fill();

      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(headX + side * eyeOffset - 12, eyeY + 6);
      ctx.lineTo(headX + side * eyeOffset + 2, eyeY - 9);
      ctx.lineTo(headX + side * eyeOffset + 10, eyeY - 9);
      ctx.lineTo(headX + side * eyeOffset - 4, eyeY + 6);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
    }

    line(ctx, headX - 8, eyeY - 4, headX + 8, eyeY - 4, INK, 6);
    line(
      ctx,
      headX - headRadiusX + 2,
      eyeY - 8,
      headX - eyeOffset - 20,
      eyeY - 6,
      INK,
      5,
    );
    line(
      ctx,
      headX + eyeOffset + 20,
      eyeY - 6,
      headX + headRadiusX - 2,
      eyeY - 8,
      INK,
      5,
    );
  } else {
    for (const side of [-1, 1] as const) {
      ellipsePath(ctx, headX + side * eyeOffset, eyeY, eyeRadiusX, eyeRadiusY);
      fillOutlined(ctx, '#fffdf6', 6);

      ellipsePath(ctx, headX + side * eyeOffset, eyeY + 1, 5.6, 6.2);
      ctx.fillStyle = palette.accent;
      ctx.fill();

      ellipsePath(ctx, headX + side * eyeOffset, eyeY + 1, 2.6, 3);
      ctx.fillStyle = INK;
      ctx.fill();

      ellipsePath(ctx, headX + side * eyeOffset - 2, eyeY - 2.5, 1.7, 1.8);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      line(
        ctx,
        headX + side * eyeOffset - 15,
        eyeY - 23,
        headX + side * eyeOffset + 14,
        eyeY - 25,
        palette.hairShade,
        7,
      );
    }

    if (look.glasses === 'clear') {
      for (const side of [-1, 1] as const) {
        roundedRect(ctx, headX + side * eyeOffset - 21, eyeY - 17, 42, 34, 10);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.fill();
        strokePath(ctx, INK, 4.5);
      }

      line(ctx, headX - 7, eyeY - 6, headX + 7, eyeY - 6, INK, 4.5);
      line(
        ctx,
        headX - headRadiusX + 1,
        eyeY - 8,
        headX - eyeOffset - 21,
        eyeY - 4,
        INK,
        4,
      );
      line(
        ctx,
        headX + eyeOffset + 21,
        eyeY - 4,
        headX + headRadiusX - 1,
        eyeY - 8,
        INK,
        4,
      );
    }
  }

  // Nose and mouth.
  ctx.beginPath();
  ctx.moveTo(headX - 4, headY + 16);
  ctx.quadraticCurveTo(headX + 8, headY + 25, headX - 2, headY + 27);
  strokePath(ctx, INK, 4.5);

  ctx.beginPath();
  ctx.moveTo(headX - 17, headY + 42);
  ctx.quadraticCurveTo(headX, headY + 54, headX + 17, headY + 42);
  strokePath(ctx, INK, 5);

  if (look.stubble) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = character.palette.hair;

    for (let index = 0; index < 34; index += 1) {
      const angle = Math.PI * 0.2 + (index / 34) * Math.PI * 0.6;
      const radius = geometry.headRadiusX * 0.78;

      ctx.beginPath();
      ctx.arc(
        headX + Math.cos(angle) * radius,
        headY + 30 + Math.sin(angle) * 26,
        1.7,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    ctx.restore();
  }

  if (look.earrings) {
    for (const side of [-1, 1] as const) {
      ellipsePath(
        ctx,
        headX + side * (geometry.headRadiusX + 2),
        headY + 30,
        5,
        6,
      );
      fillOutlined(ctx, '#fffdf6', 3.5);
    }
  }
}

function drawHead(ctx: Paint, character: PubCharacter, geometry: FigureGeometry): void {
  const { headX, headY, headRadiusX, headRadiusY } = geometry;
  const { palette } = character;

  for (const side of [-1, 1] as const) {
    ellipsePath(ctx, headX + side * headRadiusX, headY + 14, 10, 15);
    fillOutlined(ctx, palette.skin);
  }

  roundedRect(ctx, headX - 17, headY + headRadiusY - 14, 34, 48, 12);
  fillOutlined(ctx, palette.skinShade);

  ellipsePath(ctx, headX, headY, headRadiusX, headRadiusY);
  fillOutlined(ctx, palette.skin);

  drawHair(ctx, character, geometry);
  drawFace(ctx, character, geometry);
}

function drawChest(ctx: Paint, character: PubCharacter, geometry: FigureGeometry): void {
  const { centerX, bodyWidth, shoulderY, hipY } = geometry;
  const { palette, look } = character;
  const top = shoulderY + 12;
  const bottom = hipY - 6;

  if (look.outfit === 'v-neck-dress') {
    ctx.beginPath();
    ctx.moveTo(centerX - 30, top - 4);
    ctx.lineTo(centerX + 30, top - 4);
    ctx.lineTo(centerX, top + 60);
    ctx.closePath();
    fillOutlined(ctx, palette.skin, 5);

    line(ctx, centerX - bodyWidth * 0.34, top + 120, centerX + bodyWidth * 0.34, top + 120, palette.detail, 4);

    roundedRect(ctx, centerX - 34, hipY - 78, 68, 40, 10);
    strokePath(ctx, palette.detail, 4);
    return;
  }

  if (look.outfit === 'blazer') {
    roundedRect(ctx, centerX - 30, top, 60, bottom - top + 26, 8);
    fillOutlined(ctx, palette.top, 6);

    for (let x = centerX - 22; x <= centerX + 22; x += 11) {
      line(ctx, x, top + 4, x, bottom + 18, palette.detail, 2.4);
    }

    ctx.beginPath();
    ctx.moveTo(centerX - bodyWidth * 0.48, top - 2);
    ctx.lineTo(centerX - 2, top + 26);
    ctx.lineTo(centerX - 18, top + 128);
    ctx.lineTo(centerX - bodyWidth * 0.38, top + 96);
    ctx.closePath();
    fillOutlined(ctx, palette.outer, 5);

    ctx.beginPath();
    ctx.moveTo(centerX + bodyWidth * 0.48, top - 2);
    ctx.lineTo(centerX + 2, top + 26);
    ctx.lineTo(centerX + 18, top + 128);
    ctx.lineTo(centerX + bodyWidth * 0.38, top + 96);
    ctx.closePath();
    fillOutlined(ctx, palette.outer, 5);

    ellipsePath(ctx, centerX - 2, bottom - 12, 5, 5);
    fillOutlined(ctx, INK, 2.5);
    ellipsePath(ctx, centerX - 2, bottom + 30, 5, 5);
    fillOutlined(ctx, INK, 2.5);
    line(ctx, centerX - 30, hipY - 6, centerX + 30, hipY - 6, palette.outer, 5);
    return;
  }

  // Jacket or coat: a V of the base layer under a zipped/buttoned garment.
  const openingWidth = look.outfit === 'coat' ? 26 : 34;

  ctx.beginPath();
  ctx.moveTo(centerX - openingWidth, top - 6);
  ctx.lineTo(centerX + openingWidth, top - 6);
  ctx.lineTo(centerX + openingWidth * 0.55, top + 92);
  ctx.lineTo(centerX - openingWidth * 0.55, top + 92);
  ctx.closePath();
  fillOutlined(ctx, palette.top, 5);

  if (look.quilted) {
    for (let y = top + 20; y < hipY; y += 34) {
      line(ctx, centerX - bodyWidth * 0.42, y, centerX + bodyWidth * 0.42, y, palette.detail, 3.2);
    }

    for (let x = centerX - bodyWidth * 0.34; x <= centerX + bodyWidth * 0.34; x += 30) {
      line(ctx, x, top + 90, x, hipY - 4, palette.detail, 2.4);
    }

    line(ctx, centerX, top + 92, centerX, hipY - 4, INK, 5);
    roundedRect(ctx, centerX - 9, top + 108, 18, 12, 5);
    fillOutlined(ctx, palette.detail, 3);
  } else {
    line(ctx, centerX, top + 92, centerX, hipY - 2, INK, 4.5);

    for (let y = top + 118; y < hipY - 10; y += 46) {
      ellipsePath(ctx, centerX + 14, y, 5, 5);
      fillOutlined(ctx, INK, 2.5);
    }

    line(ctx, centerX - bodyWidth * 0.3, top + 130, centerX - bodyWidth * 0.3, top + 172, palette.detail, 4);
    line(ctx, centerX + bodyWidth * 0.3, top + 130, centerX + bodyWidth * 0.3, top + 172, palette.detail, 4);
  }
}

function drawCharacter(ctx: Paint, character: PubCharacter): void {
  ctx.clearRect(0, 0, CHARACTER_WIDTH, CHARACTER_HEIGHT);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const geometry = figureGeometry(character);
  const { centerX, bodyWidth, shoulderY, hipY, legWidth } = geometry;
  const { palette, look } = character;

  if (look.hair === 'ponytail') {
    drawPonytailBack(ctx, character, geometry);
  }

  const legOffset = legWidth * 0.62;
  drawLeg(ctx, centerX - legOffset, geometry, palette.legs, palette.shoes, -1);
  drawLeg(ctx, centerX + legOffset, geometry, palette.legs, palette.shoes, 1);

  roundedRect(ctx, centerX - bodyWidth / 2, shoulderY, bodyWidth, hipY - shoulderY + 18, 28);
  fillOutlined(ctx, palette.outer);

  if (look.outfit === 'v-neck-dress') {
    ctx.beginPath();
    ctx.moveTo(centerX - bodyWidth * 0.44, hipY - 68);
    ctx.lineTo(centerX + bodyWidth * 0.44, hipY - 68);
    ctx.lineTo(centerX + bodyWidth * 0.62, hipY + 92);
    ctx.lineTo(centerX - bodyWidth * 0.62, hipY + 92);
    ctx.closePath();
    fillOutlined(ctx, palette.outer);
    line(ctx, centerX - bodyWidth * 0.5, hipY + 40, centerX + bodyWidth * 0.5, hipY + 40, palette.detail, 4);
  }

  const sleeveColor = palette.outer;
  const sleeveWidth = 30;
  const shoulderX = bodyWidth / 2 - 6;

  if (look.claspedHands) {
    drawArm(
      ctx,
      centerX - shoulderX,
      shoulderY + 16,
      centerX - 16,
      hipY + 6,
      sleeveWidth,
      sleeveColor,
      palette.skin,
    );
    drawArm(
      ctx,
      centerX + shoulderX,
      shoulderY + 16,
      centerX + 16,
      hipY + 6,
      sleeveWidth,
      sleeveColor,
      palette.skin,
    );

    roundedRect(ctx, centerX - 24, hipY - 2, 48, 24, 12);
    fillOutlined(ctx, palette.skin, 6);
  } else {
    drawArm(
      ctx,
      centerX - shoulderX,
      shoulderY + 14,
      centerX - shoulderX - 10,
      hipY + 26,
      sleeveWidth,
      sleeveColor,
      palette.skin,
    );
    drawArm(
      ctx,
      centerX + shoulderX,
      shoulderY + 14,
      centerX + shoulderX + 10,
      hipY + 26,
      sleeveWidth,
      sleeveColor,
      palette.skin,
    );
  }

  drawChest(ctx, character, geometry);
  drawHead(ctx, character, geometry);
}

export function createCharacterTexture(character: PubCharacter): THREE.CanvasTexture {
  const canvas = createCanvas(CHARACTER_WIDTH, CHARACTER_HEIGHT);
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('A 2D canvas context is required to draw the pub characters.');
  }

  drawCharacter(ctx, character);

  return toTexture(canvas);
}

export function createNameLabelTexture(name: string): THREE.CanvasTexture {
  const canvas = createCanvas(360, 110);
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('A 2D canvas context is required to draw the name labels.');
  }

  ctx.lineJoin = 'round';
  roundedRect(ctx, 16, 14, 328, 82, 34);
  fillOutlined(ctx, '#f6ead3', 7);

  ctx.fillStyle = INK;
  ctx.font = "800 44px 'Arial Black', 'Arial Bold', Arial, sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 180, 57);

  return toTexture(canvas);
}

export function createSignTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const canvas = createCanvas(900, 300);
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('A 2D canvas context is required to draw the pub sign.');
  }

  ctx.lineJoin = 'round';
  roundedRect(ctx, 14, 14, 872, 272, 30);
  fillOutlined(ctx, '#f7ecd7', 12);

  roundedRect(ctx, 36, 36, 828, 228, 20);
  strokePath(ctx, '#2f6b46', 6);

  ctx.fillStyle = '#234d33';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Shrink the title until it fits the inner frame, so both the pub name and
  // the "TUDÁS CENTRUM" facade sign render without clipping.
  let titleSize = 128;

  do {
    ctx.font = `900 ${titleSize}px 'Arial Black', 'Arial Bold', Arial, sans-serif`;
    titleSize -= 4;
  } while (ctx.measureText(title).width > 780 && titleSize > 40);

  ctx.fillText(title, 450, 140);

  ctx.fillStyle = '#7a3b22';
  ctx.font = "800 46px 'Arial Black', 'Arial Bold', Arial, sans-serif";
  ctx.fillText(subtitle, 450, 228);

  line(ctx, 250, 190, 330, 190, '#c9a15f', 6);
  line(ctx, 570, 190, 650, 190, '#c9a15f', 6);

  return toTexture(canvas);
}

export function createPlaqueTexture(): THREE.CanvasTexture {
  const canvas = createCanvas(620, 220);
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('A 2D canvas context is required to draw the plaque.');
  }

  roundedRect(ctx, 10, 10, 600, 200, 18);
  fillOutlined(ctx, '#1f4d33', 10);

  roundedRect(ctx, 28, 28, 564, 164, 12);
  strokePath(ctx, '#e8d5a8', 5);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f6ead3';
  ctx.font = "900 70px 'Arial Black', 'Arial Bold', Arial, sans-serif";
  ctx.fillText('RETEK UTCA 14', 310, 96);

  ctx.fillStyle = '#c9a15f';
  ctx.font = "700 34px 'Arial Black', 'Arial Bold', Arial, sans-serif";
  ctx.fillText('GRÁNIT PRESSZÓ', 310, 160);

  return toTexture(canvas);
}

export function createWoodTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const random = seededRandom(42);

  if (!ctx) {
    throw new Error('A 2D canvas context is required to draw the wood texture.');
  }

  ctx.fillStyle = '#8a5a30';
  ctx.fillRect(0, 0, size, size);

  for (let plank = 0; plank < 4; plank += 1) {
    const x = plank * (size / 4);
    const shade = plank % 2 === 0 ? 'rgba(255, 214, 160, 0.10)' : 'rgba(60, 28, 8, 0.12)';
    ctx.fillStyle = shade;
    ctx.fillRect(x, 0, size / 4, size);

    ctx.strokeStyle = 'rgba(38, 18, 6, 0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();

    for (let grain = 0; grain < 8; grain += 1) {
      const grainX = x + 8 + random() * (size / 4 - 16);
      ctx.strokeStyle = `rgba(64, 32, 12, ${0.14 + random() * 0.2})`;
      ctx.lineWidth = 1.5 + random() * 2.5;
      ctx.beginPath();
      ctx.moveTo(grainX, 0);

      for (let y = 0; y <= size; y += 48) {
        ctx.lineTo(grainX + Math.sin((y / size) * Math.PI * 6 + random() * 3) * 5, y);
      }

      ctx.stroke();
    }
  }

  for (let knot = 0; knot < 6; knot += 1) {
    const knotX = random() * size;
    const knotY = random() * size;
    ctx.strokeStyle = 'rgba(54, 26, 8, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(knotX, knotY, 9 + random() * 8, 5 + random() * 5, random(), 0, Math.PI * 2);
    ctx.stroke();
  }

  const texture = toTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;

  return texture;
}

export function createFloorTexture(): THREE.CanvasTexture {
  const size = 512;
  const tile = size / 4;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const random = seededRandom(7);

  if (!ctx) {
    throw new Error('A 2D canvas context is required to draw the floor texture.');
  }

  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column < 4; column += 1) {
      const isDark = (row + column) % 2 === 0;
      ctx.fillStyle = isDark ? '#c9a578' : '#e7d8bd';
      ctx.fillRect(column * tile, row * tile, tile, tile);

      ctx.strokeStyle = 'rgba(60, 42, 26, 0.35)';
      ctx.lineWidth = 3;
      ctx.strokeRect(column * tile + 2, row * tile + 2, tile - 4, tile - 4);

      for (let speck = 0; speck < 12; speck += 1) {
        ctx.fillStyle = isDark
          ? `rgba(90, 62, 38, ${0.05 + random() * 0.08})`
          : `rgba(120, 92, 60, ${0.04 + random() * 0.06})`;
        ctx.beginPath();
        ctx.arc(
          column * tile + random() * tile,
          row * tile + random() * tile,
          1 + random() * 3,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
  }

  const texture = toTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;

  return texture;
}

export function createAwningTexture(): THREE.CanvasTexture {
  const canvas = createCanvas(256, 128);
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('A 2D canvas context is required to draw the awning.');
  }

  ctx.fillStyle = '#f3e6cc';
  ctx.fillRect(0, 0, 256, 128);

  for (let stripe = 0; stripe < 8; stripe += 1) {
    if (stripe % 2 === 0) {
      continue;
    }

    ctx.fillStyle = '#4c8b5c';
    ctx.fillRect(stripe * 32, 0, 32, 128);
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.fillRect(0, 104, 256, 24);

  const texture = toTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;

  return texture;
}

export function createPosterTexture(title: string, accent: string): THREE.CanvasTexture {
  const canvas = createCanvas(320, 420);
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('A 2D canvas context is required to draw the poster.');
  }

  roundedRect(ctx, 8, 8, 304, 404, 12);
  fillOutlined(ctx, '#1d2c24', 8);

  roundedRect(ctx, 28, 28, 264, 364, 8);
  strokePath(ctx, '#e8d5a8', 4);

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(160, 168, 62, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1d2c24';
  roundedRect(ctx, 122, 140, 76, 58, 10);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(198, 164, 14, -Math.PI / 2, Math.PI / 2);
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1d2c24';
  ctx.stroke();

  ctx.fillStyle = '#f6ead3';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = "900 46px 'Arial Black', 'Arial Bold', Arial, sans-serif";
  ctx.fillText(title, 160, 290);
  ctx.fillStyle = '#c9a15f';
  ctx.font = "700 26px 'Arial Black', 'Arial Bold', Arial, sans-serif";
  ctx.fillText('GRÁNIT PRESSZÓ', 160, 340);

  return toTexture(canvas);
}

export interface AnimatedCanvasTexture {
  readonly texture: THREE.CanvasTexture;
  draw(timeSeconds: number): void;
}

/**
 * The TV screen is drawn entirely in code: shifting colour bars, a bouncing
 * cartoon ball and a scrolling ticker. The scene loop asks for a redraw, so no
 * external video or image is ever loaded.
 */
export function createTvScreenTexture(): AnimatedCanvasTexture {
  const width = 512;
  const height = 288;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('A 2D canvas context is required to draw the TV screen.');
  }

  const texture = toTexture(canvas);

  const draw = (timeSeconds: number): void => {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.fillStyle = '#101a24';
    ctx.fillRect(0, 0, width, height);

    // Drifting colour bars behind the cartoon.
    const bars = 6;
    const barWidth = width / bars;

    for (let index = 0; index < bars; index += 1) {
      const hue = (index * 58 + timeSeconds * 40) % 360;
      ctx.fillStyle = `hsl(${hue} 78% 54%)`;
      ctx.fillRect(index * barWidth, 0, barWidth + 1, height * 0.72);
    }

    // A grinning sun character in the middle of the picture.
    const faceX = width * 0.5 + Math.sin(timeSeconds * 0.9) * width * 0.16;
    const faceY = height * 0.34 + Math.cos(timeSeconds * 1.3) * height * 0.05;

    ctx.beginPath();
    ctx.arc(faceX, faceY, 46, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = INK;
    ctx.stroke();

    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      ctx.arc(faceX + side * 15, faceY - 8, 5, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(faceX, faceY + 6, 19, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.stroke();

    // Bouncing ball.
    const ballX = width * 0.5 + Math.sin(timeSeconds * 1.8) * width * 0.34;
    const ballY = height * 0.18 + Math.abs(Math.sin(timeSeconds * 2.6)) * height * 0.24;

    ctx.beginPath();
    ctx.arc(ballX, ballY, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#f25c54';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Scrolling ticker.
    ctx.fillStyle = '#0c1118';
    ctx.fillRect(0, height * 0.74, width, height * 0.26);

    ctx.fillStyle = '#f6ead3';
    ctx.font = "800 30px 'Arial Black', 'Arial Bold', Arial, sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      'GRÁNIT TV · MA IS NYITVA',
      width / 2 + Math.sin(timeSeconds * 1.2) * 42,
      height * 0.87,
    );

    // Faint scanlines for the old CRT look.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';

    for (let y = 0; y < height; y += 6) {
      ctx.fillRect(0, y, width, 2);
    }

    texture.needsUpdate = true;
  };

  draw(0);

  return { texture, draw };
}

export function createChalkboardTexture(): THREE.CanvasTexture {
  const canvas = createCanvas(512, 384);
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('A 2D canvas context is required to draw the chalkboard.');
  }

  roundedRect(ctx, 8, 8, 496, 368, 10);
  fillOutlined(ctx, '#20241f', 10);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f3e6c8';
  ctx.font = "800 44px 'Arial Black', 'Arial Bold', Arial, sans-serif";
  ctx.fillText('MAI AJÁNLAT', 46, 72);

  line(ctx, 46, 108, 466, 108, '#c9a15f', 4);

  const rows: readonly (readonly [string, string])[] = [
    ['Eszpresszó', '390 Ft'],
    ['Cappuccino', '590 Ft'],
    ['Kávé tejszínhabbal', '690 Ft'],
    ['Sajtos rúd', '450 Ft'],
    ['Citromos víz', '350 Ft'],
  ];

  ctx.font = "600 30px 'Arial', sans-serif";
  rows.forEach(([label, price], index) => {
    const y = 156 + index * 44;
    ctx.fillStyle = '#efe4cc';
    ctx.textAlign = 'left';
    ctx.fillText(label, 52, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#c9a15f';
    ctx.fillText(price, 460, y);
  });

  return toTexture(canvas);
}
