/* DragonBones 2.2 (Cocos2d-JS XML export) renderer for canvas.
   Characters are static part assemblies; animation is added procedurally. */
(function (global) {
  "use strict";

  function CharSprite(data, img) {
    this.data = data;
    this.img = img;
    this.frames = data.frames || {};
    this.bones = (data.bones || []).slice().sort(function (a, b) { return a.z - b.z; });
  }

  /* opts: {scale, flip, alpha, tint, offsetX, offsetY, hideBones:[], swap:{} (bone->drawing name)} */
  CharSprite.prototype.draw = function (ctx, x, y, opts) {
    opts = opts || {};
    var sc = opts.scale == null ? 1 : opts.scale;
    var flip = !!opts.flip;
    var alpha = opts.alpha == null ? 1 : opts.alpha;
    var tint = opts.tint || null;
    var ox = opts.offsetX || 0;
    var oy = opts.offsetY || 0;
    var hide = opts.hide || null;
    var swap = opts.swap || null;
    var img = this.img;

    ctx.save();
    ctx.globalAlpha = alpha;
    for (var i = 0; i < this.bones.length; i++) {
      var b = this.bones[i];
      if (hide && hide.indexOf(b.n) >= 0) continue;
      var bx = flip ? -b.x : b.x;
      var wx = x + bx * sc + ox;
      var wy = y + b.y * sc + oy;
      for (var j = 0; j < b.d.length; j++) {
        var d = b.d[j];
        var fname = (swap && swap[b.n]) || d.n;
        var fr = this.frames[fname];
        if (!fr) continue;
        var w = fr[2] * Math.abs(b.cX || 1) * Math.abs(d.cX || 1) * sc;
        var h = fr[3] * Math.abs(b.cY || 1) * Math.abs(d.cY || 1) * sc;
        var pX = d.pX * Math.abs(b.cX || 1) * sc;
        var pY = d.pY * Math.abs(b.cY || 1) * sc;

        ctx.save();
        ctx.translate(wx, wy);
        if (flip) ctx.scale(-1, 1);
        var rot = -((b.kX || 0) + (d.kX || 0)) * Math.PI / 180;
        if (rot) ctx.rotate(rot);
        if (tint) ctx.filter = tint;
        ctx.drawImage(img, fr[0], fr[1], fr[2], fr[3], -pX, pY - h, w, h);
        if (tint) ctx.filter = "none";
        ctx.restore();
      }
    }
    ctx.restore();
  };

  /* Bounding box in canvas offset space (y grows downward, 0 = ground line). */
  CharSprite.prototype.bounds = function () {
    var top = 0, bot = 0, left = 0, right = 0;
    for (var i = 0; i < this.bones.length; i++) {
      var b = this.bones[i];
      for (var j = 0; j < b.d.length; j++) {
        var d = b.d[j], fr = this.frames[d.n];
        if (!fr) continue;
        top = Math.min(top, b.y + d.pY - fr[3]);
        bot = Math.max(bot, b.y + d.pY);
        left = Math.min(left, b.x - d.pX);
        right = Math.max(right, b.x - d.pX + fr[2]);
      }
    }
    return { h: bot - top, w: right - left, top: top, bottom: bot, left: left, right: right };
  };

  global.CharSprite = CharSprite;
})(window);
