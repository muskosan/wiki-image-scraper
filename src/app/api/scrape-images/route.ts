import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';

const execAsync = promisify(exec);

interface ImageData {
  url: string;
  filename: string;
  sizeKB: number;
  article: string;
}

interface ScrapingResult {
  images: ImageData[];
  averageSize: number;
  totalImages: number;
  articlesProcessed: string[];
}

// Function to get random Wikipedia articles
async function getRandomWikipediaArticles(count: number): Promise<string[]> {
  const articles: string[] = [];
  
  for (let i = 0; i < count; i++) {
    try {
      const response = await axios.get('https://en.wikipedia.org/api/rest_v1/page/random/summary', {
        headers: {
          'User-Agent': 'WikipediaImageScraper/1.0 (https://example.com/contact) Node.js/Wikipedia-Image-Analyzer'
        }
      });
      
      if (response.data && response.data.title) {
        const title = response.data.title.replace(/\s+/g, '_');
        articles.push(title);
        console.log(`Found random article: ${title}`);
      }
      
      // Small delay between requests
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error) {
      console.error(`Error fetching random article ${i + 1}:`, error);
    }
  }
  
  return articles;
}

async function getWikipediaImages(articleTitle: string): Promise<string[]> {
  try {
    const response = await axios.get(`https://en.wikipedia.org/wiki/${articleTitle}`, {
      headers: {
        'User-Agent': 'WikipediaImageScraper/1.0 (https://example.com/contact) Node.js/Wikipedia-Image-Analyzer'
      }
    });
    
    // More comprehensive regex to find ALL image URLs in the HTML
    const html = response.data as string;
    
    // Find all Wikimedia Commons images (including thumbnails and full-size)
    const imageRegexes = [
      // Standard Commons URLs
      /https?:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/[^"'\s)]+\.(jpg|jpeg|png|gif|webp|svg)/gi,
      // Thumbnail URLs
      /https?:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\/[^"'\s)]+\.(jpg|jpeg|png|gif|webp|svg)/gi,
      // Protocol-relative URLs
      /\/\/upload\.wikimedia\.org\/wikipedia\/commons\/[^"'\s)]+\.(jpg|jpeg|png|gif|webp|svg)/gi,
      /\/\/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\/[^"'\s)]+\.(jpg|jpeg|png|gif|webp|svg)/gi
    ];
    
    const allMatches: string[] = [];
    
    // Apply all regex patterns
    for (const regex of imageRegexes) {
      const matches = html.match(regex);
      if (matches) {
        allMatches.push(...matches);
      }
    }
    
    // Clean up URLs and remove duplicates
    const cleanedUrls = allMatches.map(url => {
      // Convert protocol-relative URLs to HTTPS
      if (url.startsWith('//')) {
        return `https:${url}`;
      }
      return url;
    }).filter(url => {
      // Filter out very small icons and logos
      return !url.includes('20px-') && 
             !url.includes('15px-') && 
             !url.includes('10px-') &&
             !url.includes('Commons-logo') &&
             !url.includes('Wikimedia-logo') &&
             !url.includes('Edit-icon') &&
             !url.includes('Question_book') &&
             !url.includes('Ambox') &&
             !url.includes('Crystal_Clear');
    });
    
    // Remove duplicates and return ALL images (no artificial limit)
    const uniqueUrls: string[] = [...new Set(cleanedUrls)];
    
    console.log(`Found ${uniqueUrls.length} unique images for ${articleTitle}`);
    return uniqueUrls;
    
  } catch (error) {
    console.error(`Error scraping ${articleTitle}:`, error);
    return [];
  }
}

async function downloadAndMeasureImage(url: string, filename: string): Promise<number> {
  try {
    const tempDir = path.join(process.cwd(), 'temp');
    await fs.mkdir(tempDir, { recursive: true });
    
    const filepath = path.join(tempDir, filename);
    
    // Download image using curl
    await execAsync(`curl -s -o "${filepath}" "${url}"`);
    
    // Get file size
    const stats = await fs.stat(filepath);
    const sizeKB = Math.round(stats.size / 1024);
    
    // Clean up the file
    await fs.unlink(filepath);
    
    return sizeKB;
  } catch (error) {
    console.error(`Error downloading ${url}:`, error);
    return 0;
  }
}

export async function POST() {
  try {
    const allImages: ImageData[] = [];
    const articlesProcessed: string[] = [];
    
    console.log('Starting Wikipedia image scraping with random articles...');
    
    // Get 20 random Wikipedia articles
    const randomArticles = await getRandomWikipediaArticles(20);
    console.log(`Found ${randomArticles.length} random articles to process`);
    
    for (const article of randomArticles) {
      console.log(`Processing article: ${article}`);
      
      const imageUrls = await getWikipediaImages(article);
      articlesProcessed.push(article);
      
      console.log(`Found ${imageUrls.length} images for article: ${article}`);
      
      for (let i = 0; i < imageUrls.length; i++) {
        const url = imageUrls[i];
        const extension = url.split('.').pop()?.toLowerCase() || 'jpg';
        const filename = `${article}_${i + 1}.${extension}`;
        
        console.log(`Downloading image ${i + 1}/${imageUrls.length}: ${filename}`);
        const sizeKB = await downloadAndMeasureImage(url, filename);
        
        if (sizeKB > 0) {
          allImages.push({
            url,
            filename,
            sizeKB,
            article: article.replace(/_/g, ' ')
          });
          console.log(`Successfully processed ${filename}: ${sizeKB}KB`);
        } else {
          console.log(`Failed to download ${filename}`);
        }
        
        // Small delay between image downloads to be respectful
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      
      // Add a delay between articles
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    const totalSize = allImages.reduce((sum, img) => sum + img.sizeKB, 0);
    const averageSize = allImages.length > 0 ? Math.round(totalSize / allImages.length) : 0;
    
    const result: ScrapingResult = {
      images: allImages,
      averageSize,
      totalImages: allImages.length,
      articlesProcessed: articlesProcessed.map(a => a.replace(/_/g, ' '))
    };
    
    console.log(`Scraping complete. Found ${allImages.length} images with average size ${averageSize}KB`);
    
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error in scraping process:', error);
    return NextResponse.json(
      { error: 'Failed to scrape images' },
      { status: 500 }
    );
  }
}