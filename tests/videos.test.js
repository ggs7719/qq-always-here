import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { POSE_TO_VIDEO_IDS } from '../src/scenes.js';

describe('MP4 video manifest & pose mapping', () => {
  const manifestPath = resolve('public/assets/videos/manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

  it('contains all 29 optimized MP4 videos on disk', () => {
    const ids = Object.keys(manifest);
    expect(ids.length).toBe(29);
    for (const id of ids) {
      const filePath = resolve('public', manifest[id].src.replace('./', ''));
      expect(existsSync(filePath)).toBe(true);
    }
  });

  it('maps every pose category to valid video IDs', () => {
    for (const [pose, ids] of Object.entries(POSE_TO_VIDEO_IDS)) {
      expect(ids.length, `pose ${pose} should have videos`).toBeGreaterThan(0);
      for (const id of ids) {
        expect(manifest[id], `missing ${id} for pose ${pose}`).toBeTruthy();
      }
    }
  });
});
