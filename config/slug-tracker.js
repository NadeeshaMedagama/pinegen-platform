const fs = require('fs');
const path = require('path');

const TRACKER_FILE = path.join(__dirname, 'slug-tracker.json');

/**
 * Loads the slug tracker from file
 */
function loadSlugTracker() {
  try {
    const data = fs.readFileSync(TRACKER_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    // If file doesn't exist or is invalid, return empty tracker
    return {
      lastUpdated: null,
      blogSlugs: {},
    };
  }
}

/**
 * Saves the slug tracker to file
 */
function saveSlugTracker(tracker) {
  try {
    tracker.lastUpdated = new Date().toISOString();
    fs.writeFileSync(TRACKER_FILE, JSON.stringify(tracker, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('Error saving slug tracker:', error);
    return false;
  }
}

/**
 * Fetches current blog slugs from Strapi
 * Uses Node.js compatible HTTP client
 */
async function fetchCurrentSlugsFromStrapi() {
  const { getStrapiUrl } = require('../lib/serverPublicConfig.js');
  const strapiUrl = getStrapiUrl();
  if (!strapiUrl) {
    console.warn('[Slug Tracker] STRAPI_URL not set, cannot fetch slugs');
    return {};
  }

  try {
    const slugs = {};
    
    // Use Node.js built-in fetch (available in Node 18+) or fallback to https module
    let fetchFn;
    try {
      // Try to use global fetch (Node 18+)
      fetchFn = typeof fetch !== 'undefined' ? fetch : require('node-fetch');
    } catch {
      // Fallback to https module for older Node versions
      const https = require('https');
      const http = require('http');
      const url = require('url');
      
      fetchFn = (urlString, options) => {
        return new Promise((resolve, reject) => {
          const parsedUrl = url.parse(urlString);
          const client = parsedUrl.protocol === 'https:' ? https : http;
          
          const req = client.request(urlString, (res) => {
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => {
              resolve({
                ok: res.statusCode >= 200 && res.statusCode < 300,
                json: () => Promise.resolve(JSON.parse(data)),
                status: res.statusCode,
              });
            });
          });
          
          req.on('error', reject);
          req.end();
        });
      };
    }
    
    // Fetch from both regular blogs and hot blogs
    const endpoints = ['pine-script-ais', 'pine-script-ai-hot-blogs'];
    
    const failedEndpoints = [];

    for (const endpoint of endpoints) {
      try {
        let page = 1;
        let hasMore = true;
        const pageSize = 100;
        
        while (hasMore) {
          const urlString = `${strapiUrl}/api/${endpoint}?populate=*&pagination[page]=${page}&pagination[pageSize]=${pageSize}`;
          const response = await fetchFn(urlString, { cache: 'no-store' });
          
          if (!response.ok) break;
          
          const data = await response.json();
          const posts = data?.data || [];
          
          if (posts.length === 0) break;
          
          posts.forEach((post) => {
            const slug = post.attributes?.slug || post.slug;
            const id = post.id || post.documentId;
            if (slug && id) {
              // Store slug with its ID for tracking
              // If same slug exists from different endpoint, keep the one with latest update
              if (!slugs[slug] || 
                  (post.attributes?.updatedAt || post.updatedAt) > slugs[slug].updatedAt) {
                slugs[slug] = {
                  id: String(id),
                  endpoint: endpoint,
                  updatedAt: post.attributes?.updatedAt || post.updatedAt || new Date().toISOString(),
                };
              }
            }
          });
          
          const pagination = data?.meta?.pagination;
          if (pagination && page < pagination.pageCount) {
            page++;
          } else {
            hasMore = false;
          }
          
          // Safety limit
          if (page > 100) break;
        }
      } catch (error) {
        failedEndpoints.push(`${endpoint} (${error?.message || "unknown error"})`);
      }
    }

    if (failedEndpoints.length > 0) {
      console.warn(
        `[Slug Tracker] Failed to fetch ${failedEndpoints.length}/${endpoints.length} endpoints; continuing without those slugs: ${failedEndpoints.join(", ")}`,
      );
    }
    
    return slugs;
  } catch (error) {
    console.error('[Slug Tracker] Error fetching current slugs from Strapi:', error);
    return {};
  }
}

/**
 * Compares old and new slugs to detect changes and generate redirects
 */
function detectSlugChanges(oldSlugs, newSlugs) {
  const redirects = [];
  const slugMap = {}; // Map old slug ID to new slug
  
  // Create a map of ID to slug for old slugs
  const oldSlugById = {};
  Object.entries(oldSlugs).forEach(([slug, data]) => {
    if (data.id) {
      oldSlugById[data.id] = slug;
    }
  });
  
  // Check each new slug
  Object.entries(newSlugs).forEach(([newSlug, newData]) => {
    const id = newData.id;
    
    // If this ID existed before with a different slug, it's a redirect
    if (oldSlugById[id] && oldSlugById[id] !== newSlug) {
      const oldSlug = oldSlugById[id];
      redirects.push({
        oldSlug: oldSlug,
        newSlug: newSlug,
        reason: `Auto-detected: Slug changed for post ID ${id}`,
        detectedAt: new Date().toISOString(),
      });
    }
  });
  
  return redirects;
}

/**
 * Updates the slug tracker and returns detected redirects
 * IMPORTANT: Only call this during build time, not during dev server startup
 */
async function updateSlugTracker() {
  // Skip if in development mode to prevent file writes that trigger restarts
  if (process.env.NODE_ENV === 'development') {
    return [];
  }
  
  const tracker = loadSlugTracker();
  const currentSlugs = await fetchCurrentSlugsFromStrapi();
  
  // If no previous data, just save current state
  if (!tracker.lastUpdated || Object.keys(tracker.blogSlugs).length === 0) {
    saveSlugTracker({
      lastUpdated: new Date().toISOString(),
      blogSlugs: currentSlugs,
    });
    return [];
  }
  
  // Detect changes
  const detectedRedirects = detectSlugChanges(tracker.blogSlugs, currentSlugs);
  
  // Only update tracker if there are actual changes to prevent unnecessary file writes
  const hasChanges = detectedRedirects.length > 0 || 
    JSON.stringify(tracker.blogSlugs) !== JSON.stringify(currentSlugs);
  
  if (hasChanges) {
    saveSlugTracker({
      lastUpdated: new Date().toISOString(),
      blogSlugs: currentSlugs,
    });
  }
  
  return detectedRedirects;
}

module.exports = {
  loadSlugTracker,
  saveSlugTracker,
  fetchCurrentSlugsFromStrapi,
  detectSlugChanges,
  updateSlugTracker,
};
