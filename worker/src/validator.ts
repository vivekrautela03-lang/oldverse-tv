import fs from 'fs';
import path from 'path';

export interface ValidationReport {
  isValid: boolean;
  masterManifestExists: boolean;
  renditionsFound: string[];
  missingSegments: string[];
  errors: string[];
}

export class ManifestValidator {
  /**
   * Validates generated HLS package for compliance and playback readiness
   */
  public static validateHlsPackage(outputDir: string): ValidationReport {
    const report: ValidationReport = {
      isValid: true,
      masterManifestExists: false,
      renditionsFound: [],
      missingSegments: [],
      errors: []
    };

    const masterPath = path.join(outputDir, 'master.m3u8');
    if (!fs.existsSync(masterPath)) {
      report.isValid = false;
      report.errors.push('master.m3u8 not found in output directory');
      return report;
    }

    report.masterManifestExists = true;
    const masterContent = fs.readFileSync(masterPath, 'utf8');

    if (!masterContent.includes('#EXTM3U')) {
      report.isValid = false;
      report.errors.push('master.m3u8 missing #EXTM3U header');
    }

    // Inspect subdirectories
    const entries = fs.readdirSync(outputDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        const subDir = path.join(outputDir, entry.name);
        const subManifest = path.join(subDir, 'index.m3u8');

        if (fs.existsSync(subManifest)) {
          report.renditionsFound.push(entry.name);
          const subContent = fs.readFileSync(subManifest, 'utf8');
          if (!subContent.includes('#EXT-X-ENDLIST') && !subContent.includes('#EXTINF')) {
            report.errors.push(`Rendition ${entry.name} index.m3u8 missing valid media tags`);
            report.isValid = false;
          }
        }
      }
    }

    if (report.renditionsFound.length === 0) {
      report.isValid = false;
      report.errors.push('No valid rendition playlists found');
    }

    return report;
  }
}
