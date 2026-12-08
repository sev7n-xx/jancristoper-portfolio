/* ==========================================================================
   GAME 5: Typing Sprint (a git commit speed test).
   - 20 seconds, starting on your first keystroke.
   - Real snippets: git and shell commands, React / TypeScript, SQL, regex.
   - Correct characters turn emerald, typos turn coral. Backspace fixes them.
     A snippet is done when it matches exactly.
   - WPM = correct characters / 5 per minute. Accuracy = clean keystrokes.
   - Takes real text input through a hidden field, so phone keyboards work.
   ========================================================================== */

(function () {
  'use strict';
  var Arcade = window.DevArcade = window.DevArcade || { games: [] };

  var LIMIT = 20;
  var SNIPPETS = [
    'git rebase -i HEAD~3',
    'const [state, setState] = useState(null);',
    'SELECT * FROM users WHERE active = true;',
    'git commit -m "fix: handle null user"',
    'npm run build && npm run start',
    'docker compose up -d --build',
    'git push origin main --force-with-lease',
    'export default function Page() {',
    'const res = await fetch(`/api/users`);',
    'useEffect(() => { load(); }, []);',
    'grep -rn "TODO" src/ | wc -l',
    'chmod +x deploy.sh && ./deploy.sh',
    '^[\\w.+-]+@\\w+\\.[a-z]{2,}$',
    '/\\d{3}-\\d{4}/.test(input)',
    'ssh -i ~/.ssh/id_ed25519 dev@prod',
    'git stash && git pull --rebase',
    'const sum = (a, b) => a + b;',
    'INSERT INTO logs (level) VALUES ($1);',
    'tail -f /var/log/nginx/error.log',
    'type User = { id: string; name: string };',
    'npx supabase db push',
    'git log --oneline --graph --all',
    'await supabase.from("posts").select("*");',
    'kubectl get pods -n production'
  ];
  var QUIPS = [
    'Typed it faster than the linter could complain.',
    'Autocomplete would be proud. Or jealous.',
    'Fast fingers. Slow CI. The usual.',
    'Copilot who? You did that by hand.',
    'Ship it before the tests finish.'
  ];

  Arcade.games.push({
    id: 'typing',
    name: 'Typing Sprint',
    intro: 'Type real commands and snippets for 20 seconds. The clock starts on your first key.',
    keys: 'Just type · Backspace fixes typos',
    create: function (api) {
      var W = api.W, H = api.H, C = api.C, ctx = api.ctx, sfx = api.sfx, FONT = api.FONT;
      var input = document.createElement('input');
      input.type = 'text';
      input.className = 'game__typer';
      input.setAttribute('autocomplete', 'off');
      input.setAttribute('autocapitalize', 'none');
      input.setAttribute('autocorrect', 'off');
      input.setAttribute('spellcheck', 'false');
      input.setAttribute('aria-label', 'Type the snippet shown on screen');
      api.stage.appendChild(input);

      var bag, target, upcoming, typed, started, elapsed, done, doneChars, keysHit, errors, ended, time;

      function deal() {
        if (!bag.length) {
          bag = SNIPPETS.slice();
          for (var i = bag.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var t = bag[i]; bag[i] = bag[j]; bag[j] = t;
          }
        }
        return bag.pop();
      }

      function correctPrefix() {
        var n = 0;
        for (var i = 0; i < typed.length; i++) if (typed[i] === target[i]) n += 1;
        return n;
      }
      function wpm(forFinal) {
        var mins = (forFinal ? LIMIT : Math.max(elapsed, 2)) / 60;
        return Math.round(((doneChars + correctPrefix()) / 5) / mins);
      }
      function accuracy() { return keysHit ? Math.round(((keysHit - errors) / keysHit) * 100) : 100; }

      function hud() {
        api.hud([
          { key: 'time', type: 'stat', label: 'Time', value: Math.ceil(Math.max(0, LIMIT - elapsed)), low: started && LIMIT - elapsed <= 5 },
          { key: 'wpm', type: 'stat', label: 'WPM', value: started ? wpm(false) : 0 },
          { key: 'acc', type: 'stat', label: 'Acc', value: accuracy() + '%' },
          { key: 'best', type: 'stat', label: 'Best', value: Math.max(api.best(), started ? wpm(false) : 0) }
        ]);
      }

      function reset() {
        bag = []; target = deal(); upcoming = deal(); typed = ''; started = false; elapsed = 0;
        done = 0; doneChars = 0; keysHit = 0; errors = 0; ended = false; time = 0;
        input.value = '';
        hud();
      }

      function onInput() {
        if (ended) { input.value = typed; return; }
        var v = input.value;
        if (v.length > target.length) { v = v.slice(0, target.length); input.value = v; }
        if (!started) started = true;
        for (var i = typed.length; i < v.length; i++) {
          keysHit += 1;
          if (v[i] !== target[i]) { errors += 1; sfx.wrong(); } else sfx.key();
        }
        typed = v;
        if (typed === target) {
          doneChars += target.length;
          done += 1;
          sfx.point();
          api.fx.popup(W / 2, 156, '+' + target.length, C.ok, false);
          target = upcoming; upcoming = deal();
          typed = ''; input.value = '';
        }
        hud();
      }
      input.addEventListener('input', onInput);

      function finish() {
        ended = true;
        input.blur();
        var score = wpm(true);
        api.over({
          title: "Time's up", score: score, scoreLabel: 'Words per minute',
          quip: QUIPS[Math.floor(Math.random() * QUIPS.length)],
          extras: [['Accuracy', accuracy() + '%'], ['Snippets', done]]
        });
      }

      function update(dt) {
        time += dt;
        if (started) {
          elapsed += dt;
          if (elapsed >= LIMIT) { elapsed = LIMIT; hud(); finish(); return; }
        }
        api.fx.update(dt);
        hud();
      }

      /* ------------------------------------------------------------- draw */

      var CARD = { x: 30, y: 128, w: 420, h: 220 };

      function layout(text, maxChars) { // greedy word wrap into [start, end) ranges
        var lines = [], start = 0;
        while (start < text.length) {
          var end = Math.min(text.length, start + maxChars);
          if (end < text.length) {
            var sp = text.lastIndexOf(' ', end - 1);
            if (sp > start) end = sp + 1;
          }
          lines.push([start, end]);
          start = end;
        }
        return lines;
      }

      function draw() {
        ctx.clearRect(0, 0, W, H);
        ctx.shadowBlur = 0;
        ctx.fillStyle = C.bg;
        ctx.fillRect(0, 0, W, H);

        // terminal card
        ctx.fillStyle = 'rgba(255,255,255,0.035)';
        api.rr(CARD.x, CARD.y, CARD.w, CARD.h, 12); ctx.fill();
        ctx.strokeStyle = 'rgba(143,163,191,0.22)';
        ctx.lineWidth = 1;
        api.rr(CARD.x + 0.5, CARD.y + 0.5, CARD.w - 1, CARD.h - 1, 12); ctx.stroke();
        var dots = [C.hazard, C.gold, C.ok];
        for (var d = 0; d < 3; d++) {
          ctx.fillStyle = dots[d]; ctx.globalAlpha = 0.7;
          ctx.beginPath(); ctx.arc(CARD.x + 20 + d * 16, CARD.y + 20, 4.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.font = '500 11px ' + FONT.mono;
        ctx.fillStyle = C.steel;
        ctx.fillText('~/portfolio  git commit', CARD.x + CARD.w - 16, CARD.y + 20);

        // time bar along the card header
        var ratio = 1 - elapsed / LIMIT;
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(CARD.x + 16, CARD.y + 38, CARD.w - 32, 2);
        ctx.fillStyle = ratio > 0.25 ? C.ok : C.hazard;
        ctx.fillRect(CARD.x + 16, CARD.y + 38, (CARD.w - 32) * Math.max(0, ratio), 2);

        // the snippet, char by char
        var fs = 17;
        ctx.font = '500 ' + fs + 'px ' + FONT.mono;
        var cw = ctx.measureText('M').width;
        var pad = 20;
        var maxChars = Math.floor((CARD.w - pad * 2) / cw);
        var lines = layout(target, maxChars);
        var ly = CARD.y + 78, lh = 32;
        ctx.textAlign = 'left';
        lines.forEach(function (ln, li) {
          for (var i = ln[0]; i < ln[1]; i++) {
            var x = CARD.x + pad + (i - ln[0]) * cw, y = ly + li * lh;
            var ch = target[i];
            if (i < typed.length) {
              var ok = typed[i] === ch;
              if (!ok) {
                ctx.fillStyle = 'rgba(248,113,113,0.24)';
                ctx.fillRect(x - 1, y - 13, cw + 1, 26);
              }
              ctx.fillStyle = ok ? C.ok : C.hazard;
            } else {
              ctx.fillStyle = 'rgba(227,231,237,0.5)';
            }
            ctx.fillText(ch, x, y);
          }
        });
        // caret
        var ci = Math.min(typed.length, target.length);
        for (var li2 = 0; li2 < lines.length; li2++) {
          var L = lines[li2];
          if (ci >= L[0] && (ci < L[1] || (li2 === lines.length - 1 && ci === L[1]))) {
            if (Math.floor(time * 2) % 2 === 0 || typed.length) {
              ctx.fillStyle = C.white;
              ctx.fillRect(CARD.x + pad + (ci - L[0]) * cw - 1, ly + li2 * lh - 12, 2, 24);
            }
            break;
          }
        }

        ctx.textAlign = 'left';
        ctx.font = '500 11px ' + FONT.sans;
        ctx.fillStyle = C.steel;
        ctx.fillText(started ? 'KEEP GOING' : 'START TYPING TO BEGIN THE CLOCK', CARD.x + pad, CARD.y + CARD.h - 20);

        // next snippet, dimmed
        ctx.font = '500 12px ' + FONT.mono;
        ctx.fillStyle = 'rgba(143,163,191,0.55)';
        var nxt = upcoming.length > 44 ? upcoming.slice(0, 43) + '…' : upcoming;
        ctx.fillText('next  ' + nxt, CARD.x + 4, CARD.y + CARD.h + 30);

        // live numbers
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = C.white;
        ctx.font = '300 76px ' + FONT.sans;
        ctx.fillText(String(started ? wpm(false) : 0), W / 2 - 70, 500);
        ctx.fillStyle = accuracy() >= 95 ? C.ok : accuracy() >= 85 ? C.gold : C.hazard;
        ctx.fillText(accuracy() + '', W / 2 + 90, 500);
        ctx.font = '500 11px ' + FONT.sans;
        ctx.fillStyle = C.steel;
        ctx.fillText('WPM', W / 2 - 70, 530);
        ctx.fillText('ACCURACY %', W / 2 + 90, 530);
        ctx.textBaseline = 'middle';

        api.fx.draw();
      }

      return {
        captureKeys: true, // letters are for typing: P must not pause here
        reset: reset, update: update, draw: draw,
        focus: function () { input.focus({ preventScroll: true }); },
        pointer: function (type) { if (type === 'down') input.focus({ preventScroll: true }); },
        blur: function () {},
        destroy: function () { input.removeEventListener('input', onInput); if (input.parentNode) input.parentNode.removeChild(input); }
      };
    }
  });
})();
