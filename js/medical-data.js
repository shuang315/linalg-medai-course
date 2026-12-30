/* ==========================================================================
   LinAlg × MedAI — Built-in Synthetic Medical Imaging & Clinical NLP Data
   100% deterministic, zero external assets
   ========================================================================== */
(function (global) {
  'use strict';

  function clamp01(v) {
    return v < 0 ? 0 : (v > 1 ? 1 : v);
  }

  function gaussian2D(x, y, cx, cy, rx, ry, theta) {
    const dx = x - cx;
    const dy = y - cy;
    const c = Math.cos(theta || 0);
    const s = Math.sin(theta || 0);
    const xr = (dx * c + dy * s) / rx;
    const yr = (-dx * s + dy * c) / ry;
    return Math.exp(-0.5 * (xr * xr + yr * yr));
  }

  function ellipseDist(x, y, cx, cy, rx, ry, theta) {
    const dx = x - cx;
    const dy = y - cy;
    const c = Math.cos(theta || 0);
    const s = Math.sin(theta || 0);
    const xr = (dx * c + dy * s) / rx;
    const yr = (-dx * s + dy * c) / ry;
    return Math.sqrt(xr * xr + yr * yr);
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp01((x - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  }

  /**
   * Generate a recognizable axial Brain MRI phantom (N x N, values in [0, 1])
   * Features: cranial bone halo, brain parenchyma, longitudinal fissure,
   * butterfly lateral ventricles, thalamus, and a bright right-frontal lesion
   * so spatial orientation & SVD low-rank fidelity are unmistakable.
   */
  function generateBrainPhantom(size) {
    const N = size || 32;
    const M = new Array(N);
    for (let r = 0; r < N; r++) {
      const row = new Array(N);
      // Normalized coords in [-1, 1], y pointing down in image space
      const y = (r + 0.5) / N * 2 - 1;
      for (let c = 0; c < N; c++) {
        const x = (c + 0.5) / N * 2 - 1;

        const dHead = ellipseDist(x, y, 0, 0.02, 0.74, 0.88, 0);
        let v = 0.02; // dark background

        // Outer skull bone ring
        if (dHead < 1.04) {
          const outerEdge = 1 - smoothstep(0.95, 1.04, dHead);
          const innerSkull = smoothstep(0.83, 0.90, dHead);
          const skullBand = outerEdge * innerSkull;
          v += 0.86 * skullBand;

          // Brain parenchyma inside CSF rim
          const dBrain = ellipseDist(x, y, 0, 0.02, 0.64, 0.77, 0);
          if (dBrain < 1.0) {
            const brainMask = 1 - smoothstep(0.92, 1.0, dBrain);
            // White/gray matter contrast + subtle cortical gyri wave
            const gyri = 0.06 * Math.sin(x * 11.5) * Math.cos(y * 10.5) * smoothstep(0.45, 0.9, dBrain);
            const whiteMatter = 0.14 * (1 - smoothstep(0.25, 0.78, dBrain));
            let tissue = 0.44 + whiteMatter + gyri;

            // Central longitudinal fissure (subtle dark line along x=0)
            const fissure = Math.exp(-Math.pow(x / 0.035, 2)) * (Math.abs(y) > 0.24 ? 0.24 : 0.10);
            tissue -= fissure;

            // Lateral ventricles (paired butterfly-shaped dark CSF cavities)
            const ventL = 1 - smoothstep(0.7, 1.05, ellipseDist(x, y, -0.15, -0.02, 0.11, 0.26, -0.22));
            const ventR = 1 - smoothstep(0.7, 1.05, ellipseDist(x, y, 0.15, -0.02, 0.11, 0.26, 0.22));
            tissue -= 0.38 * Math.max(ventL, ventR);

            // Deep gray nuclei (thalamus / basal ganglia)
            const nucL = gaussian2D(x, y, -0.24, 0.10, 0.11, 0.15, 0.15);
            const nucR = gaussian2D(x, y, 0.24, 0.10, 0.11, 0.15, -0.15);
            tissue += 0.12 * (nucL + nucR);

            // Asymmetric hyperintense lesion in right-anterior quadrant (viewer's right-top)
            const lesion = gaussian2D(x, y, 0.30, -0.34, 0.12, 0.11, 0.3);
            tissue += 0.48 * lesion;

            v = Math.max(v, clamp01(tissue) * brainMask);
          }
        }
        row[c] = clamp01(v);
      }
      M[r] = row;
    }
    return M;
  }

  /**
   * Generate a recognizable axial Chest/Lung CT phantom (N x N, values in [0, 1])
   * Features: chest wall, sternum, vertebral spine, two dark lung fields,
   * left-shifted cardiac mediastinum, vascular markings, and a bright right pulmonary nodule.
   */
  function generateLungPhantom(size) {
    const N = size || 32;
    const M = new Array(N);
    for (let r = 0; r < N; r++) {
      const row = new Array(N);
      const y = (r + 0.5) / N * 2 - 1;
      for (let c = 0; c < N; c++) {
        const x = (c + 0.5) / N * 2 - 1;
        let v = 0.02;

        // Thoracic torso boundary
        const dTorso = ellipseDist(x, y, 0, 0.04, 0.88, 0.72, 0);
        if (dTorso < 1.03) {
          const torsoMask = 1 - smoothstep(0.94, 1.03, dTorso);
          let tissue = 0.48; // soft tissue chest wall

          // Rib-like bright rim along lateral chest wall
          const ribRing = smoothstep(0.80, 0.88, dTorso) * (1 - smoothstep(0.90, 0.96, dTorso));
          tissue += 0.28 * ribRing * (0.65 + 0.35 * Math.cos(Math.atan2(y, x) * 8));

          // Left & right aerated lung fields (dark air ~ 0.09)
          const dLungL = ellipseDist(x, y, -0.37, 0.03, 0.33, 0.47, 0.14);
          const dLungR = ellipseDist(x, y, 0.37, 0.03, 0.33, 0.47, -0.14);
          const lungLMask = 1 - smoothstep(0.84, 1.02, dLungL);
          const lungRMask = 1 - smoothstep(0.84, 1.02, dLungR);
          const lungMask = Math.max(lungLMask, lungRMask);

          // Vascular/bronchial hilar markings inside lungs
          const hilumL = gaussian2D(x, y, -0.20, 0.05, 0.12, 0.15, 0.4) * 0.22;
          const hilumR = gaussian2D(x, y, 0.20, 0.05, 0.12, 0.15, -0.4) * 0.22;
          const lungInterior = 0.09 + hilumL + hilumR;
          tissue = tissue * (1 - lungMask) + lungInterior * lungMask;

          // Heart / mediastinum (shifted slightly to anatomical left = viewer's right-front)
          const heart = 1 - smoothstep(0.80, 1.02, ellipseDist(x, y, 0.12, -0.12, 0.24, 0.28, -0.35));
          tissue = Math.max(tissue, 0.62 * heart);

          // Spine / vertebral body (bright posterior bone)
          const spine = 1 - smoothstep(0.70, 1.0, ellipseDist(x, y, 0, 0.44, 0.15, 0.14, 0));
          const canal = 1 - smoothstep(0.5, 1.0, ellipseDist(x, y, 0, 0.49, 0.06, 0.06, 0));
          tissue = Math.max(tissue, 0.92 * spine - 0.38 * canal);

          // Sternum (bright anterior bone)
          const sternum = gaussian2D(x, y, 0, -0.58, 0.11, 0.055, 0);
          tissue = Math.max(tissue, 0.85 * sternum);

          // Focal pulmonary nodule in viewer's left lung (anatomical right lung)
          const nodule = gaussian2D(x, y, -0.44, -0.14, 0.09, 0.09, 0);
          tissue += 0.68 * nodule;

          v = clamp01(tissue) * torsoMask;
        }
        row[c] = clamp01(v);
      }
      M[r] = row;
    }
    return M;
  }

  /**
   * Deterministic Box-Muller Gaussian noise for reproducible SVD denoising experiments
   */
  function addDeterministicNoise(matrix, sigma, seed) {
    let s = (seed || 20270315) >>> 0;
    function rand() {
      s = (1664525 * s + 1013904223) >>> 0;
      return (s + 0.5) / 4294967296;
    }
    const m = matrix.length;
    const n = matrix[0].length;
    const out = new Array(m);
    for (let i = 0; i < m; i++) {
      const row = new Array(n);
      for (let j = 0; j < n; j++) {
        const u1 = Math.max(1e-7, rand());
        const u2 = rand();
        const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        row[j] = clamp01(matrix[i][j] + z * sigma);
      }
      out[i] = row;
    }
    return out;
  }

  /* ---------- M2: CT Ray Projection Presets (2x2 & 3x3 Voxels) ---------- */

  const ctScenarios = {
    wellConditioned: {
      id: 'wellConditioned',
      name: '良态正交/斜交投影（唯一重建）',
      size: 2,
      description: '4 条独立角度的 X 射线穿过 2×2 体素网格，系数矩阵可逆、条件数低，能够精确反演每个体素的衰减系数。',
      trueVoxels: [0.85, 0.25, 0.35, 0.65], // [x1(骨/病灶), x2(肺空气), x3(软组织), x4(心肌)]
      labels: ['体素 x₁ (高密度灶)', '体素 x₂ (肺组织)', '体素 x₃ (软组织)', '体素 x₄ (心肌)'],
      A: [
        [1.0, 1.0, 0.0, 0.0], // 上行水平射线
        [0.0, 0.0, 1.0, 1.0], // 下行水平射线
        [1.0, 0.0, 1.0, 0.0], // 左列垂直射线
        [1.0, 0.0, 0.0, 1.0]  // 主对角斜射线
      ],
      rayNames: ['射线 1（上行 0°）', '射线 2（下行 0°）', '射线 3（左列 90°）', '射线 4（斜穿 45°）']
    },
    nearSingular: {
      id: 'nearSingular',
      name: '角度过于接近（病态/近奇异）',
      size: 2,
      description: '第 4 条射线角度只偏转了极小角度，导致方程近似线性相关（det 接近 0，条件数飙升）；极微小的探测器噪声就会让重建值爆炸。',
      trueVoxels: [0.85, 0.25, 0.35, 0.65],
      labels: ['体素 x₁ (高密度灶)', '体素 x₂ (肺组织)', '体素 x₃ (软组织)', '体素 x₄ (心肌)'],
      A: [
        [1.0, 1.0, 0.0, 0.0],
        [0.0, 0.0, 1.0, 1.0],
        [1.0, 0.0, 1.0, 0.0],
        [0.98, 0.02, 1.0, 0.02] // 几乎等于射线 3
      ],
      rayNames: ['射线 1（上行 0°）', '射线 2（下行 0°）', '射线 3（左列 90°）', '射线 4（91° 近平行）']
    },
    degenerate: {
      id: 'degenerate',
      name: '缺少斜角扫描（奇异/欠定不可重建）',
      size: 2,
      description: '只有 2 条水平射线 + 2 条垂直射线：行和之和 = 列和之和，方程存在线性相关（秩 = 3 < 4，det = 0），有无穷多组体素分布产生完全相同的投影！',
      trueVoxels: [0.85, 0.25, 0.35, 0.65],
      labels: ['体素 x₁ (高密度灶)', '体素 x₂ (肺组织)', '体素 x₃ (软组织)', '体素 x₄ (心肌)'],
      A: [
        [1.0, 1.0, 0.0, 0.0], // R1
        [0.0, 0.0, 1.0, 1.0], // R2
        [1.0, 0.0, 1.0, 0.0], // C1
        [0.0, 1.0, 0.0, 1.0]  // C2 = R1 + R2 - C1 (线性相关！)
      ],
      rayNames: ['射线 1（上行 0°）', '射线 2（下行 0°）', '射线 3（左列 90°）', '射线 4（右列 90°）']
    }
  };

  /* ---------- M3: Physiological Datasets for Least Squares ---------- */

  const regressionDatasets = {
    hrBp: {
      id: 'hrBp',
      name: '心率 vs 收缩压（门诊随访）',
      xLabel: '静息心率 (次/分)',
      yLabel: '收缩压 (mmHg)',
      xRange: [55, 115],
      yRange: [95, 165],
      points: [
        { x: 62, y: 112 },
        { x: 68, y: 118 },
        { x: 74, y: 121 },
        { x: 78, y: 128 },
        { x: 84, y: 132 },
        { x: 90, y: 136 },
        { x: 96, y: 145 },
        { x: 104, y: 151 }
      ]
    },
    troponin: {
      id: 'troponin',
      name: '肌钙蛋白浓度 vs 荧光信号（含异常点）',
      xLabel: '标准品浓度 (ng/mL)',
      yLabel: '荧光读数 (a.u.)',
      xRange: [55, 115],
      yRange: [95, 165],
      points: [
        { x: 60, y: 106 },
        { x: 67, y: 114 },
        { x: 73, y: 120 },
        { x: 80, y: 126 },
        { x: 86, y: 134 },
        { x: 93, y: 139 },
        { x: 100, y: 158 }, // 明显离群噪声点
        { x: 108, y: 152 }
      ]
    },
    denoising: {
      id: 'denoising',
      name: '心电基线漂移线性投影去噪',
      xLabel: '采样时刻 t (ms)',
      yLabel: '传感器电位 (μV)',
      xRange: [55, 115],
      yRange: [95, 165],
      points: [
        { x: 60, y: 124 },
        { x: 66, y: 119 },
        { x: 72, y: 131 },
        { x: 79, y: 125 },
        { x: 85, y: 136 },
        { x: 92, y: 130 },
        { x: 99, y: 142 },
        { x: 107, y: 138 }
      ]
    }
  };

  /* ---------- M6: Clinical Tokens & Semantic Vectors (Self-Attention) ---------- */

  const attentionData = {
    dimNames: ['心血管特征', '呼吸/肺部特征', '急性危重度', '客观检查/影像'],
    valueDimNames: ['急性冠脉综合征(ACS)', '肺部感染/肺炎', '急诊优先度'],
    tokens: [
      {
        id: 'chest_pain',
        text: '胸痛',
        group: 'cardio',
        // [心血管, 呼吸, 急性, 客观检查]
        k: [0.92, 0.22, 0.85, 0.10],
        q: [0.95, 0.18, 0.80, 0.15],
        // [ACS倾向, 肺炎倾向, 急诊优先度]
        v: [0.90, 0.18, 0.88]
      },
      {
        id: 'st_elev',
        text: 'ST段抬高',
        group: 'cardio',
        k: [0.96, 0.05, 0.94, 0.92],
        q: [0.94, 0.06, 0.90, 0.88],
        v: [0.98, 0.04, 0.98]
      },
      {
        id: 'cardiac_enz',
        text: '心肌酶',
        group: 'cardio',
        k: [0.88, 0.06, 0.72, 0.96],
        q: [0.90, 0.08, 0.70, 0.92],
        v: [0.92, 0.05, 0.82]
      },
      {
        id: 'fever',
        text: '发热',
        group: 'resp',
        k: [0.12, 0.82, 0.55, 0.40],
        q: [0.14, 0.84, 0.52, 0.36],
        v: [0.12, 0.85, 0.46]
      },
      {
        id: 'dry_cough',
        text: '干咳',
        group: 'resp',
        k: [0.08, 0.92, 0.38, 0.12],
        q: [0.10, 0.94, 0.35, 0.15],
        v: [0.08, 0.92, 0.34]
      },
      {
        id: 'ggo',
        text: '肺部磨玻璃影',
        group: 'resp',
        k: [0.06, 0.95, 0.62, 0.96],
        q: [0.08, 0.92, 0.60, 0.94],
        v: [0.06, 0.97, 0.68]
      }
    ],
    queryPresets: [
      {
        id: 'cardio_emergency',
        name: '急诊心梗排查',
        desc: '高心血管权重 + 高危重度（如“突发压榨性胸痛伴大汗”）',
        q: [0.95, 0.10, 0.90, 0.65],
        temperature: 0.35
      },
      {
        id: 'resp_ct',
        name: '呼吸科影像检索',
        desc: '高肺部权重 + 高客观影像权重（如“持续干咳，查胸部 CT 征象”）',
        q: [0.08, 0.95, 0.55, 0.88],
        temperature: 0.35
      },
      {
        id: 'ambiguous_high_temp',
        name: '高温度 τ 平滑分散',
        desc: '混合主诉 + 高温度 τ=1.8，Softmax 趋近均匀分布，注意力失焦',
        q: [0.55, 0.55, 0.60, 0.40],
        temperature: 1.80
      }
    ]
  };

  const MedicalData = {
    brain64: generateBrainPhantom(64),
    lung64: generateLungPhantom(64),
    brain32: generateBrainPhantom(32),
    lung32: generateLungPhantom(32),
    generateBrainPhantom: generateBrainPhantom,
    generateLungPhantom: generateLungPhantom,
    addDeterministicNoise: addDeterministicNoise,
    ctScenarios: ctScenarios,
    regressionDatasets: regressionDatasets,
    attentionData: attentionData
  };

  global.LinAlgMedAI = global.LinAlgMedAI || {};
  global.LinAlgMedAI.MedicalData = MedicalData;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MedicalData;
  }
})(typeof window !== 'undefined' ? window : globalThis);
