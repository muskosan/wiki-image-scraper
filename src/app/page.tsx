'use client';

import { useState } from 'react';
import { WikipediaImageScraper } from './components/WikipediaImageScraper';

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Wikipedia Image Size Analyzer
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Scrape ALL images from 20 random Wikipedia articles and analyze their average file sizes. 
            This tool downloads every image using curl and provides detailed statistics from completely random articles.
          </p>
        </div>
        
        <WikipediaImageScraper />
      </div>
    </div>
  );
}
