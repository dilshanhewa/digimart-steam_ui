import { loadEnvConfig } from "@next/env";
// Load environment variables from .env.local before importing any Supabase clients
loadEnvConfig(process.cwd());

import { supabaseAdmin } from "./supabase";
import { uploadSteamHeaderToStorage } from "./storageEngine";

async function runMigration() {
  console.log("🚀 Starting retroactive cover image migration to Supabase Storage...");

  // 1. Query all products from Supabase products table
  console.log("📥 Fetching products from database...");
  const { data: products, error: fetchError } = await supabaseAdmin
    .from("products")
    .select("id, name, image_url, is_free");

  if (fetchError) {
    console.error("❌ Failed to fetch products from Supabase:", fetchError.message);
    process.exit(1);
  }

  if (!products || products.length === 0) {
    console.log("ℹ️ No products found in the database. Seeding may be required.");
    return;
  }

  console.log(`📦 Found ${products.length} products total in the database.`);

  // Filter for products that need migration:
  // - Must not be free (is_free = false)
  // - image_url exists
  // - image_url contains "steamstatic" or "steampowered" (Steam hosted)
  // - image_url does NOT contain "supabase.co" (already migrated)
  const pendingProducts = products.filter((p) => {
    if (p.is_free) return false;
    const url = p.image_url;
    if (!url) return false;
    const isSteamHosted = url.includes("steamstatic.com") || url.includes("steampowered.com");
    const isSupabaseHosted = url.includes("supabase.co");
    return isSteamHosted && !isSupabaseHosted;
  });

  console.log(`🎯 Identified ${pendingProducts.length} products that require image migration.`);

  if (pendingProducts.length === 0) {
    console.log("✅ All product images are already migrated to Supabase CDN!");
    return;
  }

  let successCount = 0;
  let failCount = 0;

  // Migrate in small sequential batches or one-by-one to prevent rate limits and ensure maximum stability
  for (let i = 0; i < pendingProducts.length; i++) {
    const product = pendingProducts[i];
    const indexStr = `[${i + 1}/${pendingProducts.length}]`;
    console.log(`\n🔄 ${indexStr} Migrating image for "${product.name}" (ID: ${product.id})...`);
    console.log(`   Source URL: ${product.image_url}`);

    try {
      // Upload steam image to Supabase storage bucket
      const cdnUrl = await uploadSteamHeaderToStorage(product.id, product.image_url!);

      if (cdnUrl) {
        console.log(`   ✅ Uploaded successfully! Public CDN URL: ${cdnUrl}`);
        
        // Update the image_url in the database
        const { error: updateError } = await supabaseAdmin
          .from("products")
          .update({ image_url: cdnUrl, cached_at: new Date().toISOString() })
          .eq("id", product.id);

        if (updateError) {
          console.error(`   ❌ Failed to update database image_url for "${product.name}":`, updateError.message);
          failCount++;
        } else {
          console.log(`   ✨ Updated product row in Supabase database!`);
          successCount++;
        }
      } else {
        console.error(`   ❌ Failed to download or upload image for "${product.name}".`);
        failCount++;
      }
    } catch (err: any) {
      console.error(`   ❌ Unexpected error migrating image for appid ${product.id}:`, err.message || err);
      failCount++;
    }

    // Small delay between migrations to be very gentle on servers
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  console.log("\n🏁 Image Migration Complete!");
  console.log(`📊 Total Processed: ${pendingProducts.length}`);
  console.log(`✅ Successfully Migrated: ${successCount}`);
  console.log(`❌ Failed: ${failCount}`);
}

runMigration().catch((err) => {
  console.error("Fatal image migration failure:", err);
  process.exit(1);
});
