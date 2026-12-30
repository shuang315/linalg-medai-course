/* ==========================================================================
   LinAlg × MedAI — 6 Real-Numerical HiDPI Canvas Interactive Laboratories
   Unified Pointer Events (Mouse + iPad Touch + Apple Pencil)
   ========================================================================== */
(function (global) {
  'use strict';

  const M = global.LinAlgMedAI.MathEngine;
  const Data = global.LinAlgMedAI.MedicalData;

  function fmt(n, digits) {
    const d = digits === undefined ? 2 : digits;
    if (!Number.isFinite(n)) return '∞';
    const v = Math.abs(n) < 1e-10 ? 0 : n;
    return v.toFixed(d);
  }

  function fmtSci(n) {
    if (!Number.isFinite(n)) return '∞';
    if (Math.abs(n) < 1e-15) return '0.00e+0';
    if (Math.abs(n) < 1e-3 || Math.abs(n) >= 1e4) return n.toExponential(2);
    return n.toFixed(4);
  }

  function getThemeColors() {
    const cs = getComputedStyle(document.documentElement);
    function g(name, fallback) {
      return (cs.getPropertyValue(name) || '').trim() || fallback;
    }
    return {
      bgCanvas: g('--bg-canvas', '#fcfcfa'),
      bgSurface: g('--bg-surface', '#ffffff'),
      grid: g('--canvas-grid', 'rgba(22,24,29,0.08)'),
      axis: g('--canvas-axis', 'rgba(22,24,29,0.34)'),
      tGrid: g('--canvas-transformed-grid', 'rgba(52,72,197,0.24)'),
      text: g('--canvas-text', '#2a2e38'),
      muted: g('--canvas-muted', '#6c7385'),
      accent: g('--accent', '#3448c5'),
      emerald: g('--emerald', '#14804a'),
      amber: g('--amber', '#b86209'),
      crimson: g('--crimson', '#c51d3a'),
      violet: g('--violet', '#6d28d9')
    };
  }

  function setupHiDPI(canvas, logicalW, logicalH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(logicalW * dpr);
    canvas.height = Math.round(logicalH * dpr);
    canvas.style.aspectRatio = logicalW + ' / ' + logicalH;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function getPointerLogical(canvas, evt, logicalW, logicalH) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (evt.clientX - rect.left) * (logicalW / Math.max(1, rect.width)),
      y: (evt.clientY - rect.top) * (logicalH / Math.max(1, rect.height))
    };
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, width, headSize) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    const ang = Math.atan2(dy, dx);
    const hs = headSize || 10;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width || 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - Math.cos(ang) * (hs * 0.65), y2 - Math.sin(ang) * (hs * 0.65));
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hs * Math.cos(ang - 0.42), y2 - hs * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - hs * Math.cos(ang + 0.42), y2 - hs * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHandle(ctx, x, y, color, active) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, active ? 11 : 8, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.globalAlpha = active ? 0.25 : 0.16;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(x, y, active ? 5.5 : 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draw a 2D grayscale medical slice transformed by 2x2 matrix A + translation (tx, ty)
   * Uses exact inverse affine mapping + bilinear interpolation so there are zero pixel holes.
   */
  function drawWarpedSlice(ctx, slice, A, tx, ty, cx, cy, scalePx, boxHalfPx) {
    const N = slice.length;
    const invRes = M.inv2(A, 1e-4);
    if (!invRes.invertible) {
      // Singular collapse indicator
      ctx.save();
      ctx.strokeStyle = 'rgba(197, 29, 58, 0.7)';
      ctx.lineWidth = 3;
      const p1x = cx + (A[0][0] * -1.1 + A[0][1] * -1.1 + tx) * scalePx;
      const p1y = cy - (A[1][0] * -1.1 + A[1][1] * -1.1 + ty) * scalePx;
      const p2x = cx + (A[0][0] * 1.1 + A[0][1] * 1.1 + tx) * scalePx;
      const p2y = cy - (A[1][0] * 1.1 + A[1][1] * 1.1 + ty) * scalePx;
      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const invA = invRes.inverse;
    // Offscreen low-cost rasterization for smooth 60fps dragging
    const size = Math.min(220, Math.round(boxHalfPx * 2));
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const octx = off.getContext('2d');
    const imgData = octx.createImageData(size, size);
    const buf = imgData.data;
    const half = size / 2;
    const worldPerPx = (boxHalfPx / half) / scalePx;
    // Image covers [-1.15, 1.15] in world coords
    const extent = 1.15;

    for (let py = 0; py < size; py++) {
      const wy = (half - py) * worldPerPx - ty;
      for (let px = 0; px < size; px++) {
        const wx = (px - half) * worldPerPx - tx;
        const ux = invA[0][0] * wx + invA[0][1] * wy;
        const uy = invA[1][0] * wx + invA[1][1] * wy;
        if (ux < -extent || ux > extent || uy < -extent || uy > extent) continue;

        // Map ux in [-extent, extent] -> col [0, N-1], uy in [extent, -extent] -> row [0, N-1]
        const fx = (ux + extent) / (2 * extent) * (N - 1);
        const fy = (extent - uy) / (2 * extent) * (N - 1);
        const c0 = Math.floor(fx), r0 = Math.floor(fy);
        const c1 = Math.min(N - 1, c0 + 1), r1 = Math.min(N - 1, r0 + 1);
        const txB = fx - c0, tyB = fy - r0;
        const v00 = slice[r0][c0], v01 = slice[r0][c1];
        const v10 = slice[r1][c0], v11 = slice[r1][c1];
        const val = (1 - tyB) * ((1 - txB) * v00 + txB * v01) + tyB * ((1 - txB) * v10 + txB * v11);
        if (val < 0.04) continue;

        const idx = (py * size + px) * 4;
        const lum = Math.round(Math.min(255, Math.max(0, val * 255)));
        // Crisp diagnostic slate-blue tinted medical grayscale
        buf[idx] = Math.round(lum * 0.92);
        buf[idx + 1] = Math.round(lum * 0.96);
        buf[idx + 2] = lum;
        buf[idx + 3] = Math.round(Math.min(235, 70 + val * 180));
      }
    }
    octx.putImageData(imgData, 0, 0);
    ctx.drawImage(off, cx - boxHalfPx, cy - boxHalfPx, boxHalfPx * 2, boxHalfPx * 2);
  }

  /* ========================================================================
     M1 LAB: 2D Medical Slice Affine Registration & AB != BA
     ======================================================================== */
  function mountM1(container, savedParams, onSave) {
    const defaults = {
      a: 1.0, b: 0.0, c: 0.0, d: 1.0,
      tx: 0.0, ty: 0.0,
      sliceType: 'brain',
      compareOrder: false,
      activePreset: 'identity'
    };
    const state = Object.assign({}, defaults, savedParams || {});
    let dragging = null;

    const presets = [
      { id: 'identity', label: '单位阵 I（复位）', vals: { a: 1, b: 0, c: 0, d: 1, tx: 0, ty: 0, compareOrder: false } },
      { id: 'rotate', label: '旋转 35°（刚体配准）', vals: { a: 0.82, b: -0.57, c: 0.57, d: 0.82, tx: 0.25, ty: 0.15, compareOrder: false } },
      { id: 'shear', label: '水平剪切（非刚体形变）', vals: { a: 1, b: 0.65, c: 0, d: 1, tx: 0, ty: 0, compareOrder: false } },
      { id: 'reflect', label: '左右镜像（det < 0）', vals: { a: -1, b: 0, c: 0, d: 1, tx: 0, ty: 0, compareOrder: false } }
    ];

    container.innerHTML =
      '<div class="preset-bar" id="m1Presets"></div>' +
      '<div class="lab-grid">' +
        '<div class="lab-canvas-stage">' +
          '<div class="lab-canvas-wrap"><canvas class="lab-canvas" id="m1Canvas"></canvas></div>' +
          '<div class="canvas-caption">' +
            '<span id="m1CaptionLeft">拖动绿色 î′ 与橙色 ĵ′ 箭头端点即可直接改变矩阵两列</span>' +
            '<span class="tabular" id="m1DetBadge">det(A) = 1.00</span>' +
          '</div>' +
        '</div>' +
        '<div class="lab-panel">' +
          '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-secondary btn-sm" id="m1SliceToggle">切片：脑部 MRI</button>' +
            '<button type="button" class="btn btn-primary btn-sm" id="m1CompareBtn">对比 AB vs BA</button>' +
          '</div>' +
          '<div class="matrix-readout-box" id="m1MatrixBox"></div>' +
          '<div>' +
            '<div class="panel-block-title">2×2 线性变换矩阵（列视角）</div>' +
            sliderRow('m1_a', 'a（î′ 的 x 分量）', -2, 2, 0.05, state.a) +
            sliderRow('m1_c', 'c（î′ 的 y 分量）', -2, 2, 0.05, state.c) +
            sliderRow('m1_b', 'b（ĵ′ 的 x 分量）', -2, 2, 0.05, state.b) +
            sliderRow('m1_d', 'd（ĵ′ 的 y 分量）', -2, 2, 0.05, state.d) +
          '</div>' +
          '<div>' +
            '<div class="panel-block-title">齐次坐标平移项（3×3 第 3 列）</div>' +
            sliderRow('m1_tx', '水平平移 tₓ', -1.2, 1.2, 0.05, state.tx) +
            sliderRow('m1_ty', '垂直平移 tᵧ', -1.2, 1.2, 0.05, state.ty) +
          '</div>' +
          '<div class="status-banner info" id="m1Status"></div>' +
        '</div>' +
      '</div>';

    const canvas = container.querySelector('#m1Canvas');
    const presetsEl = container.querySelector('#m1Presets');
    const W = 540, H = 400;
    const cx = W / 2, cy = H / 2, scale = 68;

    function renderPresets() {
      presetsEl.innerHTML = presets.map(function (p) {
        const cls = state.activePreset === p.id && !state.compareOrder ? 'preset-chip active' : 'preset-chip';
        return '<button type="button" class="' + cls + '" data-preset="' + p.id + '">' + p.label + '</button>';
      }).join('');
    }

    function syncInputs() {
      ['a', 'b', 'c', 'd', 'tx', 'ty'].forEach(function (k) {
        const el = container.querySelector('#m1_' + k);
        const valEl = container.querySelector('#m1_' + k + '_val');
        if (el) el.value = state[k];
        if (valEl) valEl.textContent = fmt(state[k], 2);
      });
      container.querySelector('#m1SliceToggle').textContent =
        '切片：' + (state.sliceType === 'brain' ? '脑部 MRI' : '胸部 CT');
      const cmpBtn = container.querySelector('#m1CompareBtn');
      cmpBtn.textContent = state.compareOrder ? '退出对比（回到自由拖拽）' : '一键对比：先旋转后剪切 vs 先剪切后旋转';
      cmpBtn.className = state.compareOrder ? 'btn btn-danger-soft btn-sm' : 'btn btn-primary btn-sm';
      renderPresets();
    }

    function drawCoordPlane(ctx, A, tx, ty, ocx, ocy, sc, halfW, halfH, colors, labelTop) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(ocx - halfW, ocy - halfH, halfW * 2, halfH * 2);
      ctx.clip();

      // Original subtle grid
      ctx.strokeStyle = colors.grid;
      ctx.lineWidth = 1;
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(ocx + i * sc, ocy - halfH);
        ctx.lineTo(ocx + i * sc, ocy + halfH);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ocx - halfW, ocy - i * sc);
        ctx.lineTo(ocx + halfW, ocy - i * sc);
        ctx.stroke();
      }

      // Transformed medical slice
      const slice = state.sliceType === 'brain' ? Data.brain64 : Data.lung64;
      drawWarpedSlice(ctx, slice, A, tx, ty, ocx, ocy, sc, Math.min(halfW, halfH));

      // Transformed coordinate grid
      ctx.strokeStyle = colors.tGrid;
      ctx.lineWidth = 1.25;
      for (let i = -3; i <= 3; i++) {
        const p1 = [A[0][0] * i + A[0][1] * -3 + tx, A[1][0] * i + A[1][1] * -3 + ty];
        const p2 = [A[0][0] * i + A[0][1] * 3 + tx, A[1][0] * i + A[1][1] * 3 + ty];
        ctx.beginPath();
        ctx.moveTo(ocx + p1[0] * sc, ocy - p1[1] * sc);
        ctx.lineTo(ocx + p2[0] * sc, ocy - p2[1] * sc);
        ctx.stroke();

        const q1 = [A[0][0] * -3 + A[0][1] * i + tx, A[1][0] * -3 + A[1][1] * i + ty];
        const q2 = [A[0][0] * 3 + A[0][1] * i + tx, A[1][0] * 3 + A[1][1] * i + ty];
        ctx.beginPath();
        ctx.moveTo(ocx + q1[0] * sc, ocy - q1[1] * sc);
        ctx.lineTo(ocx + q2[0] * sc, ocy - q2[1] * sc);
        ctx.stroke();
      }

      // Original axes
      ctx.strokeStyle = colors.axis;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ocx - halfW, ocy); ctx.lineTo(ocx + halfW, ocy);
      ctx.moveTo(ocx, ocy - halfH); ctx.lineTo(ocx, ocy + halfH);
      ctx.stroke();

      // Transformed origin & basis vectors
      const ox = ocx + tx * sc;
      const oy = ocy - ty * sc;
      const ix = ox + A[0][0] * sc;
      const iy = oy - A[1][0] * sc;
      const jx = ox + A[0][1] * sc;
      const jy = oy - A[1][1] * sc;

      drawArrow(ctx, ox, oy, ix, iy, colors.emerald, 3, 11);
      drawArrow(ctx, ox, oy, jx, jy, colors.amber, 3, 11);

      if (!state.compareOrder) {
        drawHandle(ctx, ix, iy, colors.emerald, dragging === 'i');
        drawHandle(ctx, jx, jy, colors.amber, dragging === 'j');
      }

      ctx.font = '700 13px sans-serif';
      ctx.fillStyle = colors.emerald;
      ctx.fillText('î′', ix + 9, iy - 6);
      ctx.fillStyle = colors.amber;
      ctx.fillText('ĵ′', jx + 9, jy - 6);

      if (labelTop) {
        ctx.fillStyle = colors.bgSurface;
        ctx.globalAlpha = 0.92;
        ctx.fillRect(ocx - halfW + 8, ocy - halfH + 8, halfW * 2 - 16, 28);
        ctx.globalAlpha = 1;
        ctx.fillStyle = colors.text;
        ctx.font = '700 12.5px sans-serif';
        ctx.fillText(labelTop, ocx - halfW + 16, ocy - halfH + 26);
      }
      ctx.restore();
    }

    function draw() {
      const ctx = setupHiDPI(canvas, W, H);
      const colors = getThemeColors();
      ctx.fillStyle = colors.bgCanvas;
      ctx.fillRect(0, 0, W, H);

      if (state.compareOrder) {
        const R = M.mat2Rotation(Math.PI / 4); // 45 deg
        const Hmat = M.mat2Shear(0.75, 0);
        const HR = M.matMul(Hmat, R); // 先旋转再剪切
        const RH = M.matMul(R, Hmat); // 先剪切再旋转

        drawCoordPlane(ctx, HR, 0, 0, W * 0.25, H * 0.52, 48, W * 0.24, H * 0.48, colors, '先旋转 45° 再剪切 = H·R');
        drawCoordPlane(ctx, RH, 0, 0, W * 0.75, H * 0.52, 48, W * 0.24, H * 0.48, colors, '先剪切再旋转 45° = R·H');

        ctx.strokeStyle = colors.axis;
        ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(W / 2, 12); ctx.lineTo(W / 2, H - 12); ctx.stroke();
        ctx.setLineDash([]);

        container.querySelector('#m1CaptionLeft').textContent = '明显看出左右脑切片倾角与拉伸方向完全不同：H·R ≠ R·H';
        container.querySelector('#m1DetBadge').textContent = '‖HR − RH‖∞ = ' + fmt(M.maxAbsError(HR, RH), 2);
        container.querySelector('#m1MatrixBox').innerHTML =
          '<span style="display:inline-flex;align-items:center;gap:4px;"><span>H·R =</span>' +
          '<span class="mat"><span class="mat-grid" style="--cols:2">' +
            '<span>' + fmt(HR[0][0]) + '</span><span>' + fmt(HR[0][1]) + '</span>' +
            '<span>' + fmt(HR[1][0]) + '</span><span>' + fmt(HR[1][1]) + '</span>' +
          '</span></span></span>' +
          '<span style="font-weight:700;color:var(--crimson);">≠</span>' +
          '<span style="display:inline-flex;align-items:center;gap:4px;"><span>R·H =</span>' +
          '<span class="mat"><span class="mat-grid" style="--cols:2">' +
            '<span>' + fmt(RH[0][0]) + '</span><span>' + fmt(RH[0][1]) + '</span>' +
            '<span>' + fmt(RH[1][0]) + '</span><span>' + fmt(RH[1][1]) + '</span>' +
          '</span></span></span>';
        const st = container.querySelector('#m1Status');
        st.className = 'status-banner warn';
        st.textContent = '不可交换实证：左图先旋转 45° 再沿水平剪切，右图先水平剪切再整体旋转 45°。矩阵乘法顺序直接决定了病灶落点！';
      } else {
        const A = [[state.a, state.b], [state.c, state.d]];
        drawCoordPlane(ctx, A, state.tx, state.ty, cx, cy, scale, W / 2, H / 2, colors, null);

        const d = M.det2(A);
        container.querySelector('#m1CaptionLeft').textContent = '拖动绿色 î′ 与橙色 ĵ′ 箭头端点即可实时变换医学切片';
        container.querySelector('#m1DetBadge').textContent = 'det(A) = ' + fmt(d, 2);
        container.querySelector('#m1MatrixBox').innerHTML =
          '<span>T<sub>齐次</sub> = </span>' +
          '<span class="mat"><span class="mat-grid" style="--cols:3">' +
            '<span>' + fmt(state.a) + '</span><span>' + fmt(state.b) + '</span><span>' + fmt(state.tx) + '</span>' +
            '<span>' + fmt(state.c) + '</span><span>' + fmt(state.d) + '</span><span>' + fmt(state.ty) + '</span>' +
            '<span>0</span><span>0</span><span>1</span>' +
          '</span></span>';
        const st = container.querySelector('#m1Status');
        if (Math.abs(d) < 0.08) {
          st.className = 'status-banner danger';
          st.textContent = '注意：两列几乎共线（det ≈ 0），二维医学切片被压扁成一维线，空间信息不可逆丢失！';
        } else if (d < 0) {
          st.className = 'status-banner warn';
          st.textContent = 'det(A) < 0：图像发生了镜像翻转！放射科阅片时若误翻转左右半球会导致严重的定位错误。';
        } else {
          st.className = 'status-banner ok';
          st.textContent = '配准变换有效：面积缩放 |det| = ' + fmt(Math.abs(d), 2) + '×，右额叶/右肺病灶位置随仿射矩阵精确映射。';
        }
      }
    }

    function persistAndDraw() {
      syncInputs();
      draw();
      onSave(Object.assign({}, state));
    }

    presetsEl.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-preset]');
      if (!btn) return;
      const p = presets.find(function (x) { return x.id === btn.dataset.preset; });
      if (!p) return;
      Object.assign(state, p.vals, { activePreset: p.id });
      persistAndDraw();
    });

    container.querySelector('#m1SliceToggle').addEventListener('click', function () {
      state.sliceType = state.sliceType === 'brain' ? 'lung' : 'brain';
      persistAndDraw();
    });

    container.querySelector('#m1CompareBtn').addEventListener('click', function () {
      state.compareOrder = !state.compareOrder;
      persistAndDraw();
    });

    ['a', 'b', 'c', 'd', 'tx', 'ty'].forEach(function (k) {
      container.querySelector('#m1_' + k).addEventListener('input', function (e) {
        state[k] = parseFloat(e.target.value);
        state.compareOrder = false;
        state.activePreset = 'custom';
        persistAndDraw();
      });
    });

    canvas.addEventListener('pointerdown', function (e) {
      if (state.compareOrder) return;
      const pt = getPointerLogical(canvas, e, W, H);
      const ox = cx + state.tx * scale;
      const oy = cy - state.ty * scale;
      const ix = ox + state.a * scale, iy = oy - state.c * scale;
      const jx = ox + state.b * scale, jy = oy - state.d * scale;
      const di = Math.hypot(pt.x - ix, pt.y - iy);
      const dj = Math.hypot(pt.x - jx, pt.y - jy);
      if (di < 26 || dj < 26) {
        dragging = di <= dj ? 'i' : 'j';
        canvas.setPointerCapture(e.pointerId);
        draw();
      }
    });

    canvas.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      const pt = getPointerLogical(canvas, e, W, H);
      const ox = cx + state.tx * scale;
      const oy = cy - state.ty * scale;
      const wx = Math.max(-2, Math.min(2, Math.round(((pt.x - ox) / scale) * 20) / 20));
      const wy = Math.max(-2, Math.min(2, Math.round(((oy - pt.y) / scale) * 20) / 20));
      if (dragging === 'i') { state.a = wx; state.c = wy; }
      else { state.b = wx; state.d = wy; }
      state.activePreset = 'custom';
      persistAndDraw();
    });

    function endDrag() {
      if (dragging) { dragging = null; draw(); }
    }
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    syncInputs();
    draw();
    return { redraw: draw };
  }

  /* ========================================================================
     M2 LAB: Determinant Parallelogram + 2x2 CT Ray Projection (Ax = b)
     ======================================================================== */
  function mountM2(container, savedParams, onSave) {
    const defaults = {
      a: 1.5, b: 0.4, c: 0.2, d: 1.2,
      activePreset: 'well',
      ctScenario: 'wellConditioned',
      ctNoise: 0.0
    };
    const state = Object.assign({}, defaults, savedParams || {});
    let dragging = null;

    const detPresets = [
      { id: 'well', label: '良态可逆（det ≈ 1.72）', vals: { a: 1.5, b: 0.4, c: 0.2, d: 1.2 } },
      { id: 'nearZero', label: '近奇异预警（逆矩阵爆炸）', vals: { a: 1.4, b: 1.35, c: 0.7, d: 0.7 } },
      { id: 'singular', label: '严格奇异（det = 0 塌缩）', vals: { a: 1.4, b: 0.7, c: 0.8, d: 0.4 } },
      { id: 'flip', label: '镜像翻转（det < 0）', vals: { a: 0.4, b: 1.5, c: 1.2, d: 0.2 } }
    ];

    container.innerHTML =
      '<div class="panel-block-title">实验 A：2×2 行列式有向面积与逆矩阵数值稳定性</div>' +
      '<div class="preset-bar" id="m2Presets"></div>' +
      '<div class="lab-grid">' +
        '<div class="lab-canvas-stage">' +
          '<div class="lab-canvas-wrap"><canvas class="lab-canvas" id="m2DetCanvas"></canvas></div>' +
          '<div class="canvas-caption">' +
            '<span>拖动绿/橙基向量，观察平行四边形面积如何随共线而归零</span>' +
            '<span class="tabular" id="m2AreaText">面积 = 1.72</span>' +
          '</div>' +
        '</div>' +
        '<div class="lab-panel">' +
          '<div class="metric-grid">' +
            '<div class="metric-tile"><div class="metric-k">行列式 det(A)</div><div class="metric-v" id="m2DetVal">1.72</div></div>' +
            '<div class="metric-tile"><div class="metric-k">矩阵最大逆元素 ‖A⁻¹‖∞</div><div class="metric-v" id="m2InvNorm">0.87</div></div>' +
          '</div>' +
          '<div class="matrix-readout-box" id="m2InvBox"></div>' +
          '<div>' +
            sliderRow('m2_a', 'a（î′ₓ）', -2, 2, 0.05, state.a) +
            sliderRow('m2_c', 'c（î′ᵧ）', -2, 2, 0.05, state.c) +
            sliderRow('m2_b', 'b（ĵ′ₓ）', -2, 2, 0.05, state.b) +
            sliderRow('m2_d', 'd（ĵ′ᵧ）', -2, 2, 0.05, state.d) +
          '</div>' +
          '<div class="status-banner ok" id="m2DetBanner"></div>' +
        '</div>' +
      '</div>' +
      '<div class="sub-lab-divider">' +
        '<div class="panel-block-title">实验 B：简版 2×2 体素 CT 射线投影与 Ax = b 真实重建</div>' +
        '<div class="preset-bar" id="m2CtPresets"></div>' +
        '<div class="lab-grid">' +
          '<div class="lab-canvas-stage">' +
            '<div class="lab-canvas-wrap"><canvas class="lab-canvas" id="m2CtCanvas"></canvas></div>' +
            '<div class="canvas-caption">' +
              '<span id="m2CtCaption">4 条 X 射线穿过 2×2 组织体素，测得衰减总和 b = Ax</span>' +
            '</div>' +
          '</div>' +
          '<div class="lab-panel">' +
            sliderRow('m2_noise', '模拟探测器读数噪声 Δb', 0, 0.08, 0.01, state.ctNoise) +
            '<div class="metric-grid cols-3">' +
              '<div class="metric-tile"><div class="metric-k">秩 rank(A)</div><div class="metric-v" id="m2CtRank">4 / 4</div></div>' +
              '<div class="metric-tile"><div class="metric-k">条件数 κ(A)</div><div class="metric-v" id="m2CtCond">3.2</div></div>' +
              '<div class="metric-tile"><div class="metric-k">重建最大误差</div><div class="metric-v" id="m2CtErr">0.00</div></div>' +
            '</div>' +
            '<div class="ct-voxel-compare" id="m2CtCompare"></div>' +
            '<div class="status-banner ok" id="m2CtBanner"></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    const detCanvas = container.querySelector('#m2DetCanvas');
    const ctCanvas = container.querySelector('#m2CtCanvas');
    const DW = 520, DH = 320, cx = DW / 2, cy = DH / 2, sc = 64;
    const CW = 520, CH = 290;

    function renderPresets() {
      container.querySelector('#m2Presets').innerHTML = detPresets.map(function (p) {
        return '<button type="button" class="preset-chip ' + (state.activePreset === p.id ? 'active' : '') +
          '" data-det-preset="' + p.id + '">' + p.label + '</button>';
      }).join('');

      const scKeys = ['wellConditioned', 'nearSingular', 'degenerate'];
      container.querySelector('#m2CtPresets').innerHTML = scKeys.map(function (k) {
        const s = Data.ctScenarios[k];
        return '<button type="button" class="preset-chip ' + (state.ctScenario === k ? 'active' : '') +
          '" data-ct-preset="' + k + '">' + s.name + '</button>';
      }).join('');
    }

    function drawDet() {
      const ctx = setupHiDPI(detCanvas, DW, DH);
      const colors = getThemeColors();
      ctx.fillStyle = colors.bgCanvas;
      ctx.fillRect(0, 0, DW, DH);

      // Grid
      ctx.strokeStyle = colors.grid;
      ctx.lineWidth = 1;
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath(); ctx.moveTo(cx + i * sc, 0); ctx.lineTo(cx + i * sc, DH); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, cy - i * sc); ctx.lineTo(DW, cy - i * sc); ctx.stroke();
      }
      ctx.strokeStyle = colors.axis;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(DW, cy); ctx.moveTo(cx, 0); ctx.lineTo(cx, DH); ctx.stroke();

      // Unit square reference
      ctx.save();
      ctx.strokeStyle = colors.muted;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(cx, cy - sc, sc, sc);
      ctx.restore();

      const A = [[state.a, state.b], [state.c, state.d]];
      const d = M.det2(A);
      const ix = cx + state.a * sc, iy = cy - state.c * sc;
      const jx = cx + state.b * sc, jy = cy - state.d * sc;
      const px = cx + (state.a + state.b) * sc, py = cy - (state.c + state.d) * sc;

      // Parallelogram fill
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy); ctx.lineTo(ix, iy); ctx.lineTo(px, py); ctx.lineTo(jx, jy); ctx.closePath();
      ctx.fillStyle = Math.abs(d) < 0.08 ? colors.crimson : (d > 0 ? colors.emerald : colors.amber);
      ctx.globalAlpha = 0.22;
      ctx.fill();
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = ctx.fillStyle;
      ctx.stroke();
      ctx.restore();

      drawArrow(ctx, cx, cy, ix, iy, colors.emerald, 3, 11);
      drawArrow(ctx, cx, cy, jx, jy, colors.amber, 3, 11);
      drawHandle(ctx, ix, iy, colors.emerald, dragging === 'i');
      drawHandle(ctx, jx, jy, colors.amber, dragging === 'j');

      ctx.font = '700 13px sans-serif';
      ctx.fillStyle = colors.emerald; ctx.fillText('î′', ix + 9, iy - 6);
      ctx.fillStyle = colors.amber; ctx.fillText('ĵ′', jx + 9, jy - 6);

      // Update readouts
      const invRes = M.inv2(A, 1e-4);
      container.querySelector('#m2DetVal').textContent = fmt(d, 3);
      container.querySelector('#m2AreaText').textContent =
        '有向面积 = ' + fmt(d, 2) + '（|det| = ' + fmt(Math.abs(d), 2) + '）';
      const invBox = container.querySelector('#m2InvBox');
      const banner = container.querySelector('#m2DetBanner');
      if (!invRes.invertible) {
        container.querySelector('#m2InvNorm').textContent = '不存在';
        invBox.innerHTML = '<span style="color:var(--crimson); font-weight:700;">A⁻¹ 不存在（det(A) = 0，奇异矩阵）</span>';
        banner.className = 'status-banner danger';
        banner.textContent = '奇异警告：两列严格共线，平行四边形被压成一条线（面积 = 0），空间降维后无法倒推求逆！';
      } else {
        const iv = invRes.inverse;
        const maxElem = Math.max(Math.abs(iv[0][0]), Math.abs(iv[0][1]), Math.abs(iv[1][0]), Math.abs(iv[1][1]));
        container.querySelector('#m2InvNorm').textContent = fmt(maxElem, 2);
        invBox.innerHTML =
          '<span>A<sup>−1</sup> = </span>' +
          '<span class="mat"><span class="mat-grid" style="--cols:2">' +
            '<span>' + fmt(iv[0][0], 2) + '</span><span>' + fmt(iv[0][1], 2) + '</span>' +
            '<span>' + fmt(iv[1][0], 2) + '</span><span>' + fmt(iv[1][1], 2) + '</span>' +
          '</span></span>';
        if (Math.abs(d) < 0.12) {
          banner.className = 'status-banner warn';
          banner.textContent = '逆矩阵爆炸警告：det(A) = ' + fmt(d, 3) + ' 逼近 0，逆矩阵元素激增至 ' + fmt(maxElem, 1) + '，微小误差会被剧烈放大！';
        } else if (d < 0) {
          banner.className = 'status-banner warn';
          banner.textContent = '矩阵可逆，但 det(A) < 0 说明定向发生了镜像翻转。';
        } else {
          banner.className = 'status-banner ok';
          banner.textContent = '矩阵良态可逆：单位正方形面积缩放为 ' + fmt(d, 2) + ' 倍，A·A⁻¹ = I 精确成立。';
        }
      }
    }

    function drawCT() {
      const scObj = Data.ctScenarios[state.ctScenario] || Data.ctScenarios.wellConditioned;
      const bClean = M.matVecMul(scObj.A, scObj.trueVoxels);
      // Deterministic signed perturbation simulating detector noise
      const noisePattern = [1, -1, 1, -1];
      const bObs = bClean.map(function (v, i) { return v + noisePattern[i] * state.ctNoise; });
      const sol = M.solveLinear(scObj.A, bObs, 1e-8);

      // Draw schematic CT voxel grid + X-ray beams on canvas
      const ctx = setupHiDPI(ctCanvas, CW, CH);
      const colors = getThemeColors();
      ctx.fillStyle = colors.bgCanvas;
      ctx.fillRect(0, 0, CW, CH);

      const gx = 175, gy = 65, cell = 78;
      const coords = [
        [gx, gy], [gx + cell, gy],
        [gx, gy + cell], [gx + cell, gy + cell]
      ];
      scObj.trueVoxels.forEach(function (val, i) {
        const x = coords[i][0], y = coords[i][1];
        const shade = Math.round(35 + val * 195);
        ctx.fillStyle = 'rgb(' + shade + ',' + Math.round(shade * 0.98) + ',' + Math.min(255, Math.round(shade * 1.04)) + ')';
        ctx.fillRect(x, y, cell, cell);
        ctx.strokeStyle = colors.axis;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, cell, cell);
      });

      // Draw 4 X-ray beams first (semi-transparent) so voxel labels stay crisp on top
      ctx.save();
      ctx.globalAlpha = 0.72;
      const rayColor = colors.accent;
      drawArrow(ctx, gx - 95, gy + cell * 0.5, gx + cell * 2 + 65, gy + cell * 0.5, rayColor, 2.2, 9);
      drawArrow(ctx, gx - 95, gy + cell * 1.5, gx + cell * 2 + 65, gy + cell * 1.5, rayColor, 2.2, 9);
      drawArrow(ctx, gx + cell * 0.5, gy - 46, gx + cell * 0.5, gy + cell * 2 + 46, colors.emerald, 2.2, 9);

      if (state.ctScenario === 'wellConditioned') {
        drawArrow(ctx, gx - 42, gy - 42, gx + cell * 2 + 42, gy + cell * 2 + 42, colors.amber, 2.5, 10);
      } else if (state.ctScenario === 'nearSingular') {
        drawArrow(ctx, gx + cell * 0.5 - 12, gy - 46, gx + cell * 0.5 + 14, gy + cell * 2 + 46, colors.crimson, 2.5, 10);
      } else {
        drawArrow(ctx, gx + cell * 1.5, gy - 46, gx + cell * 1.5, gy + cell * 2 + 46, colors.crimson, 2.4, 9);
      }
      ctx.restore();

      // Draw high-contrast corner label pills on top of rays so nothing overlaps or loses legibility
      scObj.trueVoxels.forEach(function (val, i) {
        const x = coords[i][0], y = coords[i][1];
        const px = x + 6, py = y + 6, pw = 66, ph = 20;
        ctx.fillStyle = 'rgba(17, 19, 24, 0.80)';
        ctx.fillRect(px, py, pw, ph);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 11.5px monospace';
        ctx.fillText('x' + (i + 1) + '=' + fmt(val, 2), px + 6, py + 14);
      });

      ctx.font = '600 12px monospace';
      ctx.fillStyle = colors.text;
      ctx.fillText('b₁=' + fmt(bObs[0], 2), gx + cell * 2 + 72, gy + cell * 0.5 + 4);
      ctx.fillText('b₂=' + fmt(bObs[1], 2), gx + cell * 2 + 72, gy + cell * 1.5 + 4);
      ctx.fillText('b₃=' + fmt(bObs[2], 2), gx + cell * 0.5 - 24, gy + cell * 2 + 62);
      ctx.fillText('b₄=' + fmt(bObs[3], 2), gx + cell * 1.45, gy + cell * 2 + 62);

      container.querySelector('#m2CtCaption').textContent = scObj.description;
      container.querySelector('#m2CtRank').textContent = sol.rankA + ' / 4';
      container.querySelector('#m2CtCond').textContent = Number.isFinite(sol.cond) ? fmt(sol.cond, 1) : '∞';

      let maxErr = Infinity;
      if (sol.status === 'unique' && sol.x) {
        maxErr = 0;
        for (let i = 0; i < 4; i++) {
          maxErr = Math.max(maxErr, Math.abs(sol.x[i] - scObj.trueVoxels[i]));
        }
      }
      container.querySelector('#m2CtErr').textContent = Number.isFinite(maxErr) ? fmt(maxErr, 3) : '无法唯一解';

      // Compare grid HTML
      function renderMiniGrid(title, vals, isMissing) {
        return '<div class="ct-grid-card">' +
          '<div style="font-size:12px; font-weight:700; color:var(--text-secondary);">' + title + '</div>' +
          '<div class="ct-2x2">' +
            [0, 1, 2, 3].map(function (i) {
              if (isMissing) {
                return '<div class="ct-cell" style="background:var(--crimson-soft); color:var(--crimson);">x' + (i + 1) + ': ?</div>';
              }
              const v = vals[i];
              const clamped = Math.max(0, Math.min(1, v));
              const bg = 'rgba(52, 72, 197, ' + (0.08 + clamped * 0.36).toFixed(2) + ')';
              const bad = Math.abs(v - scObj.trueVoxels[i]) > 0.25;
              return '<div class="ct-cell" style="background:' + (bad ? 'var(--crimson-soft)' : bg) +
                '; color:' + (bad ? 'var(--crimson)' : 'var(--text-primary)') + ';">x' + (i + 1) + ': ' + fmt(v, 2) + '</div>';
            }).join('') +
          '</div>' +
        '</div>';
      }

      container.querySelector('#m2CtCompare').innerHTML =
        renderMiniGrid('真实体素密度 x_true', scObj.trueVoxels, false) +
        renderMiniGrid('方程重建结果 x̂ = A⁻¹b', sol.x || [0, 0, 0, 0], !sol.x);

      const ctBanner = container.querySelector('#m2CtBanner');
      if (sol.status === 'underdetermined' || sol.status === 'inconsistent') {
        ctBanner.className = 'status-banner danger';
        ctBanner.textContent = sol.status === 'inconsistent'
          ? '奇异且含噪导致方程矛盾（无解）：缺少斜角射线时，系统对噪声完全无抗性！'
          : '奇异欠定（rank = 3 < 4，det = 0）：存在无穷多组不同体素密度产生完全相同的投影，CT 重建失败！';
      } else if (maxErr > 0.15) {
        ctBanner.className = 'status-banner warn';
        ctBanner.textContent = '病态噪声放大：尽管 rank = 4 可逆，但条件数 κ(A) = ' + fmt(sol.cond, 1) +
          ' 极大！仅 Δb = ' + fmt(state.ctNoise, 2) + ' 的噪声就把体素重建误差放大到 ' + fmt(maxErr, 2) + '（严重伪影）。';
      } else {
        ctBanner.className = 'status-banner ok';
        ctBanner.textContent = '良态精确重建：条件数 κ(A) = ' + fmt(sol.cond, 1) +
          '，重建最大误差仅 ' + fmt(maxErr, 3) + '，病灶与正常组织清晰区分。';
      }
    }

    function syncAll() {
      ['a', 'b', 'c', 'd'].forEach(function (k) {
        container.querySelector('#m2_' + k).value = state[k];
        container.querySelector('#m2_' + k + '_val').textContent = fmt(state[k], 2);
      });
      container.querySelector('#m2_noise').value = state.ctNoise;
      container.querySelector('#m2_noise_val').textContent = fmt(state.ctNoise, 2);
      renderPresets();
      drawDet();
      drawCT();
      onSave(Object.assign({}, state));
    }

    container.querySelector('#m2Presets').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-det-preset]');
      if (!btn) return;
      const p = detPresets.find(function (x) { return x.id === btn.dataset.detPreset; });
      if (!p) return;
      Object.assign(state, p.vals, { activePreset: p.id });
      syncAll();
    });

    container.querySelector('#m2CtPresets').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-ct-preset]');
      if (!btn) return;
      state.ctScenario = btn.dataset.ctPreset;
      if (state.ctScenario === 'nearSingular' && state.ctNoise === 0) state.ctNoise = 0.03;
      syncAll();
    });

    ['a', 'b', 'c', 'd'].forEach(function (k) {
      container.querySelector('#m2_' + k).addEventListener('input', function (e) {
        state[k] = parseFloat(e.target.value);
        state.activePreset = 'custom';
        syncAll();
      });
    });

    container.querySelector('#m2_noise').addEventListener('input', function (e) {
      state.ctNoise = parseFloat(e.target.value);
      syncAll();
    });

    detCanvas.addEventListener('pointerdown', function (e) {
      const pt = getPointerLogical(detCanvas, e, DW, DH);
      const ix = cx + state.a * sc, iy = cy - state.c * sc;
      const jx = cx + state.b * sc, jy = cy - state.d * sc;
      const di = Math.hypot(pt.x - ix, pt.y - iy);
      const dj = Math.hypot(pt.x - jx, pt.y - jy);
      if (di < 26 || dj < 26) {
        dragging = di <= dj ? 'i' : 'j';
        detCanvas.setPointerCapture(e.pointerId);
        drawDet();
      }
    });

    detCanvas.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      const pt = getPointerLogical(detCanvas, e, DW, DH);
      const wx = Math.max(-2, Math.min(2, Math.round(((pt.x - cx) / sc) * 20) / 20));
      const wy = Math.max(-2, Math.min(2, Math.round(((cy - pt.y) / sc) * 20) / 20));
      if (dragging === 'i') { state.a = wx; state.c = wy; }
      else { state.b = wx; state.d = wy; }
      state.activePreset = 'custom';
      syncAll();
    });

    function endDrag() { if (dragging) { dragging = null; drawDet(); } }
    detCanvas.addEventListener('pointerup', endDrag);
    detCanvas.addEventListener('pointercancel', endDrag);

    syncAll();
    return { redraw: function () { drawDet(); drawCT(); } };
  }

  /* ========================================================================
     M3 LAB: Least Squares Regression, Orthogonal Projection & Rank Drop
     ======================================================================== */
  function mountM3(container, savedParams, onSave) {
    const ds0 = Data.regressionDatasets.hrBp;
    const defaults = {
      datasetId: 'hrBp',
      points: ds0.points.map(function (p) { return { x: p.x, y: p.y }; }),
      addCollinear: false
    };
    const state = {
      datasetId: (savedParams && savedParams.datasetId) || defaults.datasetId,
      points: (savedParams && Array.isArray(savedParams.points) && savedParams.points.length >= 2)
        ? savedParams.points.map(function (p) { return { x: p.x, y: p.y }; })
        : defaults.points,
      addCollinear: Boolean(savedParams && savedParams.addCollinear)
    };
    let dragIdx = -1;

    container.innerHTML =
      '<div class="preset-bar" id="m3Presets"></div>' +
      '<div class="lab-grid">' +
        '<div class="lab-canvas-stage">' +
          '<div class="lab-canvas-wrap"><canvas class="lab-canvas" id="m3Canvas"></canvas></div>' +
          '<div class="canvas-caption">' +
            '<span>左图：拖动蓝点或点击空白处新增采样点；右图：列空间正交投影示意图</span>' +
            '<span class="tabular" id="m3PointCount">样本数 m = 8</span>' +
          '</div>' +
        '</div>' +
        '<div class="lab-panel">' +
          '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-secondary btn-sm" id="m3PopBtn">删除最后一个点</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" id="m3ResetBtn">恢复本组数据</button>' +
          '</div>' +
          '<label class="toggle-switch-row">' +
            '<span>注入共线特征 x₂ = 2x₁（演示降秩）</span>' +
            '<input type="checkbox" id="m3CollinearToggle">' +
          '</label>' +
          '<div class="metric-grid">' +
            '<div class="metric-tile"><div class="metric-k">斜率 w₁ / 截距 w₀</div><div class="metric-v" id="m3EqVal">--</div></div>' +
            '<div class="metric-tile"><div class="metric-k">决定系数 R² / RMSE</div><div class="metric-v" id="m3FitVal">--</div></div>' +
            '<div class="metric-tile"><div class="metric-k">正交检验 ‖Aᵀe‖₂</div><div class="metric-v" id="m3OrthoVal">--</div></div>' +
            '<div class="metric-tile"><div class="metric-k">矩阵秩 / 列数</div><div class="metric-v" id="m3RankVal">--</div></div>' +
          '</div>' +
          '<div class="status-banner ok" id="m3Status"></div>' +
        '</div>' +
      '</div>';

    const canvas = container.querySelector('#m3Canvas');
    const W = 600, H = 350;
    const plot = { x: 46, y: 24, w: 332, h: 282 };
    const xMin = 55, xMax = 115, yMin = 95, yMax = 165;

    function toCanvas(pt) {
      return {
        x: plot.x + (pt.x - xMin) / (xMax - xMin) * plot.w,
        y: plot.y + (1 - (pt.y - yMin) / (yMax - yMin)) * plot.h
      };
    }

    function fromCanvas(cx, cy) {
      return {
        x: Math.max(xMin + 1, Math.min(xMax - 1, xMin + (cx - plot.x) / plot.w * (xMax - xMin))),
        y: Math.max(yMin + 1, Math.min(yMax - 1, yMin + (1 - (cy - plot.y) / plot.h) * (yMax - yMin)))
      };
    }

    function renderPresets() {
      const keys = ['hrBp', 'troponin', 'denoising'];
      container.querySelector('#m3Presets').innerHTML = keys.map(function (k) {
        const d = Data.regressionDatasets[k];
        return '<button type="button" class="preset-chip ' + (state.datasetId === k ? 'active' : '') +
          '" data-ds="' + k + '">' + d.name + '</button>';
      }).join('');
    }

    function draw() {
      const ds = Data.regressionDatasets[state.datasetId] || ds0;
      const fit = M.fitLine2D(state.points);

      // If collinear toggle is on, build 3-column rank-deficient design matrix [1, x, 2x]
      const Afull = state.addCollinear
        ? state.points.map(function (p) { return [1, p.x, 2 * p.x]; })
        : fit.A;
      const lsEval = state.addCollinear ? M.leastSquares(Afull, fit.b) : fit.ls;

      const ctx = setupHiDPI(canvas, W, H);
      const colors = getThemeColors();
      ctx.fillStyle = colors.bgCanvas;
      ctx.fillRect(0, 0, W, H);

      /* --- Left Plot: Scatter, Regression Line & Vertical Residuals --- */
      ctx.strokeStyle = colors.grid;
      ctx.lineWidth = 1;
      for (let gx = 60; gx <= 110; gx += 10) {
        const px = toCanvas({ x: gx, y: yMin }).x;
        ctx.beginPath(); ctx.moveTo(px, plot.y); ctx.lineTo(px, plot.y + plot.h); ctx.stroke();
      }
      for (let gy = 100; gy <= 160; gy += 10) {
        const py = toCanvas({ x: xMin, y: gy }).y;
        ctx.beginPath(); ctx.moveTo(plot.x, py); ctx.lineTo(plot.x + plot.w, py); ctx.stroke();
      }

      // Plot border & axes labels
      ctx.strokeStyle = colors.axis;
      ctx.lineWidth = 1.3;
      ctx.strokeRect(plot.x, plot.y, plot.w, plot.h);
      ctx.fillStyle = colors.muted;
      ctx.font = '600 11.5px sans-serif';
      ctx.fillText(ds.xLabel, plot.x + plot.w / 2 - 48, plot.y + plot.h + 26);
      ctx.save();
      ctx.translate(15, plot.y + plot.h / 2 + 40);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(ds.yLabel, 0, 0);
      ctx.restore();

      // Fitted line y = w0 + w1 * x
      const pStart = toCanvas({ x: xMin, y: fit.intercept + fit.slope * xMin });
      const pEnd = toCanvas({ x: xMax, y: fit.intercept + fit.slope * xMax });
      ctx.save();
      ctx.beginPath(); ctx.rect(plot.x, plot.y, plot.w, plot.h); ctx.clip();
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(pStart.x, pStart.y); ctx.lineTo(pEnd.x, pEnd.y); ctx.stroke();

      // Residual vertical segments e_i
      state.points.forEach(function (pt, i) {
        const cp = toCanvas(pt);
        const yHat = fit.intercept + fit.slope * pt.x;
        const cHat = toCanvas({ x: pt.x, y: yHat });
        ctx.strokeStyle = colors.crimson;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(cp.x, cp.y); ctx.lineTo(cHat.x, cHat.y); ctx.stroke();
        ctx.setLineDash([]);

        // Sample point
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, dragIdx === i ? 8 : 6, 0, Math.PI * 2);
        ctx.fillStyle = colors.accent;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      });
      ctx.restore();

      /* --- Right Diagram: Column Space Orthogonal Projection --- */
      const rx = 404, ry = 36, rw = 182, rh = 270;
      ctx.fillStyle = colors.bgSurface;
      ctx.strokeStyle = colors.grid;
      ctx.lineWidth = 1;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeRect(rx, ry, rw, rh);

      ctx.fillStyle = colors.text;
      ctx.font = '700 12.5px sans-serif';
      ctx.fillText('列空间 Col(A) 几何投影', rx + 12, ry + 22);

      // Draw tilted plane representing Col(A)
      const ox = rx + 34, oy = ry + 216;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(rx + 14, ry + 236);
      ctx.lineTo(rx + 124, ry + 252);
      ctx.lineTo(rx + 170, ry + 174);
      ctx.lineTo(rx + 60, ry + 158);
      ctx.closePath();
      ctx.fillStyle = colors.accent;
      ctx.globalAlpha = 0.13;
      ctx.fill();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();

      // Scale residual angle visually from real RMSE
      const eHeight = Math.max(24, Math.min(110, lsEval.rmse * 6.5));
      const footX = ox + 88, footY = oy - 14;
      const bX = footX, bY = footY - eHeight;

      // Projection vector p = Ax_hat
      drawArrow(ctx, ox, oy, footX, footY, colors.emerald, 2.6, 9);
      // Observation vector b
      drawArrow(ctx, ox, oy, bX, bY, colors.accent, 2.6, 9);
      // Orthogonal residual e = b - p
      drawArrow(ctx, footX, footY, bX, bY, colors.crimson, 2.5, 9);

      // Right angle symbol at foot
      ctx.strokeStyle = colors.crimson;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(footX - 10, footY + 1.5);
      ctx.lineTo(footX - 10, footY - 9);
      ctx.lineTo(footX, footY - 10.5);
      ctx.stroke();

      ctx.font = '700 12px sans-serif';
      ctx.fillStyle = colors.accent; ctx.fillText('b (观测)', bX - 54, bY - 6);
      ctx.fillStyle = colors.emerald; ctx.fillText('p = Ax̂', footX - 28, footY + 18);
      ctx.fillStyle = colors.crimson; ctx.fillText('e ⊥ Col(A)', footX + 6, (footY + bY) / 2);

      ctx.font = '600 11.5px monospace';
      ctx.fillStyle = colors.muted;
      ctx.fillText('‖e‖₂ = ' + fmt(M.vecNorm(lsEval.residual), 2), rx + 14, ry + rh - 12);

      // Update metrics
      container.querySelector('#m3PointCount').textContent = '样本数 m = ' + state.points.length;
      container.querySelector('#m3EqVal').textContent = fmt(fit.slope, 2) + 'x + ' + fmt(fit.intercept, 1);
      container.querySelector('#m3FitVal').textContent = fmt(lsEval.r2, 3) + ' / ' + fmt(lsEval.rmse, 2);
      container.querySelector('#m3OrthoVal').textContent = fmtSci(lsEval.normalResidualNorm);
      container.querySelector('#m3RankVal').textContent = lsEval.rank + ' / ' + lsEval.cols;

      const st = container.querySelector('#m3Status');
      if (state.addCollinear) {
        st.className = 'status-banner danger';
        st.textContent = '检测到多重共线降秩！设计矩阵扩为 3 列 [1, x, 2x]，但 rank(A) 仍为 2 < 3，det(AᵀA) = ' +
          fmtSci(lsEval.ataDet) + ' 奇异不可逆！实际建模必须剔除冗余特征或加岭回归 λI。';
      } else {
        st.className = 'status-banner ok';
        st.textContent = '法方程 AᵀAx̂ = Aᵀb 唯一可解（列满秩 rank=2），实测 ‖Aᵀe‖₂ = ' +
          fmtSci(lsEval.normalResidualNorm) + ' ≈ 0，残差与列空间严格正交！';
      }
    }

    function persistAndDraw() {
      container.querySelector('#m3CollinearToggle').checked = state.addCollinear;
      renderPresets();
      draw();
      onSave({
        datasetId: state.datasetId,
        points: state.points.map(function (p) { return { x: p.x, y: p.y }; }),
        addCollinear: state.addCollinear
      });
    }

    container.querySelector('#m3Presets').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-ds]');
      if (!btn) return;
      const ds = Data.regressionDatasets[btn.dataset.ds];
      if (!ds) return;
      state.datasetId = ds.id;
      state.points = ds.points.map(function (p) { return { x: p.x, y: p.y }; });
      persistAndDraw();
    });

    container.querySelector('#m3CollinearToggle').addEventListener('change', function (e) {
      state.addCollinear = e.target.checked;
      persistAndDraw();
    });

    container.querySelector('#m3PopBtn').addEventListener('click', function () {
      if (state.points.length <= 2) return;
      state.points.pop();
      persistAndDraw();
    });

    container.querySelector('#m3ResetBtn').addEventListener('click', function () {
      const ds = Data.regressionDatasets[state.datasetId] || ds0;
      state.points = ds.points.map(function (p) { return { x: p.x, y: p.y }; });
      state.addCollinear = false;
      persistAndDraw();
    });

    canvas.addEventListener('pointerdown', function (e) {
      const pt = getPointerLogical(canvas, e, W, H);
      if (pt.x < plot.x || pt.x > plot.x + plot.w || pt.y < plot.y || pt.y > plot.y + plot.h) return;
      let hit = -1, minD = 22;
      state.points.forEach(function (p, i) {
        const cp = toCanvas(p);
        const d = Math.hypot(pt.x - cp.x, pt.y - cp.y);
        if (d < minD) { minD = d; hit = i; }
      });
      if (hit >= 0) {
        dragIdx = hit;
        canvas.setPointerCapture(e.pointerId);
        draw();
      } else if (state.points.length < 16) {
        const np = fromCanvas(pt.x, pt.y);
        state.points.push({ x: Math.round(np.x * 10) / 10, y: Math.round(np.y * 10) / 10 });
        persistAndDraw();
      }
    });

    canvas.addEventListener('pointermove', function (e) {
      if (dragIdx < 0) return;
      const pt = getPointerLogical(canvas, e, W, H);
      const np = fromCanvas(pt.x, pt.y);
      state.points[dragIdx] = { x: Math.round(np.x * 10) / 10, y: Math.round(np.y * 10) / 10 };
      persistAndDraw();
    });

    function endDrag() { if (dragIdx >= 0) { dragIdx = -1; draw(); } }
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    persistAndDraw();
    return { redraw: draw };
  }

  /* ========================================================================
     M4 LAB: Eigenvalues, Eigenvector Lock-on & Matrix Power A^k x
     ======================================================================== */
  function mountM4(container, savedParams, onSave) {
    const defaults = {
      a: 1.25, b: 0.35, c: 0.35, d: 0.85,
      angleDeg: 32,
      kPower: 4,
      activePreset: 'explode'
    };
    const state = Object.assign({}, defaults, savedParams || {});
    let draggingVec = false;
    let timerId = null;

    const presets = [
      { id: 'explode', label: '梯度爆炸（|λ|_max > 1）', vals: { a: 1.25, b: 0.35, c: 0.35, d: 0.85, kPower: 5 } },
      { id: 'vanish', label: '梯度消失（|λ|_max < 1）', vals: { a: 0.72, b: 0.18, c: 0.18, d: 0.55, kPower: 6 } },
      { id: 'complex', label: '复特征值（旋转震荡）', vals: { a: 0.75, b: -0.65, c: 0.65, d: 0.75, kPower: 8 } },
      { id: 'defective', label: '剪切亏损阵（仅 1 条特征轴）', vals: { a: 1.0, b: 0.6, c: 0.0, d: 1.0, kPower: 5 } }
    ];

    container.innerHTML =
      '<div class="preset-bar" id="m4Presets"></div>' +
      '<div class="lab-grid">' +
        '<div class="lab-canvas-stage">' +
          '<div class="lab-canvas-wrap"><canvas class="lab-canvas" id="m4Canvas"></canvas></div>' +
          '<div class="canvas-caption">' +
            '<span id="m4Caption">拖动蓝色单位向量 x 旋转；重合紫色特征轴时自动高亮锁定</span>' +
            '<span class="tabular" id="m4LockBadge">未对齐特征方向</span>' +
          '</div>' +
        '</div>' +
        '<div class="lab-panel">' +
          '<div class="metric-grid">' +
            '<div class="metric-tile"><div class="metric-k">特征值 λ₁, λ₂</div><div class="metric-v" id="m4LamVal">--</div></div>' +
            '<div class="metric-tile"><div class="metric-k">最大模 |λ|_max</div><div class="metric-v" id="m4RhoVal">--</div></div>' +
            '<div class="metric-tile"><div class="metric-k">迹 tr(A) / det(A)</div><div class="metric-v" id="m4TrDetVal">--</div></div>' +
            '<div class="metric-tile"><div class="metric-k">‖Aᵏx‖₂ 范数</div><div class="metric-v" id="m4PowNorm">--</div></div>' +
          '</div>' +
          '<div>' +
            '<div class="panel-block-title">迭代幂次 Aᵏx 与输入角度</div>' +
            sliderRow('m4_k', '连续迭代步数 k', 1, 12, 1, state.kPower) +
            sliderRow('m4_ang', '输入向量 x 角度 (°)', 0, 360, 1, state.angleDeg) +
            '<div style="display:flex; gap:8px; margin-top:8px; flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-primary btn-sm" id="m4SnapBtn">一键对齐特征向量 v₁</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="m4PlayBtn">步进播放 k</button>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<div class="panel-block-title">2×2 矩阵元素</div>' +
            sliderRow('m4_a', 'a₁₁', -1.8, 1.8, 0.05, state.a) +
            sliderRow('m4_b', 'a₁₂', -1.8, 1.8, 0.05, state.b) +
            sliderRow('m4_c', 'a₂₁', -1.8, 1.8, 0.05, state.c) +
            sliderRow('m4_d', 'a₂₂', -1.8, 1.8, 0.05, state.d) +
          '</div>' +
          '<div class="status-banner info" id="m4Status"></div>' +
        '</div>' +
      '</div>';

    const canvas = container.querySelector('#m4Canvas');
    const W = 540, H = 390, cx = W / 2, cy = H / 2, sc = 76;

    function renderPresets() {
      container.querySelector('#m4Presets').innerHTML = presets.map(function (p) {
        return '<button type="button" class="preset-chip ' + (state.activePreset === p.id ? 'active' : '') +
          '" data-m4-preset="' + p.id + '">' + p.label + '</button>';
      }).join('');
    }

    function draw() {
      const A = [[state.a, state.b], [state.c, state.d]];
      const eig = M.eigen2x2(A);
      const rad = state.angleDeg * Math.PI / 180;
      const xVec = [Math.cos(rad), Math.sin(rad)];
      const Ax = M.matVecMul(A, xVec);

      // Compute trajectory A^0 x .. A^k x
      const traj = [xVec];
      let cur = xVec;
      for (let i = 1; i <= state.kPower; i++) {
        cur = M.matVecMul(A, cur);
        traj.push(cur);
      }

      // Check collinearity between x and Ax
      const normAx = M.vecNorm(Ax);
      const cosAng = normAx > 1e-8 ? Math.abs(M.dot(xVec, Ax) / normAx) : 0;
      const locked = normAx > 1e-6 && cosAng > 0.9975;
      const rayleigh = M.dot(xVec, Ax);

      const ctx = setupHiDPI(canvas, W, H);
      const colors = getThemeColors();
      ctx.fillStyle = colors.bgCanvas;
      ctx.fillRect(0, 0, W, H);

      // Grid & unit circle
      ctx.strokeStyle = colors.grid;
      ctx.lineWidth = 1;
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath(); ctx.moveTo(cx + i * sc, 0); ctx.lineTo(cx + i * sc, H); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, cy - i * sc); ctx.lineTo(W, cy - i * sc); ctx.stroke();
      }
      ctx.strokeStyle = colors.axis;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.moveTo(cx, 0); ctx.lineTo(cx, H); ctx.stroke();

      ctx.save();
      ctx.strokeStyle = colors.axis;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(cx, cy, sc, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      // Eigen-lines (violet dashed)
      eig.eigenpairs.forEach(function (ep, idx) {
        const vx = ep.vector[0], vy = ep.vector[1];
        const nx = -vy, ny = vx; // perpendicular offset so labels never collide with x / Ax
        ctx.save();
        ctx.strokeStyle = colors.violet;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(cx - vx * 260, cy + vy * 260);
        ctx.lineTo(cx + vx * 260, cy - vy * 260);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '700 12px sans-serif';
        ctx.fillStyle = colors.violet;
        const lx = Math.max(12, Math.min(W - 104, cx + vx * 158 + nx * 16));
        const ly = Math.max(24, Math.min(H - 12, cy - vy * 158 - ny * 16));
        ctx.fillText('v' + (idx + 1) + ' (λ=' + fmt(ep.lambda, 2) + ')', lx, ly);
        ctx.restore();
      });

      // Trajectory polyline A^k x
      ctx.save();
      ctx.strokeStyle = colors.amber;
      ctx.lineWidth = 2;
      ctx.beginPath();
      traj.forEach(function (v, idx) {
        const px = cx + v[0] * sc;
        const py = cy - v[1] * sc;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      traj.forEach(function (v, idx) {
        if (idx === 0) return;
        const px = cx + v[0] * sc;
        const py = cy - v[1] * sc;
        if (px < -40 || px > W + 40 || py < -40 || py > H + 40) return;
        ctx.beginPath();
        ctx.arc(px, py, idx === traj.length - 1 ? 5.5 : 3.5, 0, Math.PI * 2);
        ctx.fillStyle = idx === traj.length - 1 ? colors.crimson : colors.amber;
        ctx.fill();
      });
      ctx.restore();

      // Draw Ax and x
      const axX = cx + Ax[0] * sc, axY = cy - Ax[1] * sc;
      const xX = cx + xVec[0] * sc, xY = cy - xVec[1] * sc;
      drawArrow(ctx, cx, cy, axX, axY, locked ? colors.emerald : colors.crimson, locked ? 4 : 3, 11);
      drawArrow(ctx, cx, cy, xX, xY, colors.accent, 3, 10);
      drawHandle(ctx, xX, xY, colors.accent, draggingVec);

      ctx.font = '700 13px sans-serif';
      const normOffX = -xVec[1] * 16;
      const normOffY = -xVec[0] * 16;
      ctx.fillStyle = colors.accent;
      ctx.fillText('x', xX + (locked ? normOffX : 10), xY + (locked ? normOffY : -6));
      ctx.fillStyle = locked ? colors.emerald : colors.crimson;
      ctx.fillText('Ax', Math.max(12, Math.min(W - 34, axX + 10)), Math.max(20, Math.min(H - 14, axY + 14)));

      if (locked) {
        ctx.fillStyle = colors.emerald;
        ctx.font = '700 13px sans-serif';
        ctx.fillText('★ 特征方向锁定：Ax = ' + fmt(rayleigh, 2) + '·x', 14, 24);
      }

      // Metrics
      const lockBadge = container.querySelector('#m4LockBadge');
      lockBadge.textContent = locked ? ('★ 严格共线！λ ≈ ' + fmt(rayleigh, 2)) : '夹角偏转（非特征方向）';
      lockBadge.style.color = locked ? 'var(--emerald)' : 'var(--text-tertiary)';

      if (eig.type === 'complex') {
        container.querySelector('#m4LamVal').textContent = fmt(eig.real, 2) + ' ± ' + fmt(eig.imag, 2) + 'i';
      } else if (eig.eigenpairs.length === 2) {
        container.querySelector('#m4LamVal').textContent = fmt(eig.eigenpairs[0].lambda, 2) + ', ' + fmt(eig.eigenpairs[1].lambda, 2);
      } else {
        container.querySelector('#m4LamVal').textContent = fmt(eig.eigenpairs[0].lambda, 2) + ' (重根)';
      }

      container.querySelector('#m4RhoVal').textContent = fmt(eig.maxAbsLambda, 2);
      container.querySelector('#m4TrDetVal').textContent = fmt(eig.trace, 2) + ' / ' + fmt(eig.det, 2);
      const lastNorm = M.vecNorm(traj[traj.length - 1]);
      container.querySelector('#m4PowNorm').textContent = lastNorm > 999 ? lastNorm.toExponential(2) : fmt(lastNorm, 3);

      const st = container.querySelector('#m4Status');
      if (eig.type === 'complex') {
        st.className = 'status-banner info';
        st.textContent = '复特征值（模 ' + fmt(eig.modulus, 2) + '，转角 ' + fmt(eig.angleDeg, 1) + '°）：无实特征向量，Aᵏx 呈现螺旋/旋转震荡轨迹。';
      } else if (eig.maxAbsLambda > 1.03) {
        st.className = 'status-banner danger';
        st.textContent = '梯度爆炸区（|λ|_max = ' + fmt(eig.maxAbsLambda, 2) + ' > 1）：连乘 k=' + state.kPower +
          ' 次后 ‖Aᵏx‖ 膨胀至 ' + fmt(lastNorm, 2) + '，迅速向主导特征向量 v₁ 靠拢发散！';
      } else if (eig.maxAbsLambda < 0.97) {
        st.className = 'status-banner warn';
        st.textContent = '梯度消失区（|λ|_max = ' + fmt(eig.maxAbsLambda, 2) + ' < 1）：连乘 k=' + state.kPower +
          ' 次后 ‖Aᵏx‖ 衰减至 ' + fmt(lastNorm, 3) + '，深层网络远期信号迅速归零。';
      } else {
        st.className = 'status-banner ok';
        st.textContent = '临界稳态（|λ|_max ≈ 1）' + (eig.diagonalizable ? '：信号幅度基本稳定。' : '：但当前为亏损矩阵（仅 1 条特征轴），不可相似对角化！');
      }
    }

    function syncAll() {
      ['a', 'b', 'c', 'd'].forEach(function (k) {
        container.querySelector('#m4_' + k).value = state[k];
        container.querySelector('#m4_' + k + '_val').textContent = fmt(state[k], 2);
      });
      container.querySelector('#m4_k').value = state.kPower;
      container.querySelector('#m4_k_val').textContent = String(state.kPower);
      container.querySelector('#m4_ang').value = state.angleDeg;
      container.querySelector('#m4_ang_val').textContent = Math.round(state.angleDeg) + '°';
      renderPresets();
      draw();
      onSave(Object.assign({}, state));
    }

    container.querySelector('#m4Presets').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-m4-preset]');
      if (!btn) return;
      const p = presets.find(function (x) { return x.id === btn.dataset.m4Preset; });
      if (!p) return;
      Object.assign(state, p.vals, { activePreset: p.id });
      syncAll();
    });

    ['a', 'b', 'c', 'd'].forEach(function (k) {
      container.querySelector('#m4_' + k).addEventListener('input', function (e) {
        state[k] = parseFloat(e.target.value);
        state.activePreset = 'custom';
        syncAll();
      });
    });

    container.querySelector('#m4_k').addEventListener('input', function (e) {
      state.kPower = parseInt(e.target.value, 10);
      syncAll();
    });

    container.querySelector('#m4_ang').addEventListener('input', function (e) {
      state.angleDeg = parseFloat(e.target.value);
      syncAll();
    });

    container.querySelector('#m4SnapBtn').addEventListener('click', function () {
      const eig = M.eigen2x2([[state.a, state.b], [state.c, state.d]]);
      if (!eig.eigenpairs.length) {
        container.querySelector('#m4Status').textContent = '当前矩阵为复特征值，实平面上没有特征方向可供对齐！';
        return;
      }
      const v = eig.eigenpairs[0].vector;
      let deg = Math.atan2(v[1], v[0]) * 180 / Math.PI;
      if (deg < 0) deg += 360;
      state.angleDeg = Math.round(deg * 10) / 10;
      syncAll();
    });

    const playBtn = container.querySelector('#m4PlayBtn');
    playBtn.addEventListener('click', function () {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
        playBtn.textContent = '步进播放 k';
        return;
      }
      playBtn.textContent = '暂停播放';
      timerId = setInterval(function () {
        if (!document.body.contains(canvas)) {
          clearInterval(timerId);
          timerId = null;
          return;
        }
        state.kPower = state.kPower >= 12 ? 1 : state.kPower + 1;
        syncAll();
      }, 450);
    });

    canvas.addEventListener('pointerdown', function (e) {
      const pt = getPointerLogical(canvas, e, W, H);
      draggingVec = true;
      canvas.setPointerCapture(e.pointerId);
      let deg = Math.atan2(cy - pt.y, pt.x - cx) * 180 / Math.PI;
      if (deg < 0) deg += 360;
      state.angleDeg = Math.round(deg);
      syncAll();
    });

    canvas.addEventListener('pointermove', function (e) {
      if (!draggingVec) return;
      const pt = getPointerLogical(canvas, e, W, H);
      let deg = Math.atan2(cy - pt.y, pt.x - cx) * 180 / Math.PI;
      if (deg < 0) deg += 360;
      state.angleDeg = Math.round(deg);
      syncAll();
    });

    function endDrag() { if (draggingVec) { draggingVec = false; draw(); } }
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    syncAll();
    return {
      redraw: draw,
      destroy: function () { if (timerId) clearInterval(timerId); }
    };
  }

  /* ========================================================================
     M5 LAB: Real-Time 32x32 Medical Image Jacobi SVD Compression & LoRA
     ======================================================================== */
  function mountM5(container, savedParams, onSave) {
    const defaults = {
      imageType: 'brain',
      noisy: false,
      rankK: 6
    };
    const state = Object.assign({}, defaults, savedParams || {});
    const svdCache = {};

    function getImageAndSVD() {
      const key = state.imageType + '_' + (state.noisy ? 'noisy' : 'clean');
      const clean = state.imageType === 'brain' ? Data.brain32 : Data.lung32;
      if (!svdCache[key]) {
        const input = state.noisy ? Data.addDeterministicNoise(clean, 0.12, 2027) : clean;
        svdCache[key] = { clean: clean, input: input, svd: M.svd(input) };
      }
      return svdCache[key];
    }

    container.innerHTML =
      '<div class="preset-bar" id="m5Presets"></div>' +
      '<div class="svd-tri-grid">' +
        '<div class="svd-img-card"><div class="svd-img-title" id="m5OrigTitle">原图（32×32）</div><canvas class="lab-canvas" id="m5OrigCanvas"></canvas></div>' +
        '<div class="svd-img-card"><div class="svd-img-title" id="m5ReconTitle">秩 k = 6 重建图</div><canvas class="lab-canvas" id="m5ReconCanvas"></canvas></div>' +
        '<div class="svd-img-card"><div class="svd-img-title">残差误差 |A − Aₖ|</div><canvas class="lab-canvas" id="m5ErrCanvas"></canvas></div>' +
      '</div>' +
      '<div class="lab-grid">' +
        '<div class="lab-canvas-stage">' +
          '<div class="lab-canvas-wrap"><canvas class="lab-canvas" id="m5SpecCanvas"></canvas></div>' +
          '<div class="canvas-caption">' +
            '<span>柱状：奇异值 σᵢ 衰减谱；折线：累计 Frobenius 能量占比（%）</span>' +
            '<span class="tabular" id="m5SpecNote">σ₁ = --</span>' +
          '</div>' +
        '</div>' +
        '<div class="lab-panel">' +
          sliderRow('m5_k', '保留奇异值秩 k（1 ~ 32）', 1, 32, 1, state.rankK) +
          '<label class="toggle-switch-row">' +
            '<span>叠加扫描高斯噪声（σ = 0.12）</span>' +
            '<input type="checkbox" id="m5NoiseToggle">' +
          '</label>' +
          '<div class="metric-grid">' +
            '<div class="metric-tile"><div class="metric-k">保留能量占比</div><div class="metric-v" id="m5EnergyVal">--</div></div>' +
            '<div class="metric-tile"><div class="metric-k">参数存储占比</div><div class="metric-v" id="m5CompVal">--</div></div>' +
            '<div class="metric-tile"><div class="metric-k">对输入最大误差</div><div class="metric-v" id="m5MaxErrVal">--</div></div>' +
            '<div class="metric-tile"><div class="metric-k" id="m5ExtraLabel">相对 Frobenius 误差</div><div class="metric-v" id="m5ExtraVal">--</div></div>' +
          '</div>' +
          '<div class="status-banner ok" id="m5Status"></div>' +
          '<div class="lora-card">' +
            '<div class="panel-block-title" style="margin-bottom:4px;">大模型微调类比：LoRA 低秩适配器（r = k）</div>' +
            '<div class="lora-visual">' +
              '<div class="lora-box w0"><span>W₀ (冻结)</span><span>d × d</span></div>' +
              '<span>+</span>' +
              '<div class="lora-box bmat"><span>B</span><span id="m5LoraB">d×6</span></div>' +
              '<span>·</span>' +
              '<div class="lora-box amat"><span>A</span><span id="m5LoraA">6×d</span></div>' +
            '</div>' +
            '<div style="font-size:12px; color:var(--text-secondary); margin-top:8px; text-align:center;" id="m5LoraNote"></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    const presets = [
      { id: 'brain_clean', label: '颅脑 MRI（干净压缩）', img: 'brain', noisy: false, k: 6 },
      { id: 'brain_noisy', label: '颅脑 MRI + 噪声（低秩去噪）', img: 'brain', noisy: true, k: 7 },
      { id: 'lung_clean', label: '胸部 CT（肺结节压缩）', img: 'lung', noisy: false, k: 8 },
      { id: 'lung_noisy', label: '胸部 CT + 噪声（去噪对比）', img: 'lung', noisy: true, k: 7 }
    ];

    function renderMatrixCanvas(canvas, mat, mode) {
      const N = mat.length;
      const S = 180;
      const ctx = setupHiDPI(canvas, S, S);
      const cell = S / N;
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const v = mat[r][c];
          if (mode === 'error') {
            // Amplified heatmap for visibility
            const e = Math.min(1, Math.abs(v) * 4.2);
            const R = Math.round(28 + e * 222);
            const G = Math.round(24 + (1 - Math.abs(e - 0.5) * 2) * 95 * e);
            const B = Math.round(42 + (1 - e) * 60);
            ctx.fillStyle = 'rgb(' + R + ',' + G + ',' + B + ')';
          } else {
            const lum = Math.round(Math.max(0, Math.min(1, v)) * 255);
            ctx.fillStyle = 'rgb(' + Math.round(lum * 0.94) + ',' + Math.round(lum * 0.97) + ',' + lum + ')';
          }
          ctx.fillRect(c * cell, r * cell, Math.ceil(cell), Math.ceil(cell));
        }
      }
    }

    function drawSpectrum(svdRes) {
      const canvas = container.querySelector('#m5SpecCanvas');
      const W = 540, H = 260;
      const ctx = setupHiDPI(canvas, W, H);
      const colors = getThemeColors();
      ctx.fillStyle = colors.bgCanvas;
      ctx.fillRect(0, 0, W, H);

      const pad = { l: 44, r: 44, t: 24, b: 36 };
      const pw = W - pad.l - pad.r;
      const ph = H - pad.t - pad.b;

      // Grid lines
      ctx.strokeStyle = colors.grid;
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = pad.t + ph * (i / 4);
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
      }

      const S = svdRes.S;
      const sMax = S[0] || 1;
      const barW = pw / S.length;

      // Bars for singular values
      for (let i = 0; i < S.length; i++) {
        const h = (S[i] / sMax) * ph;
        const x = pad.l + i * barW + 1.5;
        const y = pad.t + ph - h;
        ctx.fillStyle = i < state.rankK ? colors.accent : colors.grid;
        ctx.fillRect(x, y, Math.max(2, barW - 3), h);
      }

      // Cumulative energy line
      ctx.strokeStyle = colors.emerald;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < S.length; i++) {
        const x = pad.l + (i + 0.5) * barW;
        const y = pad.t + ph * (1 - svdRes.cumulativeEnergy[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Current k vertical marker
      const kx = pad.l + (state.rankK - 0.5) * barW;
      ctx.strokeStyle = colors.crimson;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(kx, pad.t); ctx.lineTo(kx, pad.t + ph); ctx.stroke();
      ctx.setLineDash([]);

      // Highlight dot on energy curve
      const ky = pad.t + ph * (1 - svdRes.cumulativeEnergy[state.rankK - 1]);
      ctx.beginPath(); ctx.arc(kx, ky, 5, 0, Math.PI * 2);
      ctx.fillStyle = colors.emerald; ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();

      // Axis labels
      ctx.fillStyle = colors.muted;
      ctx.font = '600 11px monospace';
      ctx.fillText('σ', 12, pad.t + 8);
      ctx.fillText('100%', W - pad.r + 4, pad.t + 6);
      ctx.fillText('50%', W - pad.r + 4, pad.t + ph * 0.5 + 4);
      ctx.fillText('0%', W - pad.r + 4, pad.t + ph + 4);
      ctx.fillText('k = 1', pad.l, H - 12);
      ctx.fillText('k = 16', pad.l + pw * 0.48, H - 12);
      ctx.fillText('k = 32', W - pad.r - 36, H - 12);
    }

    function renderPresets() {
      const curId = state.imageType + '_' + (state.noisy ? 'noisy' : 'clean');
      container.querySelector('#m5Presets').innerHTML = presets.map(function (p) {
        return '<button type="button" class="preset-chip ' + (curId === p.id ? 'active' : '') +
          '" data-m5-preset="' + p.id + '">' + p.label + '</button>';
      }).join('');
    }

    function draw() {
      const pack = getImageAndSVD();
      const recon = M.svdReconstruct(pack.svd, state.rankK);
      const errMat = M.matSub(pack.input, recon);

      renderMatrixCanvas(container.querySelector('#m5OrigCanvas'), pack.input, 'gray');
      renderMatrixCanvas(container.querySelector('#m5ReconCanvas'), recon, 'gray');
      renderMatrixCanvas(container.querySelector('#m5ErrCanvas'), errMat, 'error');
      drawSpectrum(pack.svd);

      const energyPct = pack.svd.cumulativeEnergy[state.rankK - 1] * 100;
      const storedNums = state.rankK * (32 + 32 + 1);
      const compPct = (storedNums / 1024) * 100;
      const maxErrInput = M.maxAbsError(pack.input, recon);
      const relFrob = M.frobeniusNorm(errMat) / Math.max(1e-9, M.frobeniusNorm(pack.input)) * 100;

      container.querySelector('#m5OrigTitle').textContent =
        (state.imageType === 'brain' ? '颅脑 MRI' : '胸部 CT') + (state.noisy ? '（含噪输入）' : '（原图 32×32）');
      container.querySelector('#m5ReconTitle').textContent = '秩 k = ' + state.rankK + ' 重建图 Aₖ';
      container.querySelector('#m5SpecNote').textContent =
        'σ₁ = ' + fmt(pack.svd.S[0], 2) + ', σₖ = ' + fmt(pack.svd.S[state.rankK - 1], 3);

      container.querySelector('#m5EnergyVal').textContent = fmt(energyPct, 1) + '%';
      container.querySelector('#m5CompVal').textContent = fmt(compPct, 1) + '% (' + storedNums + '/1024)';
      container.querySelector('#m5MaxErrVal').textContent = state.rankK === 32 ? fmtSci(maxErrInput) : fmt(maxErrInput, 4);

      const st = container.querySelector('#m5Status');
      if (state.noisy) {
        const cleanRmseInput = M.frobeniusNorm(M.matSub(pack.input, pack.clean)) / 32;
        const cleanRmseRecon = M.frobeniusNorm(M.matSub(recon, pack.clean)) / 32;
        // Find true numerical optimal denoising rank k* for this slice
        if (!pack.bestDenoiseK) {
          let bestK = 1, bestVal = Infinity;
          for (let rk = 1; rk <= 32; rk++) {
            const rkMat = M.svdReconstruct(pack.svd, rk);
            const rkErr = M.frobeniusNorm(M.matSub(rkMat, pack.clean)) / 32;
            if (rkErr < bestVal) { bestVal = rkErr; bestK = rk; }
          }
          pack.bestDenoiseK = bestK;
          pack.bestDenoiseRmse = bestVal;
        }
        container.querySelector('#m5ExtraLabel').textContent = '对干净真值 RMSE';
        container.querySelector('#m5ExtraVal').textContent = fmt(cleanRmseRecon, 4);
        if (cleanRmseRecon < cleanRmseInput * 0.99 && Math.abs(state.rankK - pack.bestDenoiseK) <= 4) {
          st.className = 'status-banner ok';
          st.textContent = '低秩去噪生效！含噪原图 RMSE = ' + fmt(cleanRmseInput, 3) +
            ' → 秩 k=' + state.rankK + ' 降至 ' + fmt(cleanRmseRecon, 3) +
            '（滤掉尾部噪声奇异值，最佳去噪谷点 k* = ' + pack.bestDenoiseK + '）！';
        } else if (state.rankK > pack.bestDenoiseK + 4) {
          st.className = 'status-banner warn';
          st.textContent = '过拟合噪声：k = ' + state.rankK + ' 偏大，尾部高频随机噪声被重新还原（RMSE = ' +
            fmt(cleanRmseRecon, 3) + '）。试试回调至 k ≈ ' + pack.bestDenoiseK + ' 附近！';
        } else {
          st.className = 'status-banner info';
          st.textContent = '欠拟合：k = ' + state.rankK + ' 过小，部分解剖边缘丢失，继续调高 k 接近 ' +
            pack.bestDenoiseK + ' 观察最佳去噪谷点。';
        }
      } else {
        container.querySelector('#m5ExtraLabel').textContent = '相对 Frobenius 误差';
        container.querySelector('#m5ExtraVal').textContent = fmt(relFrob, 2) + '%';
        if (state.rankK === 32) {
          st.className = 'status-banner ok';
          st.textContent = '满秩无损重建（k = 32）：最大逐像素误差 = ' + fmtSci(maxErrInput) + ' (< 10⁻⁶)，100% 恢复原矩阵！';
        } else {
          st.className = 'status-banner info';
          st.textContent = '保留前 ' + state.rankK + ' 个奇异值即可捕获 ' + fmt(energyPct, 1) +
            '% 图像能量，解剖主体与病灶清晰可辨。';
        }
      }

      // LoRA update
      container.querySelector('#m5LoraB').textContent = 'd×' + state.rankK;
      container.querySelector('#m5LoraA').textContent = state.rankK + '×d';
      const loraPct = (2 * state.rankK / 4096) * 100;
      container.querySelector('#m5LoraNote').textContent =
        '若大模型权重为 4096×4096、LoRA 秩 r = ' + state.rankK +
        '，可训练参数仅占全微调的 ' + fmt(loraPct, 2) + '%！';
    }

    function syncAll() {
      container.querySelector('#m5_k').value = state.rankK;
      container.querySelector('#m5_k_val').textContent = String(state.rankK);
      container.querySelector('#m5NoiseToggle').checked = state.noisy;
      renderPresets();
      draw();
      onSave(Object.assign({}, state));
    }

    container.querySelector('#m5Presets').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-m5-preset]');
      if (!btn) return;
      const p = presets.find(function (x) { return x.id === btn.dataset.m5Preset; });
      if (!p) return;
      state.imageType = p.img;
      state.noisy = p.noisy;
      state.rankK = p.k;
      syncAll();
    });

    container.querySelector('#m5_k').addEventListener('input', function (e) {
      state.rankK = parseInt(e.target.value, 10);
      syncAll();
    });

    container.querySelector('#m5NoiseToggle').addEventListener('change', function (e) {
      state.noisy = e.target.checked;
      syncAll();
    });

    syncAll();
    return { redraw: draw };
  }

  /* ========================================================================
     M6 LAB: Clinical Self-Attention Heatmap & Custom Query Softmax
     ======================================================================== */
  function mountM6(container, savedParams, onSave) {
    const attMeta = Data.attentionData;
    const p0 = attMeta.queryPresets[0];
    const defaults = {
      q: p0.q.slice(),
      temperature: p0.temperature,
      activePreset: p0.id,
      selectedRow: 0
    };
    const state = {
      q: (savedParams && Array.isArray(savedParams.q) && savedParams.q.length === 4)
        ? savedParams.q.slice()
        : defaults.q,
      temperature: (savedParams && typeof savedParams.temperature === 'number')
        ? savedParams.temperature
        : defaults.temperature,
      activePreset: (savedParams && savedParams.activePreset) || defaults.activePreset,
      selectedRow: (savedParams && typeof savedParams.selectedRow === 'number')
        ? savedParams.selectedRow
        : 0
    };

    container.innerHTML =
      '<div class="preset-bar" id="m6Presets"></div>' +
      '<div class="lab-grid">' +
        '<div class="lab-canvas-stage">' +
          '<div class="lab-canvas-wrap"><canvas class="lab-canvas" id="m6Canvas"></canvas></div>' +
          '<div class="canvas-caption">' +
            '<span>6×6 自注意力权重热力图 Softmax(QKᵀ / √dₖ / τ)，点击任意行聚焦查看</span>' +
            '<span class="tabular" id="m6RowSumBadge">每行和 = 1.000</span>' +
          '</div>' +
        '</div>' +
        '<div class="lab-panel">' +
          '<div>' +
            '<div class="panel-block-title">调节自定义查询向量 Q 与温度 τ</div>' +
            sliderRow('m6_q0', attMeta.dimNames[0], 0, 1, 0.05, state.q[0]) +
            sliderRow('m6_q1', attMeta.dimNames[1], 0, 1, 0.05, state.q[1]) +
            sliderRow('m6_q2', attMeta.dimNames[2], 0, 1, 0.05, state.q[2]) +
            sliderRow('m6_q3', attMeta.dimNames[3], 0, 1, 0.05, state.q[3]) +
            sliderRow('m6_tau', '温度系数 τ（越小越聚焦，越大越均匀）', 0.15, 2.5, 0.05, state.temperature) +
          '</div>' +
          '<div>' +
            '<div class="panel-block-title">自定义 Q 对 6 个医学词元的注意力权重（Σ=1）</div>' +
            '<div class="att-bars" id="m6TokenBars"></div>' +
          '</div>' +
          '<div>' +
            '<div class="panel-block-title">加权输出 Attention(Q, K, V) = W · V（诊断倾向）</div>' +
            '<div class="att-bars" id="m6OutputBars"></div>' +
          '</div>' +
          '<div class="status-banner info" id="m6Status"></div>' +
        '</div>' +
      '</div>';

    const canvas = container.querySelector('#m6Canvas');
    const W = 540, H = 370;
    const padL = 112, padT = 64, gridSize = 276;
    const tokens = attMeta.tokens;
    const Kmat = tokens.map(function (t) { return t.k; });
    const Qmat = tokens.map(function (t) { return t.q; });
    const Vmat = tokens.map(function (t) { return t.v; });

    function renderPresets() {
      container.querySelector('#m6Presets').innerHTML = attMeta.queryPresets.map(function (p) {
        return '<button type="button" class="preset-chip ' + (state.activePreset === p.id ? 'active' : '') +
          '" data-m6-preset="' + p.id + '">' + p.name + '</button>';
      }).join('');
    }

    function draw() {
      const fullAtt = M.selfAttention(Qmat, Kmat, Vmat, state.temperature);
      const customAtt = M.selfAttention([state.q], Kmat, Vmat, state.temperature);
      const cw = customAtt.weights[0];
      const cout = customAtt.output[0];

      const ctx = setupHiDPI(canvas, W, H);
      const colors = getThemeColors();
      ctx.fillStyle = colors.bgCanvas;
      ctx.fillRect(0, 0, W, H);

      const cell = gridSize / 6;

      // Column headers
      ctx.font = '600 11.5px sans-serif';
      ctx.fillStyle = colors.text;
      tokens.forEach(function (t, j) {
        ctx.save();
        ctx.translate(padL + (j + 0.5) * cell, padT - 10);
        ctx.rotate(-0.36);
        ctx.fillText(t.text, -16, 0);
        ctx.restore();
      });

      // Row headers + heatmap cells
      tokens.forEach(function (t, i) {
        const y = padT + i * cell;
        const isSel = i === state.selectedRow;
        ctx.fillStyle = isSel ? colors.accent : colors.text;
        ctx.font = (isSel ? '700' : '600') + ' 12px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(t.text, padL - 10, y + cell / 2 + 4);
        ctx.textAlign = 'left';

        let rowSum = 0;
        for (let j = 0; j < 6; j++) {
          const w = fullAtt.weights[i][j];
          rowSum += w;
          const x = padL + j * cell;
          // Crisp indigo intensity mapping
          ctx.fillStyle = 'rgba(52, 72, 197, ' + (0.06 + Math.min(1, w * 1.45) * 0.86).toFixed(3) + ')';
          ctx.fillRect(x + 1.5, y + 1.5, cell - 3, cell - 3);
          if (isSel) {
            ctx.strokeStyle = colors.accent;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(x + 1.5, y + 1.5, cell - 3, cell - 3);
          }
          ctx.fillStyle = w > 0.32 ? '#ffffff' : colors.text;
          ctx.font = '700 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(w.toFixed(2), x + cell / 2, y + cell / 2 + 4);
        }
        ctx.textAlign = 'left';
        ctx.fillStyle = colors.muted;
        ctx.font = '600 10.5px monospace';
        ctx.fillText('Σ=' + rowSum.toFixed(2), padL + gridSize + 8, y + cell / 2 + 4);
      });

      // Row inspection footnote
      const selW = fullAtt.weights[state.selectedRow];
      let maxIdx = 0;
      for (let j = 1; j < 6; j++) if (selW[j] > selW[maxIdx]) maxIdx = j;
      ctx.fillStyle = colors.muted;
      ctx.font = '600 12px sans-serif';
      ctx.fillText(
        '聚焦词元「' + tokens[state.selectedRow].text + '」最关注 → 「' +
        tokens[maxIdx].text + '」(' + (selW[maxIdx] * 100).toFixed(1) + '%)',
        16, H - 12
      );

      // Update right-panel bars for Custom Query Q
      const customSum = cw.reduce(function (a, b) { return a + b; }, 0);
      container.querySelector('#m6RowSumBadge').textContent = '自定义行和 = ' + customSum.toFixed(4);

      container.querySelector('#m6TokenBars').innerHTML = tokens.map(function (t, j) {
        const pct = (cw[j] * 100).toFixed(1);
        const cls = t.group === 'cardio' ? 'att-bar-fill cardio' : 'att-bar-fill resp';
        return '<div class="att-bar-row">' +
          '<span style="font-weight:600;">' + t.text + '</span>' +
          '<div class="att-bar-track"><div class="' + cls + '" style="width:' + pct + '%;"></div></div>' +
          '<span class="tabular" style="text-align:right; font-family:var(--font-mono);">' + pct + '%</span>' +
        '</div>';
      }).join('');

      container.querySelector('#m6OutputBars').innerHTML = attMeta.valueDimNames.map(function (name, dIdx) {
        const pct = Math.max(0, Math.min(100, cout[dIdx] * 100)).toFixed(1);
        return '<div class="att-bar-row">' +
          '<span style="font-size:12px; font-weight:600;">' + name + '</span>' +
          '<div class="att-bar-track"><div class="att-bar-fill" style="width:' + pct + '%;"></div></div>' +
          '<span class="tabular" style="text-align:right; font-family:var(--font-mono);">' + fmt(cout[dIdx], 2) + '</span>' +
        '</div>';
      }).join('');

      // Diagnosis summary banner
      const topTokenIdx = cw.indexOf(Math.max.apply(null, cw));
      const st = container.querySelector('#m6Status');
      if (state.temperature > 1.4) {
        st.className = 'status-banner warn';
        st.textContent = '高温平滑状态（τ = ' + fmt(state.temperature, 2) + '）：Softmax 分布趋近均匀（各约 16.7%），心肺两类症状混杂，诊断焦点模糊。';
      } else {
        st.className = 'status-banner ok';
        st.textContent = '当前 Query 最强命中「' + tokens[topTokenIdx].text + '」（权重 ' + (cw[topTokenIdx] * 100).toFixed(1) +
          '%），加权输出指向：' + (cout[0] >= cout[1] ? '急性冠脉综合征(ACS) 优先' : '肺部感染/肺炎 优先') + '。';
      }
    }

    function syncAll() {
      for (let i = 0; i < 4; i++) {
        container.querySelector('#m6_q' + i).value = state.q[i];
        container.querySelector('#m6_q' + i + '_val').textContent = fmt(state.q[i], 2);
      }
      container.querySelector('#m6_tau').value = state.temperature;
      container.querySelector('#m6_tau_val').textContent = fmt(state.temperature, 2);
      renderPresets();
      draw();
      onSave({
        q: state.q.slice(),
        temperature: state.temperature,
        activePreset: state.activePreset,
        selectedRow: state.selectedRow
      });
    }

    container.querySelector('#m6Presets').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-m6-preset]');
      if (!btn) return;
      const p = attMeta.queryPresets.find(function (x) { return x.id === btn.dataset.m6Preset; });
      if (!p) return;
      state.q = p.q.slice();
      state.temperature = p.temperature;
      state.activePreset = p.id;
      syncAll();
    });

    for (let i = 0; i < 4; i++) {
      (function (idx) {
        container.querySelector('#m6_q' + idx).addEventListener('input', function (e) {
          state.q[idx] = parseFloat(e.target.value);
          state.activePreset = 'custom';
          syncAll();
        });
      })(i);
    }

    container.querySelector('#m6_tau').addEventListener('input', function (e) {
      state.temperature = parseFloat(e.target.value);
      state.activePreset = 'custom';
      syncAll();
    });

    canvas.addEventListener('pointerdown', function (e) {
      const pt = getPointerLogical(canvas, e, W, H);
      if (pt.y >= padT && pt.y <= padT + gridSize) {
        const row = Math.floor((pt.y - padT) / (gridSize / 6));
        if (row >= 0 && row < 6) {
          state.selectedRow = row;
          syncAll();
        }
      }
    });

    syncAll();
    return { redraw: draw };
  }

  /* ---------- Helper HTML for Sliders ---------- */
  function sliderRow(id, label, min, max, step, val) {
    return '<div class="control-row">' +
      '<div class="control-label-line">' +
        '<label for="' + id + '">' + label + '</label>' +
        '<span class="control-val" id="' + id + '_val">' + fmt(val, step < 1 ? 2 : 0) + '</span>' +
      '</div>' +
      '<input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '">' +
    '</div>';
  }

  const Labs = {
    mount: function (moduleId, container, savedParams, onSave) {
      switch (moduleId) {
        case 'm1': return mountM1(container, savedParams, onSave);
        case 'm2': return mountM2(container, savedParams, onSave);
        case 'm3': return mountM3(container, savedParams, onSave);
        case 'm4': return mountM4(container, savedParams, onSave);
        case 'm5': return mountM5(container, savedParams, onSave);
        case 'm6': return mountM6(container, savedParams, onSave);
        default: return null;
      }
    }
  };

  global.LinAlgMedAI = global.LinAlgMedAI || {};
  global.LinAlgMedAI.Labs = Labs;
})(typeof window !== 'undefined' ? window : globalThis);
