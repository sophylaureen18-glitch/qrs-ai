# Quellcode der 3D-Reise

`reise3d.js` enthält die 3D-Szenen der Reise (three.js). Für die Webseite wird die Datei zu
`/assets/reise-3d.js` gebündelt. Das Bündel ist bereits im Repo, die Webseite braucht keinen Build-Schritt.

Neu bauen, nachdem `reise3d.js` geändert wurde:

```bash
mkdir -p /tmp/build3d && cd /tmp/build3d && npm init -y && npm install three@0.187.0 esbuild@0.25
NODE_PATH=/tmp/build3d/node_modules npx esbuild <repo>/src/reise3d.js --bundle --format=esm --minify \
  --target=es2019 --legal-comments=eof --outfile=<repo>/assets/reise-3d.js
```

three.js steht unter der MIT-Lizenz. Der Lizenzhinweis steht am Ende von `assets/reise-3d.js`.
Es werden keine externen Server und keine CDN genutzt.
