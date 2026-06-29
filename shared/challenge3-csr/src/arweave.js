/**
 * shared/challenge3-csr/src/arweave.js
 *
 * Arweave client initialisation and wallet helpers.
 * Import into any CSR framework (React, Vue, Svelte, etc.).
 *
 * Usage:
 *   import { arweave, getBalance, formatAddress } from "./arweave";
 */

import Arweave from "arweave";

export const arweave = new Arweave({
  host: "arweave.net",
  port: 443,
  protocol: "https",
});

/**
 * Return the AR balance for the given address.
 * @param {string} address  Arweave wallet address
 * @returns {Promise<string>}  Balance in AR
 */
export async function getBalance(address) {
  var winston = await arweave.wallets.getBalance(address);
  return arweave.ar.winstonToAr(winston);
}

/**
 * Derive the wallet address from a JWK key object.
 * @param {object} jwk
 * @returns {Promise<string>}
 */
export async function getAddress(jwk) {
  return arweave.wallets.jwkToAddress(jwk);
}

/**
 * Generate a new JWK key pair.
 * @returns {Promise<object>}
 */
export async function generateWallet() {
  return arweave.wallets.generate();
}

/**
 * Abbreviate a long address for display: "abc…xyz".
 * @param {string} address
 * @param {number} [startLen=6]
 * @param {number} [endLen=4]
 * @returns {string}
 */
export function formatAddress(address, startLen, endLen) {
  if (startLen === undefined) startLen = 6;
  if (endLen === undefined) endLen = 4;
  if (!address || address.length <= startLen + endLen) return address || "";
  return address.slice(0, startLen) + "..." + address.slice(-endLen);
}

/**
 * Parse a JWK JSON file selected via an <input type="file">.
 * Returns a Promise that resolves to the parsed JWK object.
 * @param {File} file
 * @returns {Promise<object>}
 */
export function readWalletFile(file) {
  return new Promise(function (resolve, reject) {
    var reader = new FileReader();
    reader.onload = function (event) {
      try {
        resolve(JSON.parse(event.target.result));
      } catch (err) {
        reject(new Error("Invalid wallet JSON file"));
      }
    };
    reader.onerror = function () {
      reject(new Error("Error reading wallet file"));
    };
    reader.readAsText(file);
  });
}

/**
 * Trigger a browser download of a JWK wallet file.
 * @param {object} jwk
 */
export function downloadWalletFile(jwk) {
  var blob = new Blob([JSON.stringify(jwk)], { type: "application/json" });
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url;
  a.download = "arweave-wallet-" + Date.now() + ".json";
  a.click();
  URL.revokeObjectURL(url);
}
