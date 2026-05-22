import { supabaseAdmin } from "./supabase";

const BUCKET_NAME = "game-headers";

/**
 * Ensures that the public 'game-headers' bucket exists in Supabase Storage.
 * Creates it with public access enabled if it is missing.
 */
export async function ensureBucketExists(): Promise<boolean> {
  try {
    const { data: buckets, error: listError } = await supabaseAdmin.storage.listBuckets();
    if (listError) {
      console.warn("[Storage Engine] Failed to list buckets:", listError.message);
      return false;
    }

    const exists = buckets.some((b) => b.name === BUCKET_NAME);
    if (exists) return true;

    console.log(`[Storage Engine] Bucket '${BUCKET_NAME}' not found. Creating it dynamically...`);
    const { error: createError } = await supabaseAdmin.storage.createBucket(BUCKET_NAME, {
      public: true,
      allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
      fileSizeLimit: 1024 * 1024 * 5, // 5MB limit
    });

    if (createError) {
      console.error("[Storage Engine] Failed to create bucket:", createError.message);
      return false;
    }

    console.log(`[Storage Engine] Public bucket '${BUCKET_NAME}' created successfully!`);
    return true;
  } catch (err) {
    console.error("[Storage Engine] Error ensuring bucket exists:", err);
    return false;
  }
}

/**
 * Downloads a Steam game header image from Steam and uploads it to Supabase Storage.
 * Returns the public CDN URL of the cached asset.
 */
export async function uploadSteamHeaderToStorage(id: number, steamUrl: string): Promise<string | null> {
  if (!steamUrl) return null;

  try {
    // 1. Ensure the bucket is created and active
    const bucketReady = await ensureBucketExists();
    if (!bucketReady) return null;

    const fileName = `${id}.jpg`;

    // 2. Fetch the Steam image as an ArrayBuffer and convert to a Node Buffer
    // Use a short timeout and headers to look like a browser fetch
    const imgRes = await fetch(steamUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
    });

    if (!imgRes.ok) {
      throw new Error(`Steam CDN returned status ${imgRes.status}`);
    }

    const arrayBuffer = await imgRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 3. Upload/Upsert buffer into Supabase Storage
    const { error: uploadError } = await supabaseAdmin.storage
      .from(BUCKET_NAME)
      .upload(fileName, buffer, {
        contentType: "image/jpeg",
        upsert: true,
      });

    if (uploadError) {
      console.warn(`[Storage Engine] Failed to upload header for appid ${id}:`, uploadError.message);
      return null;
    }

    // 4. Retrieve and return the public CDN URL
    const { data } = supabaseAdmin.storage.from(BUCKET_NAME).getPublicUrl(fileName);
    if (data && data.publicUrl) {
      console.log(`[Storage Engine] Successfully cached header to Supabase for appid ${id}: ${data.publicUrl}`);
      return data.publicUrl;
    }

    return null;
  } catch (err: any) {
    console.error(`[Storage Engine] Error caching header for appid ${id} from url ${steamUrl}:`, err.message || err);
    return null;
  }
}
