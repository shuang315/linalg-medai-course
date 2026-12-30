/* ==========================================================================
   Numerical Linear Algebra Verification Suite
   Run with: node tests/verify-math.js
   ========================================================================== */
'use strict';

const assert = require('assert');
const M = require('../js/math-engine.js');
const Data = require('../js/medical-data.js');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  [PASS] ' + name);
  } catch (err) {
    failed++;
    console.error('  [FAIL] ' + name);
    console.error('         ' + err.message);
  }
}

function assertClose(actual, expected, tol, msg) {
  const diff = Math.abs(actual - expected);
  assert(
    diff <= tol,
    (msg || 'Expected close values') +
      ': actual=' + actual + ', expected=' + expected + ', diff=' + diff + ', tol=' + tol
  );
}

console.log('=== LinAlg × MedAI Numerical Engine Unit Tests ===\n');

/* 1. Matrix multiplication associativity & non-commutativity */
test('Matrix multiplication associativity (AB)C == A(BC)', function () {
  const A = [[1, 2, -1], [0, 3, 4], [2, -1, 1]];
  const B = [[2, 0, 1], [-1, 1, 3], [0, 4, -2]];
  const C = [[3, -2, 1], [1, 2, 0], [-1, 1, 2]];
  const lhs = M.matMul(M.matMul(A, B), C);
  const rhs = M.matMul(A, M.matMul(B, C));
  assertClose(M.maxAbsError(lhs, rhs), 0, 1e-12, '(AB)C vs A(BC)');
});

test('Matrix multiplication non-commutativity (Rotate then Shear != Shear then Rotate)', function () {
  const R = M.mat2Rotation(Math.PI / 4);
  const S = M.mat2Shear(0.8, 0);
  const RS = M.matMul(R, S);
  const SR = M.matMul(S, R);
  const diff = M.maxAbsError(RS, SR);
  assert(diff > 0.2, 'Expected significant non-commutativity difference, got ' + diff);
});

/* 2. Determinants & inverses (2x2 and 3x3, including singular detection) */
test('2x2 determinant & inverse satisfy A * A^-1 == I', function () {
  const A = [[2.5, 1.2], [-0.8, 1.6]];
  const d = M.det2(A);
  assertClose(d, 2.5 * 1.6 - 1.2 * (-0.8), 1e-12, 'det2');
  const res = M.inv2(A);
  assert.strictEqual(res.invertible, true);
  const prod = M.matMul(A, res.inverse);
  assertClose(M.maxAbsError(prod, M.matIdentity(2)), 0, 1e-12, 'A * inv(A)');
});

test('2x2 singular matrix detection (det == 0)', function () {
  const S = [[2, 4], [1, 2]];
  assertClose(M.det2(S), 0, 1e-12, 'singular det2');
  const res = M.inv2(S);
  assert.strictEqual(res.invertible, false);
  assert.strictEqual(res.singular, true);
});

test('3x3 determinant & inverse satisfy A * A^-1 == I', function () {
  const A = [[2, -1, 0], [-1, 2, -1], [0, -1, 2]];
  assertClose(M.det3(A), 4, 1e-12, 'det3');
  const res = M.inv3(A);
  assert.strictEqual(res.invertible, true);
  const prod = M.matMul(A, res.inverse);
  assertClose(M.maxAbsError(prod, M.matIdentity(3)), 0, 1e-12, '3x3 A * inv(A)');
});

test('3x3 singular matrix detection', function () {
  const S = [[1, 2, 3], [4, 5, 6], [5, 7, 9]]; // R3 = R1 + R2
  assertClose(M.det3(S), 0, 1e-12, 'singular det3');
  const res = M.inv3(S);
  assert.strictEqual(res.invertible, false);
});

test('M2 CT reconstruction solver: well-conditioned unique vs degenerate underdetermined', function () {
  const well = Data.ctScenarios.wellConditioned;
  const bWell = M.matVecMul(well.A, well.trueVoxels);
  const solWell = M.solveLinear(well.A, bWell);
  assert.strictEqual(solWell.status, 'unique');
  for (let i = 0; i < 4; i++) {
    assertClose(solWell.x[i], well.trueVoxels[i], 1e-10, 'CT voxel ' + i);
  }

  const deg = Data.ctScenarios.degenerate;
  const bDeg = M.matVecMul(deg.A, deg.trueVoxels);
  const solDeg = M.solveLinear(deg.A, bDeg);
  assert.strictEqual(solDeg.status, 'underdetermined');
  assert.strictEqual(solDeg.rankA, 3);
  assertClose(solDeg.det, 0, 1e-10, 'degenerate CT det');
});

/* 3. Least squares normal equation A^T (b - A x_hat) == 0 */
test('Least squares satisfies normal equations A^T(b - A x_hat) ~ 0 (< 1e-8)', function () {
  const pts = Data.regressionDatasets.hrBp.points;
  const fit = M.fitLine2D(pts);
  assert(fit.ls.normalResidualNorm < 1e-8, 'normalResidualNorm=' + fit.ls.normalResidualNorm);
  assert.strictEqual(fit.ls.isFullColumnRank, true);
  assert.strictEqual(fit.ls.rank, 2);

  // Also test collinear feature rank drop
  const Acol = pts.map(function (p) { return [1, p.x, 2 * p.x]; });
  const b = pts.map(function (p) { return p.y; });
  const lsCol = M.leastSquares(Acol, b);
  assert.strictEqual(lsCol.rank, 2);
  assert.strictEqual(lsCol.isFullColumnRank, false);
  assert(lsCol.normalResidualNorm < 1e-8, 'collinear normalResidualNorm=' + lsCol.normalResidualNorm);
});

