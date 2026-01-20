const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (require('electron-squirrel-startup')) {
  app.quit();
}

let mainWindow;

const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    frame: true, // Native frame for now, can go frameless for "Premium" later
    titleBarStyle: 'hidden', // Modern style
    titleBarOverlay: {
      color: '#0f172a', // Slate-900
      symbolColor: '#ffffff',
    },
    backgroundColor: '#0f172a',
    title: 'AST Downloader',
    icon: app.isPackaged
      ? path.join(__dirname, '../dist/icon.png')
      : path.join(__dirname, '../public/icon.png')
  });

  // Load the index.html of the app.
  if (!app.isPackaged && process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    // mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
};

app.on('ready', createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// IPC Handlers
ipcMain.handle('get-app-version', () => app.getVersion());

ipcMain.handle('open-file', async (event, filePath) => {
  const { shell } = require('electron');

  // Security: Ensure the path is within the downloads folder to prevent path traversal
  const downloadsPath = app.getPath('downloads');
  const absolutePath = path.resolve(filePath);

  if (filePath && fs.existsSync(filePath) && absolutePath.startsWith(downloadsPath)) {
    await shell.openPath(absolutePath);
  } else {
    console.warn(`Blocked attempt to open file outside downloads: ${filePath}`);
  }
});

ipcMain.handle('download-video', async (event, url, options) => {
  // Security: Basic URL validation
  try {
    new URL(url);
  } catch (e) {
    return Promise.reject("Invalid URL provided");
  }

  // Resolve paths to binaries
  const isDev = process.env.NODE_ENV === 'development';
  const basePath = isDev ? path.join(__dirname, '..') : process.resourcesPath;

  // Binaries
  const ytDlpPath = path.join(basePath, 'bin', 'yt-dlp.exe');
  const ffmpegPath = path.join(basePath, 'bin', 'ffmpeg.exe');

  console.log(`Starting download logic for: ${url}`);

  // Check if binaries exist
  if (!fs.existsSync(ytDlpPath)) {
    return Promise.reject(`Helper executable not found at: ${ytDlpPath}`);
  }

  // Pre-check removed for instant download.
  // yt-dlp will automatically handle 'best available' logic based on max height.

  // 1. Get the real filename/filepath first
  let downloadPath = '';
  try {
    const nameArgs = [url, '--get-filename', '--output', path.join(app.getPath('downloads'), '%(title)s.%(ext)s'), '--no-playlist'];
    if (options && options.type === 'audio') {
      nameArgs.push('--extract-audio', '--audio-format', 'mp3');
    } else {
      nameArgs.push('--merge-output-format', 'mp4');
    }

    const { stdout } = await new Promise((resolve, reject) => {
      const child = spawn(ytDlpPath, nameArgs);
      let out = '';
      child.stdout.on('data', d => out += d.toString());
      child.on('close', code => code === 0 ? resolve({ stdout: out.trim() }) : reject(new Error('Name check failed')));
    });
    // Handle extension change for audio (yt-dlp --get-filename might return original ext)
    downloadPath = stdout;
    if (options && options.type === 'audio') {
      downloadPath = downloadPath.replace(/\.[^/.]+$/, ".mp3");
    } else {
      downloadPath = downloadPath.replace(/\.[^/.]+$/, ".mp4");
    }
  } catch (e) {
    console.error("Filename capture error:", e);
  }

  // 2. Proceed with Download
  return new Promise((resolve, reject) => {
    const args = [
      url,
      '--ffmpeg-location', path.join(basePath, 'bin'),
      '--output', path.join(app.getPath('downloads'), '%(title)s.%(ext)s'),
      '--no-playlist',
    ];


    if (options && options.type === 'audio') {
      args.push('--extract-audio');
      args.push('--audio-format', 'mp3');
      args.push('--audio-quality', '0'); // Best quality (VBR)
      args.push('--format', 'bestaudio/best');
    } else {
      const height = options && options.quality ? parseInt(options.quality) : 2160;
      const formatString = `bestvideo[height<=${height}]+bestaudio/best[height<=${height}]`;

      console.log(`Requested Video Quality: ${height}p`);
      args.push('--format', formatString);
      args.push('--merge-output-format', 'mp4');
    }

    args.push('--progress');
    args.push('--newline');

    const child = spawn(ytDlpPath, args);

    child.stdout.on('data', (data) => {
      const output = data.toString();
      // Only send progress updates to prevent React render overload
      if (output.includes('[download]') && output.includes('%')) {
        if (mainWindow) {
          mainWindow.webContents.send('download-progress', output.trim());
        }
      }
    });

    child.stderr.on('data', (data) => {
      // Log but do not crash or spam IPC
      console.error('stderr:', data.toString());
    });

    child.on('close', (code) => {
      if (code === 0) {
        resolve({ status: 'Download Complete', filePath: downloadPath });
      } else {
        // Non-zero exit code usually means error
        reject(`Process exited with code ${code}`);
      }
    });
  });
});

ipcMain.handle('open-folder', async () => {
  const { shell } = require('electron');
  shell.openPath(app.getPath('downloads'));
});
