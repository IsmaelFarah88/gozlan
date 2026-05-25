// Re-applies patches to node_modules after npm install
const fs = require('fs');
const path = require('path');

const patches = [
  {
    file: 'node_modules/node-routeros/dist/index.js',
    old: "if (process.env.ENV === 'testing') {\n    const sourceMapSupport = require('source-map-support');\n    sourceMapSupport.install();\n}",
    new: "// source-map-support conditional require removed for Turbopack compatibility",
  },
  {
    file: 'node_modules/routeros-client/dist/index.js',
    old: 'if (process.env.ENV === "testing") {\n    const sourceMapSupport = require("source-map-support");\n    sourceMapSupport.install();\n}',
    new: '// source-map-support conditional require removed for Turbopack compatibility',
  },
  {
    file: 'node_modules/node-routeros/dist/Channel.js',
    old: "            case '!done':\n                if (!this.trapped)\n                    this.emit('done', this.data);\n                this.close();\n                break;\n            default:",
    new: "            case '!done':\n                if (!this.trapped)\n                    this.emit('done', this.data);\n                this.close();\n                break;\n            case '!empty':\n                if (!this.trapped)\n                    this.emit('done', []);\n                this.close();\n                break;\n            default:",
  },
  {
    file: 'node_modules/node-routeros/dist/connector/Receiver.js',
    old: "        if (tag) {\n            info('Sending to tag %s the packet %O', tag.name, this.currentPacket);\n            tag.callback(this.currentPacket);\n        }\n        else {\n            throw new RosException_1.RosException('UNREGISTEREDTAG');\n        }\n        this.cleanUp();",
    new: "        if (tag) {\n            info('Sending to tag %s the packet %O', tag.name, this.currentPacket);\n            tag.callback(this.currentPacket);\n            this.cleanUp();\n        }\n        else {\n            error('UNREGISTEREDTAG: tag %s not found (already closed/removed)', currentTag);\n        }",
  }
];

// Apply basic patches
for (const patch of patches) {
  const fullPath = path.join(__dirname, patch.file);
  try {
    if (!fs.existsSync(fullPath)) continue;
    let content = fs.readFileSync(fullPath, 'utf8');
    if (content.includes(patch.new)) {
      console.log(`✓ Already patched: ${patch.file}`);
      continue;
    }
    if (!content.includes(patch.old)) {
      console.log(`✗ Pattern not found in ${patch.file} – may already be patched or file has changed`);
      continue;
    }
    content = content.replace(patch.old, patch.new);
    fs.writeFileSync(fullPath, content, 'utf8');
    console.log(`✓ Patched: ${patch.file}`);
  } catch (err) {
    console.log(`✗ Error patching ${patch.file}: ${err.message}`);
  }
}

// Custom encoding patches to force utf8 for Winbox compatibility
try {
  const txPath = path.join(__dirname, 'node_modules/node-routeros/dist/connector/Transmitter.js');
  if (fs.existsSync(txPath)) {
    let content = fs.readFileSync(txPath, 'utf8');
    content = content.replace(/iconv\.encode\(([^,]+),\s*['"](win1252|win1256|utf8)['"]\)/g, "iconv.encode($1, 'utf8')");
    fs.writeFileSync(txPath, content, 'utf8');
    console.log('✓ Patched Transmitter.js to use utf8 encoding');
  }
} catch (err) {
  console.log(`✗ Error patching Transmitter.js: ${err.message}`);
}

try {
  const rxPath = path.join(__dirname, 'node_modules/node-routeros/dist/connector/Receiver.js');
  if (fs.existsSync(rxPath)) {
    let content = fs.readFileSync(rxPath, 'utf8');
    content = content.replace(/iconv\.decode\(([^,]+),\s*['"](win1252|win1256|utf8)['"]\)/g, "iconv.decode($1, 'utf8')");
    fs.writeFileSync(rxPath, content, 'utf8');
    console.log('✓ Patched Receiver.js to use utf8 encoding');
  }
} catch (err) {
  console.log(`✗ Error patching Receiver.js: ${err.message}`);
}
