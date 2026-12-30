/* qr.js — compact QR Code encoder (byte mode, error-correction level M,
 * versions 1-20), written for this project. No external requests: config
 * links are secrets and must never be sent to a QR API.
 * Algorithm follows the QR Code 2005 specification (ISO/IEC 18004):
 * GF(256) Reed-Solomon, BCH format/version information, mask evaluation
 * with the four penalty rules. */
(function (global) {
  "use strict";

  // Error-correction codewords per block, level M, indexed by version.
  var ECC_PER_BLOCK_M = [-1,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26];
  // Number of error-correction blocks, level M, indexed by version.
  var NUM_BLOCKS_M    = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9,10,10,11,13,14,16];
  // Alignment pattern centre coordinates, indexed by version.
  var ALIGN = [null, [],
    [6,18],[6,22],[6,26],[6,30],[6,34],
    [6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],
    [6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],
    [6,30,58,86],[6,34,62,90]];
  var MAX_VERSION = 20;

  function numRawDataModules(ver) {
    var result = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      var numAlign = Math.floor(ver / 7) + 2;
      result -= (25 * numAlign - 10) * numAlign - 55;
      if (ver >= 7) result -= 36;
    }
    return result;
  }
  function numDataCodewords(ver) {
    return Math.floor(numRawDataModules(ver) / 8) -
      ECC_PER_BLOCK_M[ver] * NUM_BLOCKS_M[ver];
  }
  function charCountBits(ver) { return ver <= 9 ? 8 : 16; }

  function utf8Bytes(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.codePointAt(i);
      if (c > 0xffff) i++;
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return out;
  }

  /* ---- Reed-Solomon over GF(256), primitive polynomial 0x11D ---- */
  function reedSolomonDivisor(degree) {
    var result = [];
    for (var i = 0; i < degree - 1; i++) result.push(0);
    result.push(1);
    var root = 1;
    for (var j = 0; j < degree; j++) {
      for (var k = 0; k < result.length; k++) {
        result[k] = gfMultiply(result[k], root);
        if (k + 1 < result.length) result[k] ^= result[k + 1];
      }
      root = gfMultiply(root, 0x02);
    }
    return result;
  }
  function reedSolomonRemainder(data, divisor) {
    var result = divisor.map(function () { return 0; });
    data.forEach(function (b) {
      var factor = b ^ result.shift();
      result.push(0);
      divisor.forEach(function (coef, i) {
        result[i] ^= gfMultiply(coef, factor);
      });
    });
    return result;
  }
  function gfMultiply(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      if (((y >>> i) & 1) !== 0) z ^= x;
    }
    return z;
  }

  /* ---- bit buffer ---- */
  function BitBuffer() { this.bits = []; }
  BitBuffer.prototype.append = function (val, len) {
    for (var i = len - 1; i >= 0; i--) this.bits.push((val >>> i) & 1);
  };
  BitBuffer.prototype.toBytes = function () {
    var out = [];
    for (var i = 0; i < this.bits.length; i += 8) {
      var b = 0;
      for (var j = 0; j < 8; j++) b = (b << 1) | (this.bits[i + j] || 0);
      out.push(b);
    }
    return out;
  };

  function getDataCodewords(bytes, ver) {
    var capacityBits = numDataCodewords(ver) * 8;
    var bb = new BitBuffer();
    bb.append(0x4, 4);                              // byte mode indicator
    bb.append(bytes.length, charCountBits(ver));    // character count
    bytes.forEach(function (b) { bb.append(b, 8); });
    bb.append(0, Math.min(4, capacityBits - bb.bits.length)); // terminator
    bb.append(0, (8 - (bb.bits.length % 8)) % 8);   // pad to byte boundary
    for (var pad = 0xec; bb.bits.length < capacityBits; pad ^= 0xec ^ 0x11)
      bb.append(pad, 8);
    return bb.toBytes();
  }

  function addEccAndInterleave(data, ver) {
    var numBlocks = NUM_BLOCKS_M[ver];
    var blockEccLen = ECC_PER_BLOCK_M[ver];
    var rawCodewords = Math.floor(numRawDataModules(ver) / 8);
    var numShortBlocks = numBlocks - (rawCodewords % numBlocks);
    var shortBlockLen = Math.floor(rawCodewords / numBlocks);
    var blocks = [];
    var divisor = reedSolomonDivisor(blockEccLen);
    var k = 0;
    for (var i = 0; i < numBlocks; i++) {
      var datLen = shortBlockLen - blockEccLen + (i >= numShortBlocks ? 1 : 0);
      var block = data.slice(k, k + datLen);
      k += datLen;
      var ecc = reedSolomonRemainder(block, divisor);
      if (i < numShortBlocks) block.push(0); // placeholder, skipped below
      blocks.push(block.concat(ecc));
    }
    var result = [];
    for (var j = 0; j < blocks[0].length; j++) {
      blocks.forEach(function (block, i2) {
        if (j !== shortBlockLen - blockEccLen || i2 >= numShortBlocks)
          result.push(block[j]);
      });
    }
    return result;
  }

  /* ---- matrix construction ---- */
  function QrMatrix(ver) {
    this.ver = ver;
    this.size = ver * 4 + 17;
    this.modules = [];
    this.isFunction = [];
    for (var y = 0; y < this.size; y++) {
      this.modules.push(new Array(this.size).fill(false));
      this.isFunction.push(new Array(this.size).fill(false));
    }
    this.drawFunctionPatterns();
  }
  QrMatrix.prototype.setFunction = function (x, y, isDark) {
    if (0 <= x && x < this.size && 0 <= y && y < this.size) {
      this.modules[y][x] = !!isDark;
      this.isFunction[y][x] = true;
    }
  };
  QrMatrix.prototype.drawFunctionPatterns = function () {
    var size = this.size, i;
    for (i = 0; i < size; i++) {           // timing patterns
      this.setFunction(6, i, i % 2 === 0);
      this.setFunction(i, 6, i % 2 === 0);
    }
    this.drawFinder(3, 3);
    this.drawFinder(size - 4, 3);
    this.drawFinder(3, size - 4);
    var align = ALIGN[this.ver];
    for (var a = 0; a < align.length; a++)
      for (var b = 0; b < align.length; b++)
        if (!((a === 0 && b === 0) || (a === 0 && b === align.length - 1) ||
              (a === align.length - 1 && b === 0)))
          this.drawAlignment(align[b], align[a]);
    this.drawFormatBits(0);                // placeholder, redrawn per mask
    if (this.ver >= 7) this.drawVersion();
  };
  QrMatrix.prototype.drawFinder = function (cx, cy) {
    for (var dy = -4; dy <= 4; dy++)
      for (var dx = -4; dx <= 4; dx++) {
        var dist = Math.max(Math.abs(dx), Math.abs(dy));
        this.setFunction(cx + dx, cy + dy, dist !== 2 && dist !== 4);
      }
  };
  QrMatrix.prototype.drawAlignment = function (cx, cy) {
    for (var dy = -2; dy <= 2; dy++)
      for (var dx = -2; dx <= 2; dx++)
        this.setFunction(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  };
  QrMatrix.prototype.drawFormatBits = function (mask) {
    var size = this.size;
    var data = (0 << 3) | mask;            // level M format indicator = 0
    var rem = data;
    for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    var bits = ((data << 10) | rem) ^ 0x5412;
    function bit(n) { return ((bits >>> n) & 1) !== 0; }
    for (i = 0; i <= 5; i++) this.setFunction(8, i, bit(i));
    this.setFunction(8, 7, bit(6));
    this.setFunction(8, 8, bit(7));
    this.setFunction(7, 8, bit(8));
    for (i = 9; i < 15; i++) this.setFunction(14 - i, 8, bit(i));
    for (i = 0; i < 8; i++) this.setFunction(size - 1 - i, 8, bit(i));
    for (i = 8; i < 15; i++) this.setFunction(8, size - 15 + i, bit(i));
    this.setFunction(8, size - 8, true);   // dark module
  };
  QrMatrix.prototype.drawVersion = function () {
    var rem = this.ver;
    for (var i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    var bits = (this.ver << 12) | rem;
    for (i = 0; i < 18; i++) {
      var dark = ((bits >>> i) & 1) !== 0;
      this.setFunction(this.size - 11 + (i % 3), Math.floor(i / 3), dark);
      this.setFunction(Math.floor(i / 3), this.size - 11 + (i % 3), dark);
    }
  };
  QrMatrix.prototype.drawCodewords = function (data) {
    var size = this.size, i = 0;           // bit index
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var j = 0; j < 2; j++) {
          var x = right - j;
          var upward = ((right + 1) & 2) === 0;
          var y = upward ? size - 1 - vert : vert;
          if (!this.isFunction[y][x] && i < data.length * 8) {
            this.modules[y][x] = ((data[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0;
            i++;
          }
        }
      }
    }
  };
  QrMatrix.prototype.applyMask = function (mask) {
    for (var y = 0; y < this.size; y++)
      for (var x = 0; x < this.size; x++) {
        var invert;
        switch (mask) {
          case 0: invert = (x + y) % 2 === 0; break;
          case 1: invert = y % 2 === 0; break;
          case 2: invert = x % 3 === 0; break;
          case 3: invert = (x + y) % 3 === 0; break;
          case 4: invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
          case 5: invert = (x * y) % 2 + (x * y) % 3 === 0; break;
          case 6: invert = ((x * y) % 2 + (x * y) % 3) % 2 === 0; break;
          case 7: invert = ((x + y) % 2 + (x * y) % 3) % 2 === 0; break;
          default: invert = false;
        }
        if (invert && !this.isFunction[y][x])
          this.modules[y][x] = !this.modules[y][x];
      }
  };
  QrMatrix.prototype.penaltyScore = function () {
    var size = this.size, m = this.modules, result = 0, x, y;
    // Rule 1: runs of >=5 same-colour modules in rows and columns.
    for (y = 0; y < size; y++) {
      var runColor = false, runLen = 0;
      for (x = 0; x < size; x++) {
        if (m[y][x] === runColor) { runLen++; if (runLen === 5) result += 3; else if (runLen > 5) result++; }
        else { runColor = m[y][x]; runLen = 1; }
      }
    }
    for (x = 0; x < size; x++) {
      runColor = false; runLen = 0;
      for (y = 0; y < size; y++) {
        if (m[y][x] === runColor) { runLen++; if (runLen === 5) result += 3; else if (runLen > 5) result++; }
        else { runColor = m[y][x]; runLen = 1; }
      }
    }
    // Rule 2: 2x2 blocks of the same colour.
    for (y = 0; y < size - 1; y++)
      for (x = 0; x < size - 1; x++)
        if (m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1])
          result += 3;
    // Rule 3: finder-like patterns with a 4-module light run on either side.
    for (y = 0; y < size; y++) {
      var bits = 0;
      for (x = 0; x < size; x++) {
        bits = ((bits << 1) & 0x7ff) | (m[y][x] ? 1 : 0);
        if (x >= 10 && (bits === 0x5d0 || bits === 0x05d)) result += 40;
      }
    }
    for (x = 0; x < size; x++) {
      bits = 0;
      for (y = 0; y < size; y++) {
        bits = ((bits << 1) & 0x7ff) | (m[y][x] ? 1 : 0);
        if (y >= 10 && (bits === 0x5d0 || bits === 0x05d)) result += 40;
      }
    }
    // Rule 4: balance of dark and light modules.
    var dark = 0;
    m.forEach(function (row) { row.forEach(function (c) { if (c) dark++; }); });
    var total = size * size;
    var k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
    result += k * 10;
    return result;
  };

  /* Encode text. Returns {version, size, modules} or null when the text
   * does not fit in version 20-M (about 666 bytes). */
  function encode(text) {
    var bytes = utf8Bytes(String(text));
    var ver = 0;
    for (var v = 1; v <= MAX_VERSION; v++) {
      var capacityBits = numDataCodewords(v) * 8;
      if (4 + charCountBits(v) + bytes.length * 8 <= capacityBits) { ver = v; break; }
    }
    if (!ver) return null;
    var data = addEccAndInterleave(getDataCodewords(bytes, ver), ver);
    var best = null, bestPenalty = Infinity;
    for (var mask = 0; mask < 8; mask++) {
      var qr = new QrMatrix(ver);
      qr.drawCodewords(data);
      qr.applyMask(mask);
      qr.drawFormatBits(mask);
      var penalty = qr.penaltyScore();
      if (penalty < bestPenalty) { bestPenalty = penalty; best = qr; }
    }
    return { version: ver, size: best.size, modules: best.modules };
  }

  /* Render into a canvas element (crisp, integer scaling, quiet zone). */
  function drawToCanvas(canvas, text, opts) {
    opts = opts || {};
    var qr = encode(text);
    if (!qr) return false;
    var border = 2;
    var scale = Math.max(1, Math.floor((opts.pixels || 264) / (qr.size + border * 2)));
    var dim = (qr.size + border * 2) * scale;
    canvas.width = dim; canvas.height = dim;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = opts.light || "#ffffff";
    ctx.fillRect(0, 0, dim, dim);
    ctx.fillStyle = opts.dark || "#111111";
    for (var y = 0; y < qr.size; y++)
      for (var x = 0; x < qr.size; x++)
        if (qr.modules[y][x])
          ctx.fillRect((x + border) * scale, (y + border) * scale, scale, scale);
    return true;
  }

  global.PGQR = { encode: encode, drawToCanvas: drawToCanvas,
                  _numDataCodewords: numDataCodewords, _maxVersion: MAX_VERSION };
})(typeof window !== "undefined" ? window : globalThis);