/* 4. Eigenvalues & eigenvectors (2x2 & symmetric Jacobi) */
test('2x2 real distinct & symmetric matrices satisfy Av == lambda v (< 1e-8)', function () {
  const matrices = [
    [[3, 1], [1, 3]],       // symmetric
    [[2, 1], [0, 0.5]],     // upper triangular non-symmetric
    [[1.4, 0.6], [0.2, 0.8]]
  ];
  matrices.forEach(function (A, idx) {
    const eig = M.eigen2x2(A);
    assert.strictEqual(eig.type, 'real_distinct', 'matrix #' + idx);
    eig.eigenpairs.forEach(function (ep) {
      const Av = M.matVecMul(A, ep.vector);
      const lv = M.vecScale(ep.vector, ep.lambda);
      const err = M.vecNorm(M.vecSub(Av, lv));
      assert(err < 1e-8, 'Av - lv error=' + err);
    });
  });
});

test('2x2 complex eigenvalues detected accurately (rotation matrix)', function () {
  const R = M.mat2Rotation(Math.PI / 3);
  const eig = M.eigen2x2(R);
  assert.strictEqual(eig.type, 'complex');
  assertClose(eig.modulus, 1.0, 1e-10, 'rotation modulus');
  assertClose(eig.angleDeg, 60, 1e-9, 'rotation angle');
});

test('Symmetric Jacobi eigendecomposition satisfies S Q = Q Lambda (< 1e-10)', function () {
  const S = [
    [4, 1, -2, 2],
    [1, 2, 0, 1],
    [-2, 0, 3, -2],
    [2, 1, -2, -1]
  ];
  const eig = M.jacobiEigenSymmetric(S);
  const Q = eig.vectors;
  const QTQ = M.matMul(M.matTranspose(Q), Q);
  assertClose(M.maxAbsError(QTQ, M.matIdentity(4)), 0, 1e-10, 'Q^T Q == I');

  for (let j = 0; j < 4; j++) {
    const v = Q.map(function (row) { return row[j]; });
    const Sv = M.matVecMul(S, v);
    const lv = M.vecScale(v, eig.values[j]);
    assert(M.vecNorm(M.vecSub(Sv, lv)) < 1e-10, 'Jacobi eigenpair ' + j);
  }
});

/* 5. M5 Synthetic 32x32 Medical Image SVD */
test('M5 32x32 Brain & Lung SVD: full-rank error < 1e-6, non-negative descending S, monotonic energy to 100%', function () {
  [
    { name: 'brain32', img: Data.brain32 },
    { name: 'lung32', img: Data.lung32 },
    { name: 'brain32_noisy', img: Data.addDeterministicNoise(Data.brain32, 0.12, 42) }
  ].forEach(function (item) {
    const dec = M.svd(item.img);
    assert.strictEqual(dec.S.length, 32);

    // Strictly non-negative and descending
    for (let i = 0; i < dec.S.length; i++) {
      assert(dec.S[i] >= 0, item.name + ' S[' + i + '] negative: ' + dec.S[i]);
      if (i > 0) {
        assert(dec.S[i - 1] >= dec.S[i] - 1e-12, item.name + ' S not descending at ' + i);
      }
    }

    // Orthonormality of U and V
    const UTU = M.matMul(M.matTranspose(dec.U), dec.U);
    const VTV = M.matMul(M.matTranspose(dec.V), dec.V);
    assertClose(M.maxAbsError(UTU, M.matIdentity(32)), 0, 1e-9, item.name + ' U^T U');
    assertClose(M.maxAbsError(VTV, M.matIdentity(32)), 0, 1e-9, item.name + ' V^T V');

    // Full-rank reconstruction error < 1e-6
    const reconFull = M.svdReconstruct(dec, 32);
    const maxErr = M.maxAbsError(item.img, reconFull);
    assert(maxErr < 1e-6, item.name + ' full-rank SVD maxErr=' + maxErr);

    // Cumulative energy monotonically non-decreasing to 100%
    for (let i = 1; i < dec.cumulativeEnergy.length; i++) {
      assert(
        dec.cumulativeEnergy[i] >= dec.cumulativeEnergy[i - 1] - 1e-12,
        item.name + ' energy not monotonic at ' + i
      );
    }
    assertClose(dec.cumulativeEnergy[31], 1.0, 1e-10, item.name + ' final energy == 1');
  });
});

/* 6. M6 Self-Attention Softmax properties */
test('M6 Attention Softmax weights strictly non-negative and each row sums to 1 (< 1e-9)', function () {
  const tokens = Data.attentionData.tokens;
  const Q = tokens.map(function (t) { return t.q; });
  const K = tokens.map(function (t) { return t.k; });
  const V = tokens.map(function (t) { return t.v; });

  [0.15, 0.5, 1.0, 2.5].forEach(function (tau) {
    const att = M.selfAttention(Q, K, V, tau);
    assert.strictEqual(att.weights.length, 6);
    att.weights.forEach(function (row, rIdx) {
      let rowSum = 0;
      row.forEach(function (w, cIdx) {
        assert(w >= 0 && !Number.isNaN(w), 'tau=' + tau + ' w[' + rIdx + '][' + cIdx + '] invalid');
        rowSum += w;
      });
      assertClose(rowSum, 1.0, 1e-9, 'tau=' + tau + ' row ' + rIdx + ' sum');
    });
  });
});

console.log('\n=== Summary: ' + passed + ' passed, ' + failed + ' failed ===');
if (failed > 0) process.exit(1);
