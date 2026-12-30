# Dil Se Sorry — Interactive 3D Card (GitHub Pages / Netlify Ready)

This folder is optimized for fast, lag-free mobile & desktop loading (~160 KB initial load instead of 14.2 MB, with audio & Page 7/8 lazy-loaded on demand).

## Deploy to GitHub Pages (3 steps)
1. Create a new repository on GitHub (e.g., `special-note-2027`).
2. Upload **all contents of this folder** (`index.html`, `style.css`, `app.js`, `.nojekyll`, and the `assets/` folder).
3. Go to **Settings → Pages → Build and deployment**:
   - Source: **Deploy from a branch**
   - Branch: `main` / `/ (root)` → click **Save**
   - Your live URL will appear in ~30–60 seconds!

## Optional: Deploy to Netlify Drop (Safer for personal photos)
- Free GitHub Pages requires a public repo (anyone with the repo link can browse `assets/`).
- On **Netlify Drop** (`https://app.netlify.com/drop`), just drag-and-drop this entire folder — nobody can browse your source files, and you can delete the site in 1 click after viewing.

## Optional: Add your voice note on Page 4
Put your audio file in `assets/audio/voice-note.m4a` and update `<audio id="voiceAudio" preload="metadata"></audio>` in `index.html` to `<audio id="voiceAudio" src="assets/audio/voice-note.m4a" preload="metadata"></audio>`.
