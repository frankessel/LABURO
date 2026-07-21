// Temporary script to generate icon PNGs from SVG
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const sizes = [96, 192, 512];
const svgPath = path.join(__dirname, '../public/icon-base.svg');
const publicDir = path.join(__dirname, '../public');

async function generateIcons() {
  try {
    const svgBuffer = fs.readFileSync(svgPath);
    
    for (const size of sizes) {
      // Standard icon
      await sharp(svgBuffer)
        .resize(size, size)
        .png()
        .toFile(path.join(publicDir, `icon-${size}.png`));
      
      // Maskable icon
      await sharp(svgBuffer)
        .resize(size, size)
        .png()
        .toFile(path.join(publicDir, `icon-${size}-maskable.png`));
      
      console.log(`Generated icon-${size}.png and icon-${size}-maskable.png`);
    }
    
    // Generate screenshot placeholders
    const screenshotSizes = [
      { name: 'screenshot-1', width: 540, height: 720 },
      { name: 'screenshot-2', width: 1280, height: 720 }
    ];
    
    for (const screenshot of screenshotSizes) {
      await sharp({
        create: {
          width: screenshot.width,
          height: screenshot.height,
          channels: 3,
          background: { r: 26, g: 26, b: 26 }
        }
      })
      .png()
      .toFile(path.join(publicDir, `${screenshot.name}.png`));
      
      console.log(`Generated ${screenshot.name}.png`);
    }
    
    console.log('All icons generated successfully!');
  } catch (error) {
    console.error('Error generating icons:', error);
    process.exit(1);
  }
}

generateIcons();
