/* ==========================================================================
   GAME 1: Catch the Stack.
   - Five lanes. Two lanes spawned most recently are skipped, so back-to-back
     items never share a column and you always have to move.
   - Catch tech pills, dodge coral bugs. Three lives. Bugs break the streak.
   - Streak: 5 clean catches in a row and each pill is worth +2. A pill that
     reaches the floor resets the streak.
   - A rare gold "100% Lighthouse" pill restores a life, or +5 at full health.
   - Difficulty eases up with the score (speed and spawn rate), no steps.
   ========================================================================== */

(function () {
  'use strict';
  var Arcade = window.DevArcade = window.DevArcade || { games: [] };

  var TAGS = ['React', 'TypeScript', 'Next.js', 'Node.js', 'Tailwind', 'Supabase', 'PostgreSQL'];
  var GOLD = '100% Lighthouse';
  var QUIPS = [
    'Build failed: too many unhandled bugs in production.',
    'It works on my machine. Not on this one.',
    'Merged to main on a Friday. Bold.',
    'Rolled back to the last stable commit.',
    '500 Internal Server Error. Try a hotfix.',
    'Tests passed locally. Production disagreed.',
    'Deploy cancelled. The bugs won this sprint.'
  ];
  var LANES = 5, MAX_LIVES = 3;

  Arcade.games.push({
    id: 'catch',
    name: 'Catch the Stack',
    intro: 'Catch the tech pills. Dodge the bugs. Chase the golden Lighthouse.',
    keys: 'Arrows or A / D, or drag',
    create: function (api) {
      var W = api.W, H = api.H, C = api.C, ctx = api.ctx, fx = api.fx, sfx = api.sfx, FONT = api.FONT;
      var LANE_W = W / LANES;
      var crestImg = new Image();
      crestImg.src = 'public/brand/logo/batstateu-redspartans-white.png';

      var score, lives, streak, bestStreak, items, player, time, spawnT, sinceGold, hitT;
      var queue, lastTag, recent, keys = { left: false, right: false }, targetX, dragging;

      function nextTag() {
        if (!queue.length) {
          queue = TAGS.slice();
          for (var i = queue.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var t = queue[i]; queue[i] = queue[j]; queue[j] = t;
          }
          if (queue[queue.length - 1] === lastTag) { // pop() deals from the end
            var k = Math.floor(Math.random() * (queue.length - 1));
            var s = queue[queue.length - 1]; queue[queue.length - 1] = queue[k]; queue[k] = s;
          }
        }
        lastTag = queue.pop();
        return lastTag;
      }

      // the last two lanes are off limits, so no two items in a row share a column
      function nextLane() {
        var opts = [];
        for (var i = 0; i < LANES; i++) if (recent.indexOf(i) < 0) opts.push(i);
        var lane = opts[Math.floor(Math.random() * opts.length)];
        recent.push(lane);
        if (recent.length > 2) recent.shift();
        return lane;
      }

      function hud() {
        api.hud([
          { key: 'score', type: 'stat', label: 'Score', value: score },
          { key: 'lives', type: 'hearts', label: 'Lives', value: lives, max: MAX_LIVES },
          { key: 'streak', type: 'stat', label: 'Streak', value: streak, hot: streak >= 5 },
          { key: 'best', type: 'stat', label: 'Best', value: Math.max(api.best(), score) }
        ]);
      }

      function difficulty() { return 1 - Math.exp(-score / 45); }

      function reset() {
        score = 0; lives = MAX_LIVES; streak = 0; bestStreak = 0; items = []; time = 0; hitT = 0;
        spawnT = 0.4; sinceGold = 0; queue = []; lastTag = ''; recent = [];
        keys.left = keys.right = false; targetX = null; dragging = false;
        player = { x: W / 2, y: H - 62, r: 28, vx: 0, pulse: 0 };
        fx.clear();
        hud();
      }

      function update(dt) {
        var calmK = api.calm ? 0.6 : 1;
        var d = difficulty();
        time += dt; sinceGold += dt;
        if (hitT > 0) hitT -= dt;
        if (player.pulse > 0) player.pulse -= dt;

        /* player: velocity-based, so it accelerates and glides to a stop */
        var MAXV = 560, ACCEL = 3200, FRICTION = 3600;
        var dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
        if (dir !== 0) {
          targetX = null; dragging = false;
          player.vx += dir * ACCEL * dt;
          if (dir * player.vx < 0) player.vx += dir * FRICTION * dt; // quick turn-around
          player.vx = api.clamp(player.vx, -MAXV, MAXV);
        } else if (targetX != null) {
          var want = api.clamp((targetX - player.x) * 11, -900, 900);
          player.vx += (want - player.vx) * Math.min(1, dt * 20);
        } else {
          var f = FRICTION * dt;
          player.vx = Math.abs(player.vx) <= f ? 0 : player.vx - Math.sign(player.vx) * f;
        }
        player.x += player.vx * dt;
        var minX = player.r + 4, maxX = W - player.r - 4;
        if (player.x < minX) { player.x = minX; player.vx = 0; }
        if (player.x > maxX) { player.x = maxX; player.vx = 0; }

        /* spawn */
        spawnT -= dt;
        if (spawnT <= 0) {
          spawnT = (0.95 - 0.55 * d) * api.rand(0.85, 1.15) * (api.calm ? 1.4 : 1);
          var kind = 'tag';
          if (sinceGold > 14 && Math.random() < 0.12) kind = 'gold';
          else if (Math.random() < 0.18 + 0.08 * d) kind = 'bug';
          var text = kind === 'tag' ? nextTag() : kind === 'gold' ? GOLD : '';
          var w = 34, h = 30;
          if (kind !== 'bug') {
            ctx.font = (kind === 'gold' ? '600 13px ' : '500 14px ') + FONT.sans;
            w = Math.ceil(ctx.measureText(text).width) + (kind === 'gold' ? 30 : 24);
            h = 28;
          }
          if (kind === 'gold') sinceGold = 0;
          var x = LANE_W * (nextLane() + 0.5) + api.rand(-6, 6);
          items.push({
            kind: kind, text: text, w: w, h: h,
            x: api.clamp(x, w / 2 + 4, W - w / 2 - 4), y: -24,
            v: (120 + 190 * d + api.rand(0, 40)) * calmK * (kind === 'gold' ? 1.1 : 1), ph: api.rand(0, 6.28)
          });
        }

        /* move and collide */
        for (var i = items.length - 1; i >= 0; i--) {
          var it = items[i];
          it.y += it.v * dt;
          // the badge is a circle: test it against the item's box
          var cx = api.clamp(player.x, it.x - it.w / 2, it.x + it.w / 2);
          var cy = api.clamp(player.y, it.y - it.h / 2, it.y + it.h / 2);
          var dx = player.x - cx, dy = player.y - cy;
          var hit = dx * dx + dy * dy < (player.r - 2) * (player.r - 2);

          if (hit) {
            items.splice(i, 1);
            if (it.kind === 'bug') {
              lives -= 1; streak = 0; hitT = 0.32;
              sfx.buzz(); api.flash('hit');
              fx.popup(it.x, it.y - 10, '-1', C.hazard, true);
              fx.burst(it.x, it.y, C.hazard, 10);
              api.announce('Bug. ' + lives + (lives === 1 ? ' life left.' : ' lives left.'));
            } else if (it.kind === 'gold') {
              player.pulse = 0.3; sfx.gold(); streak += 1;
              if (lives < MAX_LIVES) {
                lives += 1;
                fx.popup(it.x, it.y - 10, '+1 life', C.gold, true);
                api.announce('100% Lighthouse. Life restored.');
              } else {
                score += 5;
                fx.popup(it.x, it.y - 10, '+5', C.gold, true);
                api.announce('100% Lighthouse. Plus five.');
              }
              fx.burst(it.x, it.y, C.gold, 16);
            } else {
              streak += 1;
              var pts = streak >= 5 ? 2 : 1;
              score += pts; player.pulse = 0.18;
              sfx.pop(streak);
              fx.popup(it.x, it.y - 10, '+' + pts, pts > 1 ? C.gold : C.white, pts > 1);
              fx.burst(it.x, it.y, pts > 1 ? C.gold : C.mist, 6);
              if (streak === 5) api.announce('Streak. Double points.');
            }
            if (streak > bestStreak) bestStreak = streak;
            hud();
            if (lives <= 0) {
              api.over({
                title: 'Game over', score: score, scoreLabel: 'Final score',
                quip: QUIPS[Math.floor(Math.random() * QUIPS.length)],
                extras: [['Best streak', bestStreak]]
              });
              return;
            }
          } else if (it.y > H - 14) {
            items.splice(i, 1);
            if (it.kind === 'tag' && streak > 0) {
              streak = 0;
              fx.popup(it.x, H - 36, 'miss', C.steel, false);
              hud();
            }
          }
        }
        fx.update(dt);
      }

      /* -------------------------------------------------------------- draw */

      function drawBug(it) {
        ctx.save();
        ctx.translate(it.x, it.y);
        ctx.rotate(Math.sin(time * 9 + it.ph) * 0.12);
        ctx.shadowColor = C.hazard;
        ctx.shadowBlur = 12 + 5 * Math.sin(time * 6 + it.ph);
        ctx.strokeStyle = C.hazard;
        ctx.fillStyle = 'rgba(248,113,113,0.14)';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.ellipse(0, 0, 9, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, 10); ctx.stroke();
        for (var s = -1; s <= 1; s += 2) {
          for (var k = -1; k <= 1; k++) {
            ctx.beginPath(); ctx.moveTo(s * 9, k * 6); ctx.lineTo(s * 16, k * 9); ctx.stroke();
          }
          ctx.beginPath(); ctx.moveTo(s * 3, -11); ctx.lineTo(s * 8, -17); ctx.stroke();
        }
        ctx.restore();
      }

      function star(cx, cy, R, r) {
        ctx.beginPath();
        for (var i = 0; i < 8; i++) {
          var a = -Math.PI / 2 + i * Math.PI / 4, rad = i % 2 ? r : R;
          ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
      }

      function drawPill(it) {
        var gold = it.kind === 'gold';
        var x = it.x - it.w / 2, y = it.y - it.h / 2;
        ctx.save();
        if (gold) {
          ctx.shadowColor = C.gold;
          ctx.shadowBlur = 16 + 6 * Math.sin(time * 5 + it.ph);
          var g = ctx.createLinearGradient(x, y, x + it.w, y + it.h);
          g.addColorStop(0, '#FDE68A'); g.addColorStop(0.5, C.gold); g.addColorStop(1, '#F59E0B');
          ctx.fillStyle = g;
        } else {
          ctx.fillStyle = C.white;
        }
        api.rr(x, y, it.w, it.h, it.h / 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = C.navy;
        ctx.font = (gold ? '600 13px ' : '500 14px ') + FONT.sans;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(it.text, it.x + (gold ? 6 : 0), it.y + 1);
        if (gold) star(x + 15, it.y, 5, 2.2);
        ctx.restore();
      }

      function drawPlayer() {
        var P = player;
        var tilt = api.clamp(P.vx / 900, -0.25, 0.25);
        var k = 1 + (P.pulse > 0 ? P.pulse * 0.6 : 0);
        ctx.save();
        ctx.translate(P.x, P.y);
        ctx.rotate(tilt * 0.4);
        ctx.scale(k, k);
        ctx.shadowColor = P.pulse > 0 ? C.goldGlow : 'rgba(143,163,191,0.5)';
        ctx.shadowBlur = P.pulse > 0 ? 24 : 14;
        ctx.fillStyle = C.navy;
        ctx.beginPath(); ctx.arc(0, 0, P.r, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = C.white; // the ring marks the exact hitbox
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, P.r - 1, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(143,163,191,0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(0, 0, P.r - 6, 0, Math.PI * 2); ctx.stroke();
        if (crestImg.complete && crestImg.naturalWidth) {
          var ch = 36, cw = ch * (crestImg.naturalWidth / crestImg.naturalHeight);
          ctx.drawImage(crestImg, -cw / 2, -ch / 2, cw, ch);
        } else {
          ctx.fillStyle = C.white;
          api.rr(-9, -14, 18, 28, 4); ctx.fill();
        }
        ctx.restore();
      }

      function draw() {
        ctx.clearRect(0, 0, W, H);
        ctx.shadowBlur = 0;
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, W, H);

        // faint lane guides: depth without clutter
        ctx.strokeStyle = 'rgba(255,255,255,0.03)';
        ctx.lineWidth = 1;
        for (var i = 1; i < LANES; i++) {
          ctx.beginPath(); ctx.moveTo(Math.round(i * LANE_W) + 0.5, 0); ctx.lineTo(Math.round(i * LANE_W) + 0.5, H); ctx.stroke();
        }

        // a soft spotlight behind the catcher
        if (player) {
          var sg = ctx.createRadialGradient(player.x, player.y, 6, player.x, player.y, 130);
          sg.addColorStop(0, 'rgba(143,163,191,0.18)');
          sg.addColorStop(1, 'rgba(143,163,191,0)');
          ctx.fillStyle = sg;
          ctx.fillRect(player.x - 130, player.y - 130, 260, 260);
        }

        ctx.strokeStyle = 'rgba(227,231,237,0.16)'; // floor line
        ctx.beginPath(); ctx.moveTo(0, H - 14.5); ctx.lineTo(W, H - 14.5); ctx.stroke();

        items.forEach(function (it) { if (it.kind === 'bug') drawBug(it); else drawPill(it); });
        if (player) drawPlayer();
        fx.draw();

        if (hitT > 0) { // a brief red wash when a bug lands
          var a = Math.min(1, hitT / 0.32) * 0.28;
          var rg = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.75);
          rg.addColorStop(0, 'rgba(248,113,113,0)');
          rg.addColorStop(1, 'rgba(248,113,113,' + a + ')');
          ctx.fillStyle = rg;
          ctx.fillRect(0, 0, W, H);
        }
      }

      return {
        reset: reset, update: update, draw: draw,
        key: function (e, down) {
          var k = e.key;
          if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keys.left = down; return true; }
          if (k === 'ArrowRight' || k === 'd' || k === 'D') { keys.right = down; return true; }
          return false;
        },
        pointer: function (type, x) {
          if (type === 'down') { dragging = true; targetX = x; }
          else if (type === 'move') { if (dragging) targetX = x; }
          else { dragging = false; targetX = null; }
        },
        blur: function () { keys.left = keys.right = false; dragging = false; targetX = null; },
        destroy: function () {}
      };
    }
  });
})();
