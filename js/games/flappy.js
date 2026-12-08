/* ==========================================================================
   GAME 4: Flappy Deploy (a one-button CI/CD runner).
   - Space, Up Arrow, W, or click / tap flaps the rocket.
   - Fly through the gaps in the red MERGE CONFLICT / FIREWALL barriers.
   - Each cleared gate is one DEPLOY. Hit a barrier or the floor and the
     deployment is rolled back.
   - Gaps are generous (200px, easing to 176px) and speed climbs slowly.
   ========================================================================== */

(function () {
  'use strict';
  var Arcade = window.DevArcade = window.DevArcade || { games: [] };

  var X = 120, R = 12;
  var GRAV = 1500, FLAP = -430, MAXFALL = 720;
  var GATE_W = 70, SPACING = 235, FLOOR = 14;
  var LABELS = ['MERGE CONFLICT', 'FIREWALL'];
  // {t} is filled with the real run time, so a message can never contradict the score
  var QUIPS = [
    'git revert HEAD. Production is safe again.',
    'Pipeline red. Coffee green.',
    'Lived in production for {t}s before the rollback.',
    'The firewall is not a suggestion.',
    'Hotfix incoming. Please hold.',
    'Rolled back after {t}s. The logs have notes.'
  ];

  Arcade.games.push({
    id: 'flappy',
    name: 'Flappy Deploy',
    intro: 'Ship the build through the pipeline. Dodge merge conflicts and firewalls.',
    keys: 'Space, Up Arrow, or click / tap',
    create: function (api) {
      var W = api.W, H = api.H, C = api.C, ctx = api.ctx, sfx = api.sfx, FONT = api.FONT;
      var y, vy, gates, score, started, time, trail, trailT, dead, scroll, flameT, runTime;

      function speed() { return 150 + Math.min(score * 4, 70); }
      function gap() { return Math.max(176, 200 - score * 1.5); }

      function hud() {
        api.hud([
          { key: 'score', type: 'stat', label: 'Deploys', value: score },
          { key: 'time', type: 'stat', label: 'Time', value: runTime.toFixed(1) + 's' },
          { key: 'best', type: 'stat', label: 'Best', value: Math.max(api.best(), score) }
        ]);
      }

      function addGate(x) {
        var g = gap(), prev = gates.length ? gates[gates.length - 1].gapY : H / 2;
        var lo = 110 + g / 2, hi = H - FLOOR - 70 - g / 2;
        var gy = api.clamp(prev + api.rand(-190, 190), lo, hi);
        gates.push({ x: x, gapY: gy, gap: g, label: LABELS[Math.floor(Math.random() * LABELS.length)], passed: false });
      }

      function reset() {
        y = H * 0.45; vy = 0; score = 0; started = false; time = 0; runTime = 0; trail = []; trailT = 0; dead = false; scroll = 0; flameT = 0;
        gates = [];
        addGate(W + 90);
        api.fx.clear();
        hud();
      }

      function flap() {
        if (dead) return;
        started = true;
        vy = FLAP;
        flameT = 0.18;
        sfx.flap();
      }

      function die() {
        dead = true;
        api.flash('hit');
        var t = runTime.toFixed(1);
        api.over({
          title: 'Deployment rolled back!',
          score: score, scoreLabel: 'Deploys',
          quip: QUIPS[Math.floor(Math.random() * QUIPS.length)].replace('{t}', t),
          extras: [['Run time', t + 's']]
        });
      }

      function update(dt) {
        time += dt;
        if (flameT > 0) flameT -= dt;

        if (!started) { // hover until the first flap
          y = H * 0.45 + Math.sin(time * 3) * 8;
          return;
        }

        runTime += dt; // counts from the first flap to the collision, and only ever grows
        vy = Math.min(vy + GRAV * dt, MAXFALL);
        y += vy * dt;
        if (y < R) { y = R; vy = Math.max(vy, 0); } // the ceiling is forgiving

        var sp = speed();
        scroll = (scroll + sp * dt) % 60;
        for (var i = gates.length - 1; i >= 0; i--) {
          var g = gates[i];
          g.x -= sp * dt;
          if (!g.passed && g.x + GATE_W < X - R) {
            g.passed = true;
            score += 1;
            sfx.point();
            api.fx.popup(X + 40, y - 20, '+1 deploy', C.ok, false);
            hud();
          }
          if (g.x + GATE_W < -20) gates.splice(i, 1);
        }
        if (gates[gates.length - 1].x < W - SPACING + 40) addGate(gates[gates.length - 1].x + SPACING);

        // trail
        trailT -= dt;
        if (trailT <= 0) { trailT = 0.03; trail.push({ x: X - 10, y: y, age: 0 }); }
        for (var t = trail.length - 1; t >= 0; t--) {
          trail[t].age += dt;
          trail[t].x -= sp * dt;
          if (trail[t].age > 0.4) trail.splice(t, 1);
        }

        // collisions: floor, then the barrier boxes (circle vs rect)
        if (y + R >= H - FLOOR) { y = H - FLOOR - R; die(); return; }
        for (var k = 0; k < gates.length; k++) {
          var gt = gates[k];
          if (gt.x > X + R + 4 || gt.x + GATE_W < X - R - 4) continue;
          var top = gt.gapY - gt.gap / 2, bot = gt.gapY + gt.gap / 2;
          if (hits(gt.x, 0, GATE_W, top) || hits(gt.x, bot, GATE_W, H - bot)) { die(); return; }
        }
        api.fx.update(dt);
        hud();
      }

      function hits(rx, ry, rw, rh) {
        var cx = api.clamp(X, rx, rx + rw), cy = api.clamp(y, ry, ry + rh);
        var dx = X - cx, dy = y - cy;
        return dx * dx + dy * dy < (R - 1) * (R - 1);
      }

      function barrier(x, y0, h, label, fromTop) {
        if (h <= 0) return;
        ctx.save();
        ctx.shadowColor = C.hazard;
        ctx.shadowBlur = 12;
        ctx.fillStyle = 'rgba(248,113,113,0.10)';
        ctx.strokeStyle = C.hazard;
        ctx.lineWidth = 1.5;
        ctx.fillRect(x, y0, GATE_W, h);
        ctx.strokeRect(x + 0.5, y0 + 0.5, GATE_W - 1, h - 1);
        ctx.shadowBlur = 0;
        // a solid lip at the end that faces the gap
        ctx.fillStyle = 'rgba(248,113,113,0.38)';
        var ly = fromTop ? y0 + h - 12 : y0;
        ctx.fillRect(x - 5, ly, GATE_W + 10, 12);
        // label, rotated to read along the barrier
        if (h > 120) {
          ctx.translate(x + GATE_W / 2, y0 + (fromTop ? (h - 12) / 2 : h / 2 + 6));
          ctx.rotate(-Math.PI / 2);
          ctx.fillStyle = C.hazard;
          ctx.font = '600 12px ' + FONT.mono;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, 0, 0);
        }
        ctx.restore();
      }

      function drawRocket() {
        ctx.save();
        ctx.translate(X, y);
        ctx.rotate(api.clamp(vy / 800, -0.45, 0.75));
        var f = (flameT > 0 ? 12 : 6) + Math.random() * 5;
        ctx.fillStyle = C.gold;
        ctx.beginPath(); ctx.moveTo(-11, -4); ctx.lineTo(-11 - f, 0); ctx.lineTo(-11, 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = C.ok;
        ctx.beginPath(); ctx.moveTo(-2, -7); ctx.lineTo(-12, -14); ctx.lineTo(-12, -6); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-2, 7); ctx.lineTo(-12, 14); ctx.lineTo(-12, 6); ctx.closePath(); ctx.fill();
        ctx.shadowColor = C.ok;
        ctx.shadowBlur = 18;
        ctx.fillStyle = C.white;
        ctx.beginPath();
        ctx.moveTo(17, 0);
        ctx.quadraticCurveTo(6, -10, -11, -7);
        ctx.lineTo(-11, 7);
        ctx.quadraticCurveTo(6, 10, 17, 0);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = C.navy;
        ctx.beginPath(); ctx.arc(3, 0, 3, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      function draw() {
        ctx.clearRect(0, 0, W, H);
        ctx.shadowBlur = 0;
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, W, H);

        // faint scrolling lines: a sense of speed
        ctx.strokeStyle = 'rgba(255,255,255,0.03)';
        ctx.lineWidth = 1;
        for (var gx = -scroll; gx < W; gx += 60) {
          ctx.beginPath(); ctx.moveTo(Math.round(gx) + 0.5, 0); ctx.lineTo(Math.round(gx) + 0.5, H); ctx.stroke();
        }

        // big faint score behind the action
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        ctx.font = '600 120px ' + FONT.sans;
        ctx.fillText(String(score), W / 2, 150);

        gates.forEach(function (g) {
          var top = g.gapY - g.gap / 2, bot = g.gapY + g.gap / 2;
          barrier(g.x, 0, top, g.label, true);
          barrier(g.x, bot, H - FLOOR - bot, g.label, false);
        });

        ctx.strokeStyle = 'rgba(227,231,237,0.16)';
        ctx.beginPath(); ctx.moveTo(0, H - FLOOR + 0.5); ctx.lineTo(W, H - FLOOR + 0.5); ctx.stroke();

        trail.forEach(function (t) {
          ctx.globalAlpha = (1 - t.age / 0.4) * 0.5;
          ctx.fillStyle = C.ok;
          ctx.beginPath(); ctx.arc(t.x, t.y, 3 * (1 - t.age / 0.4) + 1, 0, Math.PI * 2); ctx.fill();
        });
        ctx.globalAlpha = 1;

        drawRocket();
        api.fx.draw();

        if (!started && !dead) {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = C.mist;
          ctx.globalAlpha = 0.65 + 0.35 * Math.sin(time * 4);
          ctx.font = '500 13px ' + FONT.sans;
          ctx.fillText('SPACE / TAP TO DEPLOY', W / 2, H * 0.62);
          ctx.globalAlpha = 1;
        }
      }

      return {
        reset: reset, update: update, draw: draw,
        key: function (e, down) {
          if (e.key === ' ' || e.key === 'Spacebar' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
            if (down && !e.repeat) flap();
            return true;
          }
          return false;
        },
        pointer: function (type) { if (type === 'down') flap(); },
        blur: function () {},
        destroy: function () {}
      };
    }
  });
})();
