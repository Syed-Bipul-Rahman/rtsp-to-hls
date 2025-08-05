const express = require('express');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// Serve static files (HTML, CSS, JS)
app.use(express.static('public'));

// Serve HLS segments
app.use('/hls', express.static('hls'));

// RTSP stream URL
const RTSP_URL = 'rtsp://rtspstream:IvYPUxye7TBTyYkuB_B3e@zephyr.rtsp.stream/movie';

// Create HLS directory if it doesn't exist
if (!fs.existsSync('hls')) {
    fs.mkdirSync('hls');
}

// Start FFmpeg process to convert RTSP to HLS
function startFFmpeg() {
    const ffmpeg = spawn('ffmpeg', [
        '-i', RTSP_URL,
        '-c:v', 'libx264',
        '-c:a', 'aac',
        '-hls_time', '2',
        '-hls_list_size', '3',
        '-hls_flags', 'delete_segments',
        '-f', 'hls',
        'hls/stream.m3u8'
    ]);

    ffmpeg.stdout.on('data', (data) => {
        console.log(`FFmpeg stdout: ${data}`);
    });

    ffmpeg.stderr.on('data', (data) => {
        console.log(`FFmpeg stderr: ${data}`);
    });

    ffmpeg.on('close', (code) => {
        console.log(`FFmpeg process exited with code ${code}`);
        // Restart FFmpeg if it crashes
        setTimeout(startFFmpeg, 5000);
    });

    return ffmpeg;
}

// Start the FFmpeg process
const ffmpegProcess = startFFmpeg();

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('Shutting down...');
    ffmpegProcess.kill('SIGTERM');
    process.exit(0);
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});

// Basic health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});