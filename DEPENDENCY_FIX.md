# Fixing @parcel/watcher Dependency Error

## Problem

You're seeing this error:

```
Error: No prebuild or local build of @parcel/watcher found. Tried @parcel/watcher-darwin-arm64.
```

This happens when:

- `node_modules` were copied from another machine (different OS/architecture)
- Dependencies were installed with `--no-optional` flag
- npm install didn't complete properly
- Platform-specific native binaries are missing

## Why This Happens

`@parcel/watcher` is a dependency of Next.js that requires **platform-specific native binaries**. These binaries are different for:

- Windows (x64)
- macOS (Intel x64 or Apple Silicon ARM64)
- Linux (x64)

When you copy `node_modules` from one machine to another, the native binaries won't match the new platform.

## Solution

### Option 1: Use the Fix Script (Recommended)

**On macOS/Linux:**

```bash
chmod +x scripts/fix-dependencies.sh
./scripts/fix-dependencies.sh
```

**On Windows (PowerShell):**

```powershell
.\scripts\fix-dependencies.ps1
```

### Option 2: Manual Fix

1. **Delete existing dependencies:**

   ```bash
   # macOS/Linux
   rm -rf node_modules package-lock.json

   # Windows (PowerShell)
   Remove-Item -Recurse -Force node_modules
   Remove-Item -Force package-lock.json
   ```

2. **Clear npm cache:**

   ```bash
   npm cache clean --force
   ```

3. **Reinstall dependencies:**

   ```bash
   npm install
   ```

   ⚠️ **Important:** Do NOT use `--no-optional` flag! Optional dependencies are required for `@parcel/watcher`.

4. **Verify installation:**

   ```bash
   ls node_modules/@parcel/watcher-*
   ```

   You should see a platform-specific package like:
   - `@parcel/watcher-darwin-arm64` (macOS Apple Silicon)
   - `@parcel/watcher-darwin-x64` (macOS Intel)
   - `@parcel/watcher-win32-x64` (Windows)
   - `@parcel/watcher-linux-x64` (Linux)

### Option 3: Rebuild the Package

If the above doesn't work, try rebuilding:

```bash
npm rebuild @parcel/watcher
```

### Option 4: Force Reinstall

If all else fails:

```bash
npm install --force
```

## Prevention

To avoid this issue in the future:

1. **Never copy `node_modules`** between machines
2. **Always run `npm install`** on each machine
3. **Don't use `--no-optional`** when installing dependencies
4. **Use `.gitignore`** to exclude `node_modules` (already done)
5. **Share only `package.json` and `package-lock.json`** via version control

## Additional Notes

- Make sure you're using **Node.js 18+** (check with `node --version`)
- If you're using Docker, ensure the base image matches your target platform
- For CI/CD, make sure the build environment matches the deployment environment

## Still Having Issues?

If the problem persists:

1. Check Node.js version: `node --version` (should be 18+)
2. Check npm version: `npm --version`
3. Try updating npm: `npm install -g npm@latest`
4. Check if you have the correct architecture:
   ```bash
   node -p "process.platform"  # Should show: darwin, win32, or linux
   node -p "process.arch"      # Should show: x64 or arm64
   ```
