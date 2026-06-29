/**
 * shared/utils/deploy-arweave.mjs
 *
 * Deploy a directory of static files to Arweave using the Turbo SDK.
 *
 * Usage:
 *   node deploy-arweave.mjs <outputDir> [keyFile]
 *
 * Arguments:
 *   outputDir  Directory containing the built site (e.g. "dist", "_site")
 *   keyFile    Path to an Arweave JWK key file (default: "key.json")
 *
 * The script:
 *   1. Recursively collects every file under <outputDir>.
 *   2. Uploads each file with the correct Content-Type via @ardrive/turbo-sdk.
 *   3. Generates an Arweave path-manifest and uploads it.
 *   4. Writes the deployment transaction ID to "deployment-id".
 *   5. Prints the gateway URL for the deployed site.
 *
 * Dependencies (install once):
 *   npm install @ardrive/turbo-sdk mime-types
 */

import fs from "node:fs";
import path from "node:path";
import mimeTypes from "mime-types";
import * as TurboSdk from "@ardrive/turbo-sdk";

const outputDir = process.argv[2] || "dist";
const keyFile = process.argv[3] || "key.json";

if (!fs.existsSync(outputDir)) {
  console.error(`Error: output directory "${outputDir}" does not exist.`);
  process.exit(1);
}
if (!fs.existsSync(keyFile)) {
  console.error(`Error: key file "${keyFile}" not found.`);
  process.exit(1);
}

function getAllFiles(dir, files) {
  if (files === undefined) files = [];
  fs.readdirSync(dir).forEach(function (entry) {
    var filePath = path.join(dir, entry);
    if (fs.statSync(filePath).isDirectory()) {
      getAllFiles(filePath, files);
    } else {
      files.push(filePath);
    }
  });
  return files;
}

console.log("Deploying website from " + outputDir + " ...");

var turbo = TurboSdk.TurboFactory.authenticated({
  privateKey: JSON.parse(fs.readFileSync(keyFile, { encoding: "utf-8" })),
});

var uploadResults = [];
var files = getAllFiles(outputDir);

for (var i = 0; i < files.length; i++) {
  var filePath = files[i];
  console.log("- " + filePath);
  var result = await turbo.uploadFile({
    fileStreamFactory: function () {
      return fs.createReadStream(filePath);
    },
    fileSizeFactory: function () {
      return fs.statSync(filePath).size;
    },
    dataItemOpts: {
      tags: [
        { name: "Content-Type", value: mimeTypes.lookup(filePath) || "application/octet-stream" },
      ],
    },
  });
  uploadResults.push({
    path: filePath
      .replaceAll(path.sep, "/")
      .replace(outputDir + "/", "")
      .replace(/\/index\.html$/, "/"),
    txId: result.id,
  });
}

console.log("- manifest.json");
var pathManifest = {
  manifest: "arweave/paths",
  version: "0.2.0",
  index: { path: "index.html" },
  paths: uploadResults.reduce(function (paths, file) {
    paths[file.path] = { id: file.txId };
    return paths;
  }, {}),
};

fs.writeFileSync("manifest.json", JSON.stringify(pathManifest, null, 2));
var manifestResult = await turbo.uploadFile({
  fileStreamFactory: function () {
    return fs.createReadStream("manifest.json");
  },
  fileSizeFactory: function () {
    return fs.statSync("manifest.json").size;
  },
  dataItemOpts: {
    tags: [
      { name: "Content-Type", value: "application/x.arweave-manifest+json" },
    ],
  },
});

fs.writeFileSync("deployment-id", manifestResult.id);
console.log("Deployed: https://arweave.developerdao.com/" + manifestResult.id);
