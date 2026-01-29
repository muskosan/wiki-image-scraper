# Wikipedia Image Size Analyzer

A Next.js application that scrapes images from random Wikipedia articles and analyzes their file sizes.

## Features

- Fetches 20 completely random Wikipedia articles using Wikipedia's random API
- Downloads ALL images from each article (not just a few)
- Downloads images using curl and measures their file sizes
- Displays results in a clean, tabular format with Tailwind CSS styling
- Shows summary statistics including average image size
- Color-coded file sizes for easy visualization

## How it works

1. The app fetches 20 random Wikipedia articles using Wikipedia's random article API
2. Extracts ALL image URLs from each article using comprehensive regex patterns
3. Downloads each image temporarily using curl
4. Measures the file size in KB
5. Displays comprehensive results in a responsive table

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

## Usage

1. Click the "Start Scraping" button
2. Wait for the scraping process to complete (this may take a few minutes)
3. View the results in the summary cards and detailed table
4. Each run will analyze completely different random articles!

## Technical Details

- Built with Next.js 16 and React 19
- Uses Tailwind CSS for styling
- Server-side scraping with regex-based image extraction
- Axios for HTTP requests
- Wikipedia's random article API for true randomness
- File system operations for temporary image storage

## Randomness

Each time you run the scraper, you'll get completely different Wikipedia articles thanks to Wikipedia's random article API. This means every analysis provides unique insights into the diversity of Wikipedia's image content across different topics and subjects.
