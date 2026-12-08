import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';

// Configure Cloudinary SDK singleton with server-side secrets
cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true
});

export interface CloudinarySignatureRequest {
  folder?: string;
  resourceType?: 'image' | 'video' | 'raw' | 'auto';
  publicId?: string;
  tags?: string[];
  eager?: string;
  context?: Record<string, string>;
}

export interface CloudinarySignatureResponse {
  timestamp: number;
  signature: string;
  apiKey: string;
  cloudName: string;
  folder: string;
  resourceType: string;
  uploadUrl: string;
  publicId?: string;
}

export class CloudinaryService {
  /**
   * Check connection and rate limits for Cloudinary API
   */
  static async checkHealth(): Promise<{ ok: boolean; cloudName: string; details?: any; error?: string }> {
    try {
      const res: any = await new Promise((resolve, reject) => {
        cloudinary.api.ping((err, result) => {
          if (err) return reject(err);
          resolve(result);
        });
      });

      return {
        ok: res?.status === 'ok',
        cloudName: env.CLOUDINARY_CLOUD_NAME,
        details: res
      };
    } catch (err: any) {
      return {
        ok: false,
        cloudName: env.CLOUDINARY_CLOUD_NAME,
        error: err.message
      };
    }
  }

  /**
   * Generate secure cryptographic upload signature for direct browser-to-Cloudinary uploads
   * Zero exposure of CLOUDINARY_API_SECRET to the client
   */
  static generateUploadSignature(options: CloudinarySignatureRequest = {}): CloudinarySignatureResponse {
    const timestamp = Math.round(new Date().getTime() / 1000);
    const folder = options.folder || 'oldverse-tv/media';
    const resourceType = options.resourceType || 'auto';

    const paramsToSign: Record<string, any> = {
      folder,
      timestamp
    };

    if (options.publicId) {
      paramsToSign.public_id = options.publicId;
    }

    if (options.tags && options.tags.length > 0) {
      paramsToSign.tags = options.tags.join(',');
    }

    if (options.eager) {
      paramsToSign.eager = options.eager;
    }

    // Generate SHA-1 / SHA-256 signature using Cloudinary utility
    const signature = cloudinary.utils.api_sign_request(paramsToSign, env.CLOUDINARY_API_SECRET);

    const uploadUrl = `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/${resourceType === 'auto' ? 'auto' : resourceType}/upload`;

    return {
      timestamp,
      signature,
      apiKey: env.CLOUDINARY_API_KEY,
      cloudName: env.CLOUDINARY_CLOUD_NAME,
      folder,
      resourceType,
      uploadUrl,
      publicId: options.publicId
    };
  }

  /**
   * List assets stored in Cloudinary
   */
  static async listAssets(options: {
    resourceType?: 'image' | 'video' | 'raw';
    prefix?: string;
    maxResults?: number;
    nextCursor?: string;
  } = {}): Promise<{ resources: any[]; nextCursor?: string; totalCount?: number }> {
    const resourceType = options.resourceType || 'image';
    const params: any = {
      resource_type: resourceType,
      type: 'upload',
      max_results: options.maxResults || 30
    };

    if (options.prefix) {
      params.prefix = options.prefix;
    }
    if (options.nextCursor) {
      params.next_cursor = options.nextCursor;
    }

    return new Promise((resolve, reject) => {
      cloudinary.api.resources(params, (err, res) => {
        if (err) return reject(err);
        resolve({
          resources: (res?.resources || []).map((r: any) => ({
            assetId: r.asset_id,
            publicId: r.public_id,
            format: r.format,
            version: r.version,
            resourceType: r.resource_type,
            type: r.type,
            createdAt: r.created_at,
            bytes: r.bytes,
            width: r.width,
            height: r.height,
            duration: r.duration,
            url: r.url,
            secureUrl: r.secure_url,
            folder: r.folder
          })),
          nextCursor: res?.next_cursor,
          totalCount: res?.resources?.length || 0
        });
      });
    });
  }

  /**
   * Delete asset from Cloudinary
   */
  static async deleteAsset(publicId: string, resourceType: 'image' | 'video' | 'raw' = 'image'): Promise<{ success: boolean; result: any }> {
    return new Promise((resolve, reject) => {
      cloudinary.uploader.destroy(publicId, { resource_type: resourceType, invalidate: true }, (err, result) => {
        if (err) return reject(err);
        resolve({
          success: result?.result === 'ok' || result?.result === 'not found',
          result
        });
      });
    });
  }

  /**
   * Get transformation / delivery URL helper
   */
  static getOptimizedUrl(publicId: string, options: {
    resourceType?: 'image' | 'video';
    width?: number;
    height?: number;
    quality?: string | number;
    format?: string;
    crop?: string;
  } = {}): string {
    return cloudinary.url(publicId, {
      resource_type: options.resourceType || 'image',
      secure: true,
      width: options.width,
      height: options.height,
      crop: options.crop || 'limit',
      quality: options.quality || 'auto',
      format: options.format || 'auto'
    });
  }

  /**
   * Generate HLS streaming adaptive URL for video publicId
   */
  static getHlsStreamingUrl(publicId: string): string {
    // Cloudinary standard HLS format generates .m3u8 manifest
    return cloudinary.url(publicId, {
      resource_type: 'video',
      secure: true,
      format: 'm3u8',
      streaming_profile: 'full_hd'
    });
  }
}
