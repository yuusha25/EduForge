const fs = require('fs');
const path = require('path');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');
const { fromPath } = require('pdf2pic');

// Set ffmpeg path from the installer
ffmpeg.setFfmpegPath(ffmpegInstaller.path);

// Ensure temp directory exists
const tempDir = path.join(__dirname, '../../temp');
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

/**
 * Extract audio from an MP4 video file as a 16kHz mono MP3.
 * @param {string} videoPath - Absolute path to the uploaded MP4 file.
 * @returns {Promise<string>} - Path to the extracted MP3 audio file.
 */
const extractAudio = (videoPath) => {
  return new Promise((resolve, reject) => {
    const outputFilename = `audio-${Date.now()}.mp3`;
    const outputPath = path.join(tempDir, outputFilename);

    ffmpeg(videoPath)
      .noVideo()
      .audioFrequency(16000)
      .audioChannels(1)
      .format('mp3')
      .on('error', (err) => {
        console.error('FFmpeg error:', err.message);
        reject(new Error(`Failed to extract audio: ${err.message}`));
      })
      .on('end', () => {
        resolve(outputPath);
      })
      .save(outputPath);
  });
};

/**
 * Convert PDF pages to base64-encoded JPEG images.
 * Useful for scanned PDFs where text extraction yields nothing.
 * @param {string} pdfPath - Absolute path to the PDF file.
 * @returns {Promise<string[]>} - Array of base64-encoded JPEG strings.
 */
const pdfToBase64Images = async (pdfPath) => {
  const options = {
    density: 200,
    saveFilename: `page-${Date.now()}`,
    savePath: tempDir,
    format: 'jpeg',
    width: 1200,
    height: 1600,
  };

  const converter = fromPath(pdfPath, options);

  // Get total pages by converting page 1 first to test, then bulk convert
  // pdf2pic's bulk method converts all pages
  const results = await converter.bulk(-1, { responseType: 'base64' });

  const base64Images = results
    .filter((result) => result.base64)
    .map((result) => result.base64);

  return base64Images;
};

module.exports = {
  extractAudio,
  pdfToBase64Images,
};
