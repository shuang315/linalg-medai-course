/* ==========================================================================
   LinAlg × MedAI — Real Numerical Linear Algebra Engine (Zero Dependencies)
   Compatible with file:// (<script defer>) and Node.js (CommonJS)
   ========================================================================== */
(function (global) {
  'use strict';

  const EPS = 1e-12;

  /* ---------- Basic Vector & Matrix Helpers ---------- */

  function matCreate(rows, cols, fill) {
    const val = fill === undefined ? 0 : fill;
    const M = new Array(rows);
    for (let i = 0; i < rows; i++) {
      const row = new Array(cols);
      for (let j = 0; j < cols; j++) row[j] = val;
      M[i] = row;
    }
    return M;
  }

  function matIdentity(n) {
    const I = matCreate(n, n, 0);
    for (let i = 0; i < n; i++) I[i][i] = 1;
    return I;
  }

  function matClone(A) {
    return A.map(function (row) { return row.slice(); });
  }

  function matShape(A) {
    return [A.length, A.length ? A[0].length : 0];
  }

  function matTranspose(A) {
    const m = A.length;
    const n = m ? A[0].length : 0;
    const T = matCreate(n, m, 0);
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        T[j][i] = A[i][j];
      }
    }
    return T;
  }

  function matAdd(A, B) {
    const m = A.length, n = A[0].length;
    const C = matCreate(m, n, 0);
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) C[i][j] = A[i][j] + B[i][j];
    }
    return C;
  }

  function matSub(A, B) {
    const m = A.length, n = A[0].length;
    const C = matCreate(m, n, 0);
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) C[i][j] = A[i][j] - B[i][j];
    }
    return C;
  }

  function matScale(A, s) {
    const m = A.length, n = A[0].length;
    const C = matCreate(m, n, 0);
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) C[i][j] = A[i][j] * s;
    }
    return C;
  }

  function matMul(A, B) {
    const m = A.length;
    const k = A[0].length;
    const n = B[0].length;
    if (B.length !== k) {
      throw new Error('Matrix dimension mismatch: ' + m + 'x' + k + ' * ' + B.length + 'x' + n);
    }
    const C = matCreate(m, n, 0);
    for (let i = 0; i < m; i++) {
      const Ai = A[i];
      const Ci = C[i];
      for (let p = 0; p < k; p++) {
        const aip = Ai[p];
        if (aip === 0) continue;
        const Bp = B[p];
        for (let j = 0; j < n; j++) {
          Ci[j] += aip * Bp[j];
        }
      }
    }
    return C;
  }

  function matVecMul(A, v) {
    const m = A.length;
    const n = A[0].length;
    if (v.length !== n) {
      throw new Error('Matrix-vector dimension mismatch: ' + m + 'x' + n + ' * ' + v.length);
    }
    const out = new Array(m);
    for (let i = 0; i < m; i++) {
      let sum = 0;
      const Ai = A[i];
      for (let j = 0; j < n; j++) sum += Ai[j] * v[j];
      out[i] = sum;
    }
    return out;
  }

  function matPow(A, k) {
    const n = A.length;
    if (k === 0) return matIdentity(n);
    let res = matIdentity(n);
    let base = matClone(A);
    let exp = Math.floor(k);
    while (exp > 0) {
      if (exp & 1) res = matMul(res, base);
      exp >>= 1;
      if (exp > 0) base = matMul(base, base);
    }
    return res;
  }

  function dot(u, v) {
    let s = 0;
    for (let i = 0; i < u.length; i++) s += u[i] * v[i];
    return s;
  }

  function vecNorm(v) {
    return Math.sqrt(dot(v, v));
  }

  function vecAdd(u, v) {
    return u.map(function (val, i) { return val + v[i]; });
  }

  function vecSub(u, v) {
    return u.map(function (val, i) { return val - v[i]; });
  }

  function vecScale(v, s) {
    return v.map(function (val) { return val * s; });
  }

  function vecNormalize(v) {
    const n = vecNorm(v);
    if (n < EPS) return v.map(function () { return 0; });
    return vecScale(v, 1 / n);
  }

  function cosineSimilarity(u, v) {
    const nu = vecNorm(u);
    const nv = vecNorm(v);
    if (nu < EPS || nv < EPS) return 0;
    return Math.max(-1, Math.min(1, dot(u, v) / (nu * nv)));
  }

  function frobeniusNorm(A) {
    let sum = 0;
    for (let i = 0; i < A.length; i++) {
      const row = A[i];
      for (let j = 0; j < row.length; j++) sum += row[j] * row[j];
    }
    return Math.sqrt(sum);
  }

  function maxAbsError(A, B) {
    let maxE = 0;
    for (let i = 0; i < A.length; i++) {
      for (let j = 0; j < A[0].length; j++) {
        const e = Math.abs(A[i][j] - B[i][j]);
        if (e > maxE) maxE = e;
      }
    }
    return maxE;
  }

  /* ---------- 2D Affine & Homogeneous Transforms ---------- */

  function mat2Rotation(rad) {
    const c = Math.cos(rad), s = Math.sin(rad);
    return [[c, -s], [s, c]];
  }

  function mat2Scale(sx, sy) {
    return [[sx, 0], [0, sy]];
  }

  function mat2Shear(shx, shy) {
    return [[1, shx], [shy, 1]];
  }

  function homogeneous2D(A, tx, ty) {
    return [
      [A[0][0], A[0][1], tx || 0],
      [A[1][0], A[1][1], ty || 0],
      [0, 0, 1]
    ];
  }

  /* ---------- Determinants, Inverses & Linear Solvers ---------- */

  function det2(A) {
    return A[0][0] * A[1][1] - A[0][1] * A[1][0];
  }

  function inv2(A, tol) {
    const eps = tol === undefined ? 1e-10 : tol;
    const d = det2(A);
    if (Math.abs(d) <= eps) {
      return { invertible: false, singular: true, det: d, inverse: null };
    }
    return {
      invertible: true,
      singular: false,
      det: d,
      inverse: [
        [A[1][1] / d, -A[0][1] / d],
        [-A[1][0] / d, A[0][0] / d]
      ]
    };
  }

  function det3(A) {
    return (
      A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) -
      A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) +
      A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0])
    );
  }

  function det(A) {
    const n = A.length;
    if (n === 1) return A[0][0];
    if (n === 2) return det2(A);
    if (n === 3) return det3(A);
    const M = matClone(A);
    let sign = 1;
    for (let col = 0; col < n; col++) {
      let pivotRow = col;
      let maxVal = Math.abs(M[col][col]);
      for (let r = col + 1; r < n; r++) {
        const v = Math.abs(M[r][col]);
        if (v > maxVal) { maxVal = v; pivotRow = r; }
      }
      if (maxVal < EPS) return 0;
      if (pivotRow !== col) {
        const tmp = M[col]; M[col] = M[pivotRow]; M[pivotRow] = tmp;
        sign = -sign;
      }
      const piv = M[col][col];
      for (let r = col + 1; r < n; r++) {
        const factor = M[r][col] / piv;
        for (let c = col + 1; c < n; c++) M[r][c] -= factor * M[col][c];
      }
    }
    let prod = sign;
    for (let i = 0; i < n; i++) prod *= M[i][i];
    return prod;
  }

  function inv(A, tol) {
    const n = A.length;
    const eps = tol === undefined ? 1e-10 : tol;
    if (n === 2) return inv2(A, eps);
    const d = det(A);
    if (Math.abs(d) <= eps) {
      return { invertible: false, singular: true, det: d, inverse: null };
    }
    const aug = A.map(function (row, i) {
      const idRow = new Array(n).fill(0);
      idRow[i] = 1;
      return row.concat(idRow);
    });
    for (let col = 0; col < n; col++) {
      let pivotRow = col;
      let maxVal = Math.abs(aug[col][col]);
      for (let r = col + 1; r < n; r++) {
        const v = Math.abs(aug[r][col]);
        if (v > maxVal) { maxVal = v; pivotRow = r; }
      }
      if (maxVal <= eps) {
        return { invertible: false, singular: true, det: d, inverse: null };
      }
      if (pivotRow !== col) {
        const tmp = aug[col]; aug[col] = aug[pivotRow]; aug[pivotRow] = tmp;
      }
      const piv = aug[col][col];
      for (let j = 0; j < 2 * n; j++) aug[col][j] /= piv;
      for (let r = 0; r < n; r++) {
        if (r === col) continue;
        const factor = aug[r][col];
        if (factor === 0) continue;
        for (let j = 0; j < 2 * n; j++) aug[r][j] -= factor * aug[col][j];
      }
    }
    const inverse = aug.map(function (row) { return row.slice(n); });
    return { invertible: true, singular: false, det: d, inverse: inverse };
  }

  function inv3(A, tol) {
    return inv(A, tol);
  }

  function matrixRank(A, tol) {
    const eps = tol === undefined ? 1e-9 : tol;
    const m = A.length;
    const n = m ? A[0].length : 0;
    if (m === 0 || n === 0) return 0;
    const M = matClone(A);
    let rank = 0;
    for (let col = 0; col < n && rank < m; col++) {
      let pivotRow = rank;
      let maxVal = Math.abs(M[rank][col]);
      for (let r = rank + 1; r < m; r++) {
        const v = Math.abs(M[r][col]);
        if (v > maxVal) { maxVal = v; pivotRow = r; }
      }
      if (maxVal <= eps) continue;
      if (pivotRow !== rank) {
        const tmp = M[rank]; M[rank] = M[pivotRow]; M[pivotRow] = tmp;
      }
      const piv = M[rank][col];
      for (let c = col; c < n; c++) M[rank][c] /= piv;
      for (let r = 0; r < m; r++) {
        if (r === rank) continue;
        const factor = M[r][col];
        if (Math.abs(factor) <= eps) continue;
        for (let c = col; c < n; c++) M[r][c] -= factor * M[rank][c];
      }
      rank++;
    }
    return rank;
  }

  function solveLinear(A, b, tol) {
    const eps = tol === undefined ? 1e-10 : tol;
    const m = A.length;
    const n = A[0].length;
    const rankA = matrixRank(A, eps);
    const aug = A.map(function (row, i) { return row.concat([b[i]]); });
    const rankAug = matrixRank(aug, eps);
    const d = m === n ? det(A) : null;

    let cond = Infinity;
    if (m >= 1 && n >= 1) {
      const sv = svd(A).S;
      const sMax = sv[0] || 0;
      const sMin = sv[Math.min(m, n) - 1] || 0;
      cond = sMin > 1e-12 ? sMax / sMin : Infinity;
    }

    if (rankA < rankAug) {
      return {
        solvable: false,
        status: 'inconsistent',
        x: null,
        det: d,
        rankA: rankA,
        rankAug: rankAug,
        cond: cond,
        residualNorm: Infinity
      };
    }

    if (rankA < n) {
      return {
        solvable: true,
        status: 'underdetermined',
        x: null,
        det: d,
        rankA: rankA,
        rankAug: rankAug,
        cond: cond,
        residualNorm: 0
      };
    }

    // Full column rank (for square systems, unique solution via Gaussian elimination)
    if (m === n) {
      const M = A.map(function (row, i) { return row.concat([b[i]]); });
      for (let col = 0; col < n; col++) {
        let pivotRow = col;
        let maxVal = Math.abs(M[col][col]);
        for (let r = col + 1; r < n; r++) {
          const v = Math.abs(M[r][col]);
          if (v > maxVal) { maxVal = v; pivotRow = r; }
        }
        if (maxVal <= eps) {
          return {
            solvable: false,
            status: 'singular',
            x: null,
            det: d,
            rankA: rankA,
            rankAug: rankAug,
            cond: Infinity,
            residualNorm: Infinity
          };
        }
        if (pivotRow !== col) {
          const tmp = M[col]; M[col] = M[pivotRow]; M[pivotRow] = tmp;
        }
        const piv = M[col][col];
        for (let r = col + 1; r < n; r++) {
          const factor = M[r][col] / piv;
          for (let c = col; c <= n; c++) M[r][c] -= factor * M[col][c];
        }
      }
      const x = new Array(n).fill(0);
      for (let i = n - 1; i >= 0; i--) {
        let sum = M[i][n];
        for (let j = i + 1; j < n; j++) sum -= M[i][j] * x[j];
        x[i] = sum / M[i][i];
      }
      const res = vecSub(b, matVecMul(A, x));
      return {
        solvable: true,
        status: 'unique',
        x: x,
        det: d,
        rankA: rankA,
        rankAug: rankAug,
        cond: cond,
        residualNorm: vecNorm(res)
      };
    }

    // Overdetermined consistent system -> least squares
    const ls = leastSquares(A, b);
    return {
      solvable: true,
      status: ls.rmse < 1e-8 ? 'unique' : 'least_squares',
      x: ls.xHat,
      det: null,
      rankA: rankA,
      rankAug: rankAug,
      cond: cond,
      residualNorm: vecNorm(ls.residual)
    };
  }

  /* ---------- Least Squares & Orthogonal Projection (M3) ---------- */

  function leastSquares(A, b) {
    const m = A.length;
    const n = A[0].length;
    const AT = matTranspose(A);
    const ATA = matMul(AT, A);
    const ATb = matVecMul(AT, b);
    const rank = matrixRank(A, 1e-9);
    const isFullColumnRank = rank === n;
    const ataDet = det(ATA);

    let xHat;
    if (isFullColumnRank && Math.abs(ataDet) > 1e-13) {
      const sol = solveLinear(ATA, ATb, 1e-13);
      if (sol.solvable && sol.x) {
        xHat = sol.x;
      }
    }
    if (!xHat) {
      // Minimum-norm SVD pseudoinverse fallback when rank-deficient
      const dec = svd(A);
      const sMax = dec.S[0] || 0;
      const cutoff = Math.max(m, n) * 1e-11 * sMax;
      const utb = matVecMul(matTranspose(dec.U), b);
      xHat = new Array(n).fill(0);
      for (let j = 0; j < dec.S.length; j++) {
        if (dec.S[j] > cutoff) {
          const coeff = utb[j] / dec.S[j];
          for (let i = 0; i < n; i++) {
            xHat[i] += dec.V[i][j] * coeff;
          }
        }
      }
    }

    const projection = matVecMul(A, xHat);
    const residual = vecSub(b, projection);
    const normalResidual = matVecMul(AT, residual);
    const normalResidualNorm = vecNorm(normalResidual);
    const sse = dot(residual, residual);
    const rmse = Math.sqrt(sse / Math.max(1, m));

    let meanB = 0;
    for (let i = 0; i < m; i++) meanB += b[i];
    meanB /= Math.max(1, m);
    let sst = 0;
    for (let i = 0; i < m; i++) {
      const diff = b[i] - meanB;
      sst += diff * diff;
    }
    const r2 = sst > EPS ? Math.max(0, 1 - sse / sst) : 1;

    return {
      xHat: xHat,
      projection: projection,
      residual: residual,
      normalResidual: normalResidual,
      normalResidualNorm: normalResidualNorm,
      sse: sse,
      rmse: rmse,
      r2: r2,
      rank: rank,
      cols: n,
      isFullColumnRank: isFullColumnRank,
      ata: ATA,
      atb: ATb,
      ataDet: ataDet
    };
  }

  function fitLine2D(points) {
    const A = points.map(function (pt) { return [1, pt.x]; });
    const b = points.map(function (pt) { return pt.y; });
    const ls = leastSquares(A, b);
    return {
      intercept: ls.xHat[0],
      slope: ls.xHat[1],
      A: A,
      b: b,
      ls: ls
    };
  }

  /* ---------- 2x2 Analytical Eigenvalues & Eigenvectors (M4) ---------- */

  function eigen2x2(A) {
    const a = A[0][0], b = A[0][1], c = A[1][0], d = A[1][1];
    const trace = a + d;
    const determinant = a * d - b * c;
    const disc = trace * trace - 4 * determinant;

    function findRealEigenvector(lambda) {
      // Solve (A - lambda I) v = 0 using the row with larger norm
      const r1x = a - lambda, r1y = b;
      const r2x = c, r2y = d - lambda;
      const n1 = r1x * r1x + r1y * r1y;
      const n2 = r2x * r2x + r2y * r2y;
      let vx, vy;
      if (n1 >= n2 && n1 > 1e-24) {
        vx = -r1y; vy = r1x;
      } else if (n2 > 1e-24) {
        vx = -r2y; vy = r2x;
      } else {
        return [1, 0];
      }
      const norm = Math.hypot(vx, vy);
      vx /= norm; vy /= norm;
      // Canonical sign: prefer positive x (or positive y if x ~ 0)
      if (vx < -1e-9 || (Math.abs(vx) <= 1e-9 && vy < 0)) {
        vx = -vx; vy = -vy;
      }
      return [vx, vy];
    }

    if (disc > 1e-11) {
      const sqrtDisc = Math.sqrt(disc);
      let l1 = (trace + sqrtDisc) / 2;
      let l2 = (trace - sqrtDisc) / 2;
      if (Math.abs(l2) > Math.abs(l1)) {
        const tmp = l1; l1 = l2; l2 = tmp;
      }
      const v1 = findRealEigenvector(l1);
      const v2 = findRealEigenvector(l2);
      return {
        type: 'real_distinct',
        trace: trace,
        det: determinant,
        disc: disc,
        maxAbsLambda: Math.max(Math.abs(l1), Math.abs(l2)),
        diagonalizable: true,
        eigenpairs: [
          { lambda: l1, vector: v1 },
          { lambda: l2, vector: v2 }
        ]
      };
    } else if (disc >= -1e-11) {
      const l = trace / 2;
      const isScalarMultiple =
        Math.abs(a - l) < 1e-9 && Math.abs(d - l) < 1e-9 &&
        Math.abs(b) < 1e-9 && Math.abs(c) < 1e-9;
      if (isScalarMultiple) {
        return {
          type: 'real_repeated_diagonalizable',
          trace: trace,
          det: determinant,
          disc: 0,
          maxAbsLambda: Math.abs(l),
          diagonalizable: true,
          eigenpairs: [
            { lambda: l, vector: [1, 0] },
            { lambda: l, vector: [0, 1] }
          ]
        };
      }
      const v = findRealEigenvector(l);
      return {
        type: 'real_repeated_defective',
        trace: trace,
        det: determinant,
        disc: 0,
        maxAbsLambda: Math.abs(l),
        diagonalizable: false,
        eigenpairs: [
          { lambda: l, vector: v }
        ]
      };
    } else {
      const real = trace / 2;
      const imag = Math.sqrt(-disc) / 2;
      const modulus = Math.hypot(real, imag);
      const angleRad = Math.atan2(imag, real);
      return {
        type: 'complex',
        trace: trace,
        det: determinant,
        disc: disc,
        real: real,
        imag: imag,
        modulus: modulus,
        angleDeg: angleRad * 180 / Math.PI,
        maxAbsLambda: modulus,
        diagonalizable: false, // over R
        eigenpairs: []
      };
    }
  }

  /* ---------- Symmetric Jacobi Eigendecomposition (M5) ---------- */

  function jacobiEigenSymmetric(S, maxSweeps, tol) {
    const n = S.length;
    const sweeps = maxSweeps || 80;
    const eps = tol === undefined ? 1e-13 : tol;
    const A = matClone(S);
    // Symmetrize cleanly
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const avg = 0.5 * (A[i][j] + A[j][i]);
        A[i][j] = avg;
        A[j][i] = avg;
      }
    }
    const V = matIdentity(n);

    for (let sweep = 0; sweep < sweeps; sweep++) {
      let maxOff = 0;
      for (let p = 0; p < n - 1; p++) {
        for (let q = p + 1; q < n; q++) {
          const apq = A[p][q];
          const absApq = Math.abs(apq);
          if (absApq > maxOff) maxOff = absApq;
          if (absApq <= eps) continue;

          const app = A[p][p];
          const aqq = A[q][q];
          const tau = (aqq - app) / (2 * apq);
          const t = (tau >= 0 ? 1 : -1) / (Math.abs(tau) + Math.sqrt(1 + tau * tau));
          const c = 1 / Math.sqrt(1 + t * t);
          const s = t * c;

          A[p][p] = app - t * apq;
          A[q][q] = aqq + t * apq;
          A[p][q] = 0;
          A[q][p] = 0;

          for (let r = 0; r < n; r++) {
            if (r === p || r === q) continue;
            const arp = A[r][p];
            const arq = A[r][q];
            const nrp = c * arp - s * arq;
            const nrq = s * arp + c * arq;
            A[r][p] = nrp; A[p][r] = nrp;
            A[r][q] = nrq; A[q][r] = nrq;
          }

          for (let r = 0; r < n; r++) {
            const vrp = V[r][p];
            const vrq = V[r][q];
            V[r][p] = c * vrp - s * vrq;
            V[r][q] = s * vrp + c * vrq;
          }
        }
      }
      if (maxOff <= eps) break;
    }

    const idx = new Array(n);
    for (let i = 0; i < n; i++) idx[i] = i;
    idx.sort(function (i, j) { return A[j][j] - A[i][i]; });

    const values = idx.map(function (k) { return A[k][k]; });
    const vectors = matCreate(n, n, 0);
    for (let col = 0; col < n; col++) {
      const src = idx[col];
      for (let row = 0; row < n; row++) {
        vectors[row][col] = V[row][src];
      }
    }
    return { values: values, vectors: vectors };
  }

  /* ---------- Full One-Sided Jacobi SVD (Machine Precision, M5) ---------- */

  function svd(A, maxSweeps) {
    const m = A.length;
    const n = A[0].length;
    if (m < n) {
      // Compute SVD of A^T = U_t Sigma V_t^T => A = V_t Sigma U_t^T
      const resT = svd(matTranspose(A), maxSweeps);
      return {
        U: resT.V,
        S: resT.S,
        V: resT.U,
        cumulativeEnergy: resT.cumulativeEnergy,
        totalEnergy: resT.totalEnergy
      };
    }

    const sweeps = maxSweeps || 60;
    const B = matClone(A); // m x n
    const V = matIdentity(n); // n x n

    for (let sweep = 0; sweep < sweeps; sweep++) {
      let rotated = false;
      for (let p = 0; p < n - 1; p++) {
        for (let q = p + 1; q < n; q++) {
          let alpha = 0, beta = 0, gamma = 0;
          for (let i = 0; i < m; i++) {
            const bip = B[i][p];
            const biq = B[i][q];
            alpha += bip * bip;
            beta += biq * biq;
            gamma += bip * biq;
          }
          if (alpha === 0 || beta === 0) continue;
          if (Math.abs(gamma) <= 1e-14 * Math.sqrt(alpha * beta)) continue;

          rotated = true;
          const zeta = (beta - alpha) / (2 * gamma);
          const t = (zeta >= 0 ? 1 : -1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta));
          const c = 1 / Math.sqrt(1 + t * t);
          const s = c * t;

          for (let i = 0; i < m; i++) {
            const bip = B[i][p];
            const biq = B[i][q];
            B[i][p] = c * bip - s * biq;
            B[i][q] = s * bip + c * biq;
          }
          for (let i = 0; i < n; i++) {
            const vip = V[i][p];
            const viq = V[i][q];
            V[i][p] = c * vip - s * viq;
            V[i][q] = s * vip + c * viq;
          }
        }
      }
      if (!rotated) break;
    }

    const norms = new Array(n);
    const idx = new Array(n);
    for (let j = 0; j < n; j++) {
      let s2 = 0;
      for (let i = 0; i < m; i++) s2 += B[i][j] * B[i][j];
      norms[j] = Math.sqrt(s2);
      idx[j] = j;
    }
    idx.sort(function (a, b) { return norms[b] - norms[a]; });

    const S = new Array(n);
    const U = matCreate(m, n, 0);
    const Vsorted = matCreate(n, n, 0);

    for (let col = 0; col < n; col++) {
      const src = idx[col];
      const sigma = norms[src];
      S[col] = sigma;
      for (let i = 0; i < n; i++) Vsorted[i][col] = V[i][src];

      if (sigma > 1e-13) {
        for (let i = 0; i < m; i++) U[i][col] = B[i][src] / sigma;
      } else {
        // Complete an orthonormal column via Modified Gram-Schmidt
        let found = false;
        for (let cand = 0; cand < m && !found; cand++) {
          const u = new Array(m).fill(0);
          u[cand] = 1;
          for (let prev = 0; prev < col; prev++) {
            let proj = 0;
            for (let i = 0; i < m; i++) proj += u[i] * U[i][prev];
            for (let i = 0; i < m; i++) u[i] -= proj * U[i][prev];
          }
          const un = vecNorm(u);
          if (un > 1e-6) {
            for (let i = 0; i < m; i++) U[i][col] = u[i] / un;
            found = true;
          }
        }
      }
    }

    let totalEnergy = 0;
    for (let j = 0; j < n; j++) totalEnergy += S[j] * S[j];
    const cumulativeEnergy = new Array(n);
    let running = 0;
    for (let j = 0; j < n; j++) {
      running += S[j] * S[j];
      cumulativeEnergy[j] = totalEnergy > 0 ? Math.min(1, running / totalEnergy) : 1;
    }

    return {
      U: U,
      S: S,
      V: Vsorted,
      cumulativeEnergy: cumulativeEnergy,
      totalEnergy: totalEnergy
    };
  }

  function svdReconstruct(svdRes, k) {
    const U = svdRes.U;
    const S = svdRes.S;
    const V = svdRes.V;
    const m = U.length;
    const n = V.length;
    const rank = Math.max(0, Math.min(k, S.length));
    const out = matCreate(m, n, 0);
    for (let r = 0; r < rank; r++) {
      const sr = S[r];
      if (sr === 0) continue;
      for (let i = 0; i < m; i++) {
        const usr = U[i][r] * sr;
        const row = out[i];
        for (let j = 0; j < n; j++) {
          row[j] += usr * V[j][r];
        }
      }
    }
    return out;
  }

  /* ---------- Softmax & Scaled Dot-Product Attention (M6) ---------- */

  function softmaxRow(values, temperature) {
    const tau = Math.max(1e-4, temperature === undefined ? 1.0 : temperature);
    let maxScaled = -Infinity;
    const scaled = new Array(values.length);
    for (let i = 0; i < values.length; i++) {
      const v = values[i] / tau;
      scaled[i] = v;
      if (v > maxScaled) maxScaled = v;
    }
    const exps = new Array(values.length);
    let sum = 0;
    for (let i = 0; i < values.length; i++) {
      const e = Math.exp(scaled[i] - maxScaled);
      exps[i] = e;
      sum += e;
    }
    return exps.map(function (e) { return e / sum; });
  }

  function selfAttention(Q, K, V, temperature) {
    const tau = Math.max(1e-4, temperature === undefined ? 1.0 : temperature);
    const dk = K[0].length;
    const scale = 1 / Math.sqrt(dk);
    const KT = matTranspose(K);
    const rawDots = matMul(Q, KT);
    const scaledScores = matScale(rawDots, scale);
    const weights = scaledScores.map(function (row) {
      return softmaxRow(row, tau);
    });
    const output = matMul(weights, V);
    return {
      dk: dk,
      scale: scale,
      temperature: tau,
      rawDots: rawDots,
      scaledScores: scaledScores,
      weights: weights,
      output: output
    };
  }

  /* ---------- Export ---------- */

  const MathEngine = {
    EPS: EPS,
    matCreate: matCreate,
    matIdentity: matIdentity,
    matClone: matClone,
    matShape: matShape,
    matTranspose: matTranspose,
    matAdd: matAdd,
    matSub: matSub,
    matScale: matScale,
    matMul: matMul,
    matVecMul: matVecMul,
    matPow: matPow,
    dot: dot,
    vecNorm: vecNorm,
    vecAdd: vecAdd,
    vecSub: vecSub,
    vecScale: vecScale,
    vecNormalize: vecNormalize,
    cosineSimilarity: cosineSimilarity,
    frobeniusNorm: frobeniusNorm,
    maxAbsError: maxAbsError,
    mat2Rotation: mat2Rotation,
    mat2Scale: mat2Scale,
    mat2Shear: mat2Shear,
    homogeneous2D: homogeneous2D,
    det2: det2,
    inv2: inv2,
    det3: det3,
    inv3: inv3,
    det: det,
    inv: inv,
    matrixRank: matrixRank,
    solveLinear: solveLinear,
    leastSquares: leastSquares,
    fitLine2D: fitLine2D,
    eigen2x2: eigen2x2,
    jacobiEigenSymmetric: jacobiEigenSymmetric,
    svd: svd,
    svdReconstruct: svdReconstruct,
    softmaxRow: softmaxRow,
    selfAttention: selfAttention
  };

  global.LinAlgMedAI = global.LinAlgMedAI || {};
  global.LinAlgMedAI.MathEngine = MathEngine;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MathEngine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
