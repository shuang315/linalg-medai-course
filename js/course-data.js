/* ==========================================================================
   LinAlg × MedAI — 6-Module Curriculum, Dynamic Board Steps, Pitfalls & 18 Quizzes
   Native semantic HTML/CSS math markup (zero external MathJax/KaTeX CDN)
   ========================================================================== */
(function (global) {
  'use strict';

  const MASTERY_LEVELS = [
    { id: 'L0', label: 'L0 未学', short: '未学', desc: '尚未开始本章学习' },
    { id: 'L1', label: 'L1 接触', short: '接触', desc: '看懂了直觉和实验，还没独立做题' },
    { id: 'L2', label: 'L2 提示完成', short: '提示完成', desc: '借助 1–2 级提示完成了练习题' },
    { id: 'L3', label: 'L3 独立完成', short: '独立完成', desc: '无提示独立答对且能复述核心逻辑' },
    { id: 'L4', label: 'L4 间隔复测独立', short: '间隔复测', desc: '隔天重做依然流畅不卡壳' },
    { id: 'L5', label: 'L5 陌生迁移', short: '陌生迁移', desc: '能迁移到新的医学影像/大模型问题' }
  ];

  const MODULES = [
    /* =====================================================================
       MODULE 1: 矩阵与空间变换
       ===================================================================== */
    {
      id: 'm1',
      code: 'M1',
      shortTitle: '矩阵与空间变换',
      title: '矩阵与空间变换',
      subtitle: '列视角、线性变换、AB ≠ BA 与齐次坐标',
      examTag: '线代主线：矩阵乘法与线性变换',
      aiTag: '医学 AI：2D CT/MRI 切片配准',
      duration: '15–20 分钟',
      intuition: {
        hookTitle: '为什么医院做 CT 与 MRI 融合时，必须懂矩阵的“列视角”？',
        lead: '同一位脑卒中患者上午拍了 CT、下午拍了 MRI，头部在扫描床上的角度、缩放比例和床位偏移都不一样。医学影像配准（Image Registration）的核心，就是找到一个精确的 2×2 或 3×3 变换矩阵，把 MRI 的每一个像素坐标对齐到 CT 坐标系中。',
        bridge: [
          {
            label: '大一下线代考点',
            text: '矩阵乘向量 Ax 不是机械的“行乘列”，而是把基向量 î, ĵ 搬到矩阵的第 1 列和第 2 列；复合变换对应矩阵左乘，因此一般 AB ≠ BA。'
          },
          {
            label: '医学 AI 底层直觉',
            text: '数据增强（旋转/剪切/缩放）、空间变换网络（STN）和神经影像配准，本质上都是对图像坐标网格施加仿射变换矩阵（齐次坐标 3×3 矩阵把平移也统一进乘法）。'
          }
        ]
      },
      board: {
        steps: [
          {
            title: '第 1 步：抛弃死算，建立矩阵乘法的“列视角”',
            bodyHtml:
              '把矩阵 <span class="math">A</span> 看作两列拼成的向量 <span class="math">[<b>a</b><sub>1</sub>, <b>a</b><sub>2</sub>]</span>。当它乘以像素坐标 <span class="math"><b>x</b> = [x, y]<sup>T</sup></span> 时，结果是列的线性组合：',
            formulaHtml:
              '<span class="mat"><span class="mat-grid" style="--cols:2"><span>a</span><span>b</span><span>c</span><span>d</span></span></span>' +
              '<span class="mat"><span class="mat-grid" style="--cols:1"><span>x</span><span>y</span></span></span>' +
              ' = x' +
              '<span class="mat"><span class="mat-grid" style="--cols:1"><span>a</span><span>c</span></span></span>' +
              ' + y' +
              '<span class="mat"><span class="mat-grid" style="--cols:1"><span>b</span><span>d</span></span></span>',
            takeaway: '第 1 列 [a, c]ᵀ 就是变换后的新 x 轴基向量 î′，第 2 列 [b, d]ᵀ 就是新 y 轴基向量 ĵ′。只要盯住两根箭头，整个空间的拉伸、旋转、翻转瞬间一目了然。'
          },
          {
            title: '第 2 步：三大基础线性变换矩阵（考试高频）',
            bodyHtml:
              '旋转矩阵 <span class="math">R(θ)</span>、各向异性缩放 <span class="math">S</span>、水平剪切 <span class="math">H</span> 的列分别是 î′ 与 ĵ′ 的落点：',
            formulaHtml:
              'R(θ) = <span class="mat"><span class="mat-grid" style="--cols:2"><span>cos θ</span><span>−sin θ</span><span>sin θ</span><span>cos θ</span></span></span>' +
              ' , &nbsp; H(k) = <span class="mat"><span class="mat-grid" style="--cols:2"><span>1</span><span>k</span><span>0</span><span>1</span></span></span>',
            takeaway: '检查旋转矩阵是否写反符号：把 θ = 90° 代入，î=(1,0)ᵀ 逆时针转到 (0,1)ᵀ（第 1 列），ĵ=(0,1)ᵀ 转到 (−1,0)ᵀ（第 2 列），永远不会背错负号位置！'
          },
          {
            title: '第 3 步：复合变换从右往左作用，为什么 AB ≠ BA？',
            bodyHtml:
              '先对脑部切片做变换 <span class="math">B</span>，再做变换 <span class="math">A</span>，总效果是 <span class="math">A(B<b>x</b>) = (AB)<b>x</b></span>。因为先施加的变换写在<strong>右边</strong>，交换顺序往往得到截然不同的空间形状：',
            formulaHtml: 'H(k) R(θ) <b>x</b> &nbsp;≠&nbsp; R(θ) H(k) <b>x</b>',
            takeaway: '考试大题化简矩阵方程时，绝不能把 AB 随便交换成 BA，也必须严格区分“左乘”和“右乘”。'
          },
          {
            title: '第 4 步：纯线性变换无法平移——引入齐次坐标',
            bodyHtml:
              '任何 2×2 线性变换必然满足 <span class="math">A<b>0</b> = <b>0</b></span>（原点锁死）。为了让 MRI 配准能同时表示旋转、缩放与平移 <span class="math">(t<sub>x</sub>, t<sub>y</sub>)</span>，给坐标补一维常数 1，升维为 3×3 齐次仿射矩阵：',
            formulaHtml:
              '<span class="mat"><span class="mat-grid" style="--cols:3"><span>a</span><span>b</span><span>t<sub>x</sub></span><span>c</span><span>d</span><span>t<sub>y</sub></span><span>0</span><span>0</span><span>1</span></span></span>' +
              '<span class="mat"><span class="mat-grid" style="--cols:1"><span>x</span><span>y</span><span>1</span></span></span>' +
              ' = <span class="mat"><span class="mat-grid" style="--cols:1"><span>ax + by + t<sub>x</sub></span><span>cx + dy + t<sub>y</sub></span><span>1</span></span></span>',
            takeaway: '这正是 OpenCV、PyTorch `affine_grid` 和 3D Slicer 医学配准中仿射矩阵（2D 用 3×3，3D 体数据用 4×4）的由来。'
          }
        ],
        examMustKnow: [
          {
            title: '矩阵乘法结合律成立，但交换律一般不成立',
            formulaHtml: '(AB)C = A(BC)，但一般 AB ≠ BA；且 AB = 0 不能推出 A = 0 或 B = 0',
            note: '判断与证明题第一大坑：展开 (A+B)² 必须写成 A² + AB + BA + B²，不能合并为 2AB。'
          },
          {
            title: '转置穿脱原则',
            formulaHtml: '(AB)<sup>T</sup> = B<sup>T</sup>A<sup>T</sup>',
            note: '和穿袜子穿鞋一样，整体转置时顺序倒过来；这在后续 M3 最小二乘推导中反复用到。'
          }
        ]
      },
      lab: {
        title: '交互实验：2D 医学切片仿射配准与基向量拖拽',
        instructions: '直接在左侧画布上用手指或鼠标拖拽绿色 î′ 与橙色 ĵ′ 箭头，或微调右侧矩阵元素/平移量，观察脑部 MRI / 胸部 CT 切片与坐标网格同步变形。点击“对比 AB vs BA”一键验证不可交换性。'
      },
      pitfalls: [
        {
          question: '同学常问：“先旋转 45° 再水平剪切，对应的总矩阵是 R·H 还是 H·R？”',
          answerHtml:
            '是 <strong>H·R</strong>（后做的写在左边）！因为向量 <b>x</b> 在最右侧，先作用到 <b>x</b> 上的是紧挨着它的 R，得到 R<b>x</b>，接着外面再左乘 H 得到 H(R<b>x</b>) = (HR)<b>x</b>。记住口诀：<strong>“像函数嵌套 f(g(x)) 一样，从右往左读变换顺序”</strong>。'
        },
        {
          question: '高频误区：“2D 图像平移 (tₓ, tᵧ) 也是线性变换吗？”',
          answerHtml:
            '在二维平面里<strong>不是</strong>线性变换！因为线性变换必须保持原点不变（T(<b>0</b>)=<b>0</b>），而平移把原点搬走了。只有升到三维齐次坐标 [x, y, 1]<sup>T</sup> 后，2D 平移才伪装成高一维空间里的“剪切”，从而统一为矩阵乘法。'
        }
      ],
      quizzes: [
        {
          id: 'm1_q1',
          tier: '基础概念',
          promptHtml: '已知 2×2 矩阵 <span class="math">A = [<b>a</b><sub>1</sub>, <b>a</b><sub>2</sub>]</span> 把标准基向量 <span class="math">î = (1,0)<sup>T</sup></span> 映到 <span class="math">(0, 2)<sup>T</sup></span>，把 <span class="math">ĵ = (0,1)<sup>T</sup></span> 映到 <span class="math">(−1, 1)<sup>T</sup></span>，则矩阵 <span class="math">A</span> 是？',
          options: [
            '第一行 [0, 2]，第二行 [−1, 1]',
            '第一列 [0, 2]ᵀ，第二列 [−1, 1]ᵀ（即 [[0, −1], [2, 1]]）',
            '第一列 [−1, 1]ᵀ，第二列 [0, 2]ᵀ',
            '无法唯一确定，还需知道原点落点'
          ],
          answerIndex: 1,
          hint1Html: '回忆“列视角”：分别计算 A·[1,0]ᵀ 和 A·[0,1]ᵀ，得到的恰好是矩阵的哪一部分？',
          hint2Html: 'A·î 挑出的是 A 的第 1 列，A·ĵ 挑出的是 A 的第 2 列。把 (0,2)ᵀ 竖着放第 1 列，(−1,1)ᵀ 竖着放第 2 列即可。',
          explanationHtml: '线性变换完全由基向量的像决定：第 1 列为 Aî = [0, 2]ᵀ，第 2 列为 Aĵ = [−1, 1]ᵀ，因此 A = [[0, −1], [2, 1]]。选项 A 错把像向量横着写成了行。'
        },
        {
          id: 'm1_q2',
          tier: '线代计算',
          promptHtml: '设 <span class="math">A, B</span> 为同阶方阵，下列等式<strong>恒成立</strong>的是？',
          options: [
            '(A + B)(A − B) = A² − B²',
            '(AB)² = A²B²',
            '(AB)<sup>T</sup> = B<sup>T</sup>A<sup>T</sup>',
            '若 AB = 0 且 A ≠ 0，则必有 B = 0'
          ],
          answerIndex: 2,
          hint1Html: '矩阵乘法不满足交换律，试着逐项展开前两个选项，看看中间交叉项能否抵消。',
          hint2Html: '(A+B)(A−B) = A² − AB + BA − B²，由于 AB 不一定等于 BA，交叉项无法消去；(AB)² = ABAB ≠ AABB；零因子例子 [[1,0],[0,0]]·[[0,0],[1,0]] = 0。',
          explanationHtml: '只有转置的穿脱原则 (AB)ᵀ = BᵀAᵀ 对任意可乘矩阵恒成立。前两项都暗中假定了 AB = BA，第四项忽略了矩阵存在非零零因子。'
        },
        {
          id: 'm1_q3',
          tier: '医学AI迁移',
          promptHtml: '在医学影像数据增强流水线中，想对一批脑 MRI 切片<strong>先逆时针旋转 30°（矩阵 R），再沿 x 轴做水平剪切（矩阵 H），最后向右平移 12 像素（矩阵 T）</strong>，合成后的齐次变换矩阵应写为？',
          options: [
            'R · H · T',
            'T · H · R',
            'H · R · T',
            'T + H + R'
          ],
          answerIndex: 1,
          hint1Html: '像素齐次坐标 <b>x</b> 写在矩阵乘积的最右边，请判断哪个矩阵应该离 <b>x</b> 最近。',
          hint2Html: '先旋转：R<b>x</b>；再剪切：H(R<b>x</b>)；最后平移：T(H(R<b>x</b>)) = (T·H·R)<b>x</b>。',
          explanationHtml: '复合变换满足“先作用的靠近向量（在右侧），后作用的写在左侧”。因此总矩阵是 T·H·R。如果在写 PyTorch / OpenCV 配准代码时顺序颠倒，病灶位置会严重偏移。'
        }
      ],
      feynman: {
        prompt: '请用 2–4 句大白话向不懂线代的同学解释：一个 2×2 矩阵的“两列”在 CT/MRI 图像变形里代表什么？为什么顺序反了（AB vs BA）图像会对不齐？',
        rubric: [
          '明确说出两列分别是原坐标轴单位向量 î, ĵ 变换后的新方向与长度',
          '说明网格/像素随基向量线性拉伸或旋转，而非逐像素硬背公式',
          '点出矩阵乘法从右向左复合，先转后切与先切后转参考方向不同，故 AB ≠ BA'
        ]
      }
    },

    /* =====================================================================
       MODULE 2: 行列式、逆矩阵与 Ax = b
       ===================================================================== */
    {
      id: 'm2',
      code: 'M2',
      shortTitle: '行列式、逆矩阵与 Ax=b',
      title: '行列式、逆矩阵与 Ax = b',
      subtitle: '面积缩放、奇异塌缩、可逆条件与病态系统',
      examTag: '线代主线：det(A)、A⁻¹ 与解的唯一性',
      aiTag: '医学 AI：简版 CT 射线投影重建',
      duration: '15–20 分钟',
      intuition: {
        hookTitle: 'CT 机绕着胸腔拍 X 射线，为什么少拍几个角度就“解不出”内部病灶？',
        lead: 'CT 探测器测到的不是单个像素，而是每条 X 射线穿过一排体素后的总衰减量 b = Ax。要从体外投影读数 b 反推出体内每个体素的组织密度 x，本质就是在解线性方程组 Ax = b。矩阵 A 是否可逆、行列式是否接近 0，直接决定了 CT 能不能唯一且稳定地重建出肿瘤！',
        bridge: [
          {
            label: '大一下线代考点',
            text: 'det(A) 衡量变换把面积放大了多少倍（负号代表翻转定向）；det(A) = 0 意味着空间被拍扁降维，信息不可逆丢失，A⁻¹ 不存在。'
          },
          {
            label: '医学 AI 底层直觉',
            text: 'CT 稀疏角重建、逆问题（Inverse Problems）中的病态矩阵（条件数极大）会把微小探测器噪声放大几十倍——这就是为什么真实 CT 需要多角度扫描与正则化。'
          }
        ]
      },
      board: {
        steps: [
          {
            title: '第 1 步：行列式 det(A) 的几何真相——有向面积缩放比',
            bodyHtml:
              '单位正方形（面积 1）经 2×2 矩阵 <span class="math">A</span> 变换后变成以两列为邻边的平行四边形，其<strong>有向面积</strong>恰好等于二阶行列式：',
            formulaHtml:
              'det(A) = <span class="mat det"><span class="mat-grid" style="--cols:2"><span>a</span><span>b</span><span>c</span><span>d</span></span></span> = ad − bc',
            takeaway: '|det(A)| 是面积缩放倍率；det(A) < 0 表示空间像翻书页一样左右镜像翻转；det(A) = 0 表示两列共线，面积压扁成 0（降维塌缩）。'
          },
          {
            title: '第 2 步：逆矩阵 A⁻¹ 的存在条件与二阶快算公式',
            bodyHtml:
              '逆矩阵就是把变形后的空间“倒放回原状”。如果面积已经被拍扁成 0，就不可能把一条线还原成整个平面！因此可逆充要条件是 <span class="math">det(A) ≠ 0</span>：',
            formulaHtml:
              'A<sup>−1</sup> = <span class="frac"><span class="num">1</span><span class="den">ad − bc</span></span>' +
              '<span class="mat"><span class="mat-grid" style="--cols:2"><span>d</span><span>−b</span><span>−c</span><span>a</span></span></span>' +
              ' &nbsp;（主对角互换，副对角变号，除以 det）',
            takeaway: '分母里藏着 det(A)：一旦 det(A) → 0，逆矩阵元素就会趋于无穷大——这就是实验中“逆矩阵爆炸”的根源。'
          },
          {
            title: '第 3 步：方阵方程组 Ax = b 的等价大满贯（考试压轴核心）',
            bodyHtml:
              '对于 n 阶方阵 <span class="math">A</span>，以下 5 句话<strong>完全等价</strong>（考试判断题 90% 围绕它出题）：',
            formulaHtml:
              'det(A) ≠ 0 &nbsp;⇔&nbsp; A 可逆 &nbsp;⇔&nbsp; rank(A) = n &nbsp;⇔&nbsp; Ax = 0 只有零解 &nbsp;⇔&nbsp; Ax = b 对任意 b 有唯一解 x = A<sup>−1</sup>b',
            takeaway: '如果只测 2 条水平 + 2 条垂直射线扫描 2×2 CT 网格，第 4 条射线 = 行1 + 行2 − 列1，导致 rank(A) = 3 < 4、det(A) = 0，存在无穷多组不同组织分布给出相同投影。'
          },
          {
            title: '第 4 步：从理论可逆到工程可用——病态系统与条件数 κ(A)',
            bodyHtml:
              '数学上 <span class="math">det(A) = 0.02 ≠ 0</span> 确实可逆，但如果两列几乎平行（如 CT 射线角度过于接近），条件数 <span class="math">κ(A) = σ<sub>max</sub> / σ<sub>min</sub></span> 会非常大：',
            formulaHtml:
              '<span class="frac"><span class="num">‖Δx‖</span><span class="den">‖x‖</span></span> ≤ κ(A) · <span class="frac"><span class="num">‖Δb‖</span><span class="den">‖b‖</span></span>',
            takeaway: '即便探测器仅有 ±0.02 的微弱噪声 Δb，病态逆矩阵也会把它放大几十倍，让重建图像满屏伪影。'
          }
        ],
        examMustKnow: [
          {
            title: '行列式乘积与数乘公式（必考易错）',
            formulaHtml: 'det(AB) = det(A)·det(B)，&nbsp; det(kA) = k<sup>n</sup> det(A)，&nbsp; det(A<sup>−1</sup>) = 1 / det(A)',
            note: '千万别把 n 阶方阵的 det(kA) 错写成 k·det(A)！每一行都提一个 k，共提 n 次。'
          },
          {
            title: '逆矩阵穿脱原则',
            formulaHtml: '(AB)<sup>−1</sup> = B<sup>−1</sup>A<sup>−1</sup>',
            note: '先撤销后做的 A，再撤销先做的 B。'
          }
        ]
      },
      lab: {
        title: '交互实验：行列式面积塌缩 + 简版 CT 射线投影重建',
        instructions: '上方切换或拖动 2×2 矩阵观察平行四边形面积 det(A) 与逆矩阵数值爆炸；下方在 2×2 CT 体素重建实验中切换“良态 / 近奇异病态 / 欠定退化”并叠加微小探测器噪声，实时检验 Ax = b 的重建误差。'
      },
      pitfalls: [
        {
          question: '同学常问：“det(A) = 0 时，方程组 Ax = b 一定是无解吗？”',
          answerHtml:
            '<strong>不一定！</strong> det(A) = 0 只说明“没有唯一解”，实际分两种情况：若 b 恰好落在 A 的列空间里（增广矩阵秩 = 系数矩阵秩），则有<strong>无穷多解</strong>（就像缺少斜角扫描的 CT，多组图像对应同一投影）；若 b 不在列空间里（例如加入不一致噪声），则<strong>无解</strong>。'
        },
        {
          question: '高频误区：“det(A) 很小（比如 0.001）就一定说明矩阵很病态吗？”',
          answerHtml:
            '不完全等价！例如把单位阵整体缩小 0.1 倍得到 0.1·I₃，它的 det = 0.001 很小，但三列依然互相垂直，条件数 κ = 1 非常良态。真正的病态是“某些方向被压得很扁而另一些方向没压扁”（即奇异值比值 κ = σ_max/σ_min 很大）。'
        }
      ],
      quizzes: [
        {
          id: 'm2_q1',
          tier: '基础概念',
          promptHtml: '若 2×2 矩阵 <span class="math">A</span> 的行列式 <span class="math">det(A) = −3</span>，则它对二维平面上面积为 4 的肿瘤轮廓区域做线性变换后，新区域的面积与定向是？',
          options: [
            '面积变为 12，且发生镜像翻转（定向反转）',
            '面积变为 −12，说明图形消失',
            '面积变为 4/3，定向不变',
            '面积不变，仅旋转了 180°'
          ],
          answerIndex: 0,
          hint1Html: '面积一定是非负数，所以看 |det(A)|；行列式的负号代表什么几何操作？',
          hint2Html: '新面积 = |det(A)| × 原面积 = 3 × 4 = 12；负号意味着右手系变为左手系（镜像翻转）。',
          explanationHtml: '|det(A)| = 3 表示面积放大 3 倍（4 → 12），负号表示空间经历了一次反射（镜像翻转）。'
        },
        {
          id: 'm2_q2',
          tier: '线代计算',
          promptHtml: '设 <span class="math">A</span> 为 3 阶方阵且 <span class="math">det(A) = 2</span>，则 <span class="math">det(3A<sup>−1</sup>)</span> 等于？',
          options: [
            '3 / 2',
            '9 / 2',
            '27 / 2',
            '6'
          ],
          answerIndex: 2,
          hint1Html: '注意 A 是 3 阶方阵！常数 3 提出行列式外时要带几次方？',
          hint2Html: 'det(3A⁻¹) = 3³ · det(A⁻¹) = 27 × (1 / det(A)) = 27 / 2。',
          explanationHtml: 'n 阶方阵满足 det(kM) = kⁿ det(M)。这里 n = 3，故 det(3A⁻¹) = 3³ · (1/2) = 27/2。这是期末最经典失分点！'
        },
        {
          id: 'm2_q3',
          tier: '医学AI迁移',
          promptHtml: '在 2×2 体素 CT 重建中，若只采集两条水平射线（x₁+x₂, x₃+x₄）和两条垂直射线（x₁+x₃, x₂+x₄），为什么无法唯一确定每个体素的密度？',
          options: [
            '因为方程个数只有 3 个，少于未知数个数',
            '因为第 4 个方程可由前 3 个线性表出（行1+行2−列1=列2），rank(A)=3 < 4，矩阵奇异',
            '因为 CT 射线系数全是正数，无法求逆',
            '因为水平和垂直射线必须加权平均'
          ],
          answerIndex: 1,
          hint1Html: '把前两行相加（四个体素总和），再减去第 3 行（左列和），你会得到什么？',
          hint2Html: '(x₁+x₂) + (x₃+x₄) − (x₁+x₃) = x₂ + x₄，正好是第 4 行！说明有 1 个冗余方程，秩只有 3。',
          explanationHtml: '4 个方程中存在线性相关性，rank(A)=3 < 4，det(A)=0。事实上，给 (x₁, x₄) 同时加 δ、给 (x₂, x₃) 同时减 δ，四条投影读数完全不变，必须补拍斜角射线才能打破奇异性。'
        }
      ],
      feynman: {
        prompt: '请用自己的话向同学解释：为什么说“det(A) = 0 时信息丢失无法求逆”，并结合 CT 扫描说明为什么近奇异矩阵怕噪声？',
        rubric: [
          '说出 det(A)=0 对应几何面积压扁降维，不同输入被映到同一个输出，故无法唯一倒推',
          '解释 A⁻¹ 公式分母含 det(A)（或最小奇异值极小），近奇异时系数剧烈放大',
          '联系 CT：探测器的微小读数误差 Δb 经病态 A⁻¹ 放大后导致重建图像失真'
        ]
      }
    },

    /* =====================================================================
       MODULE 3: 向量空间、秩与最小二乘投影
       ===================================================================== */
    {
      id: 'm3',
      code: 'M3',
      shortTitle: '向量空间、秩与最小二乘',
      title: '向量空间、秩与最小二乘投影',
      subtitle: '线性无关、列空间、秩与正交投影法方程',
      examTag: '线代主线：Rank、Col(A) 与 AᵀA x̂ = Aᵀb',
      aiTag: '医学 AI：生理指标回归与投影去噪',
      duration: '15–20 分钟',
      intuition: {
        hookTitle: '临床采样 100 位患者的心率与血压，方程比未知数多得多，为什么“无解”反而是机器学习的起点？',
        lead: '真实生理数据一定带有个体差异和传感器噪声，8 个样本点不可能严格落在同一条直线上——也就是观测向量 b 不在设计矩阵 A 的列空间 Col(A) 里，Ax = b 严格无解！最小二乘法做的事极其优雅：把 b 垂直投影到 Col(A) 上，找到离 b 最近的那条“影子直线”。',
        bridge: [
          {
            label: '大一下线代考点',
            text: '矩阵的秩 rank(A) 是真正线性无关的列（有效信息维度）个数；当 Ax = b 无解时，最优解 x̂ 满足残差 e = b − Ax̂ 垂直于整个列空间，即法方程 AᵀAx̂ = Aᵀb。'
          },
          {
            label: '医学 AI 底层直觉',
            text: '线性回归、岭回归（L2 正则化解救共线特征降秩）以及生理信号基线去噪，本质都是高维空间里的正交投影。'
          }
        ]
      },
      board: {
        steps: [
          {
            title: '第 1 步：列空间 Col(A) 与秩 Rank 的几何意义',
            bodyHtml:
              '所有形如 <span class="math">A<b>x</b></span> 的输出向量张成子空间 <span class="math">Col(A)</span>。矩阵的<strong>秩 rank(A)</strong> 就是这组列向量里“真正独立、不冗余”的维度数。如果某个特征列是另一列的倍数（多重共线性），它不增加任何新维度，矩阵就会<strong>降秩</strong>。',
            formulaHtml: 'rank(A) = dim(Col(A)) ≤ min(m, n)',
            takeaway: '做临床建模时，如果同时把“身高(cm)”和“身高(m)”塞进特征矩阵，列数变成 3，但秩依然是 2！'
          },
          {
            title: '第 2 步：无解时如何找最近点？——垂线段最短！',
            bodyHtml:
              '样本数 <span class="math">m</span> 远大于参数数 <span class="math">n</span>，观测值 <span class="math"><b>b</b></span> 悬在列空间 <span class="math">Col(A)</span> 之外。我们要找 <span class="math"><b>p</b> = A<b>x̂</b> ∈ Col(A)</span> 使误差长度 <span class="math">‖<b>b</b> − A<b>x̂</b>‖<sub>2</sub></span> 最小。几何上，从点到平面的最短连线必定<strong>垂直于该平面</strong>：',
            formulaHtml: '<b>e</b> = <b>b</b> − A<b>x̂</b> &nbsp;⊥&nbsp; Col(A)',
            takeaway: '残差向量 e 必须和 A 的每一列都垂直（点积为 0），这正是“最小二乘”四个字背后的几何灵魂。'
          },
          {
            title: '第 3 步：一行代数导出法方程（Normal Equations）',
            bodyHtml:
              '“<span class="math"><b>e</b></span> 与 <span class="math">A</span> 的每一列点积为 0” 用矩阵乘法写出来，就是 <span class="math">A<sup>T</sup><b>e</b> = <b>0</b></span>。代入 <span class="math"><b>e</b> = <b>b</b> − A<b>x̂</b></span>：',
            formulaHtml: 'A<sup>T</sup>(<b>b</b> − A<b>x̂</b>) = <b>0</b> &nbsp;⇒&nbsp; A<sup>T</sup>A<b>x̂</b> = A<sup>T</sup><b>b</b>',
            takeaway: '当 A 列满秩（rank(A) = n）时，对称方阵 AᵀA 一定可逆，从而唯一解出 x̂ = (AᵀA)⁻¹Aᵀb。'
          },
          {
            title: '第 4 步：共线特征为什么炸毁 (AᵀA)⁻¹？',
            bodyHtml:
              '若加入了冗余共线列（如新增特征 <span class="math">x<sub>2</sub> = 2x<sub>1</sub></span>），则 <span class="math">rank(A<sup>T</sup>A) = rank(A) < n</span>，导致 <span class="math">det(A<sup>T</sup>A) = 0</span>，法方程失去唯一解！工程上通过剔除共线特征或加岭回归项 <span class="math">(A<sup>T</sup>A + λI)<sup>−1</sup></span> 修复。',
            formulaHtml: 'rank(A<sup>T</sup>A) = rank(A)',
            takeaway: '重要考试结论：AᵀA 可逆 ⇔ A 列满秩（列向量线性无关）。'
          }
        ],
        examMustKnow: [
          {
            title: '正交投影与法方程',
            formulaHtml: 'A<sup>T</sup>A<b>x̂</b> = A<sup>T</sup><b>b</b>，&nbsp; 投影矩阵 P = A(A<sup>T</sup>A)<sup>−1</sup>A<sup>T</sup>',
            note: '投影矩阵满足 P² = P（投影两次不变）且 Pᵀ = P（对称）。'
          },
          {
            title: '秩的关键性质',
            formulaHtml: 'rank(A) = rank(A<sup>T</sup>) = rank(A<sup>T</sup>A) = rank(AA<sup>T</sup>)',
            note: '判断 AᵀA 是否可逆时，直接看 A 是否列满秩即可，无需硬乘出来再算行列式！'
          }
        ]
      },
      lab: {
        title: '交互实验：生理数据最小二乘拟合、正交投影与共线降秩',
        instructions: '在左侧散点图上直接拖动任意样本点（或点击空白处添加点、右键/按钮删除末点），实时观察最优拟合线、残差竖线、右图 3D 风格列空间正交投影以及验证值 ‖Aᵀe‖ ≈ 0。勾选“注入共线特征 2x”立刻体验降秩与 det(AᵀA)=0！'
      },
      pitfalls: [
        {
          question: '同学常问：“线性回归拟合的是直线，为什么叫‘最小二乘’而不叫‘最小绝对值’？”',
          answerHtml:
            '误差平方和 ‖b − Ax‖² 正好是欧氏距离的平方！在欧氏空间里，距离最短等价于<strong>正交投影</strong>，能直接得到线性解析解 AᵀAx̂ = Aᵀb，而且处处可导、计算极快。最小绝对值（L1）则没有闭合线性方程解。'
        },
        {
          question: '高频误区：“Aᵀe = 0 是不是说残差 e 的每个分量都等于 0？”',
          answerHtml:
            '不是！只有当所有样本点完美共线时 e 才是零向量。通常 e ≠ 0，但 e 与设计矩阵的每一列点积为 0：对直线拟合 [1, x] 来说，第 1 列是全 1 向量，所以 <strong>∑eᵢ = 0</strong>（正负残差抵消）；第 2 列是 x，所以 <strong>∑xᵢeᵢ = 0</strong>（残差与特征不相关）。'
        }
      ],
      quizzes: [
        {
          id: 'm3_q1',
          tier: '基础概念',
          promptHtml: '用矩阵 <span class="math">A</span>（m×n，m > n）对观测向量 <span class="math"><b>b</b></span> 做最小二乘拟合得到 <span class="math"><b>x̂</b></span>，则残差向量 <span class="math"><b>e</b> = <b>b</b> − A<b>x̂</b></span> 必然满足？',
          options: [
            'e = 0',
            'e 位于 A 的列空间 Col(A) 之内',
            'e 与 A 的每一列都正交，即 Aᵀe = 0',
            'e 与观测向量 b 正交，即 bᵀe = 0'
          ],
          answerIndex: 2,
          hint1Html: '最短距离是从 b 向列空间 Col(A) 作垂线，垂足是 p = Ax̂，垂线段是 e = b − p。',
          hint2Html: '垂线段垂直于整个列空间 Col(A)，即与张成 Col(A) 的每一列向量点积为 0，写成矩阵形式是 Aᵀe = 0（注意 bᵀe = (p+e)ᵀe = ‖e‖² ≠ 0）。',
          explanationHtml: '正交投影的核心性质就是残差 e ⊥ Col(A)，即 Aᵀe = 0。注意 e 垂直于投影 p = Ax̂，而不是垂直于原向量 b。'
        },
        {
          id: 'm3_q2',
          tier: '线代计算',
          promptHtml: '已知 5×3 矩阵 <span class="math">A</span> 的第 3 列等于第 1 列加上 2 倍第 2 列（前两列线性无关），则 <span class="math">rank(A<sup>T</sup>A)</span> 为多少？法方程 <span class="math">A<sup>T</sup>A<b>x̂</b> = A<sup>T</sup><b>b</b></span> 是否有唯一解？',
          options: [
            'rank = 3，有唯一解',
            'rank = 2，无唯一解（AᵀA 奇异）',
            'rank = 5，有唯一解',
            'rank = 2，但 AᵀA 一定可逆'
          ],
          answerIndex: 1,
          hint1Html: '先数出 A 有几列真正线性无关，再利用恒等式 rank(AᵀA) = rank(A)。',
          hint2Html: '第 3 列冗余，所以 rank(A) = 2。因此 3×3 方阵 AᵀA 的秩也是 2 < 3，行列式为 0，不可逆！',
          explanationHtml: 'rank(AᵀA) = rank(A) = 2 < 3，说明 3×3 矩阵 AᵀA 降秩奇异，法方程存在无穷多组最小二乘解（虽然投影 p = Ax̂ 仍然唯一）。'
        },
        {
          id: 'm3_q3',
          tier: '医学AI迁移',
          promptHtml: '构建糖尿病风险线性模型时，特征矩阵同时包含“体重(kg)”、“身高(m)”和“体重(斤)（=2×体重kg）”。训练普通最小二乘时遇到矩阵奇异报错，最直接的线性代数修复思路是？',
          options: [
            '增加更多患者的样本行数 m',
            '把观测标签 b 全部乘以 2',
            '剔除线性相关冗余列（使 A 列满秩）或在 AᵀA 对角线加 λI（岭回归）',
            '把矩阵 A 转置后再求逆'
          ],
          answerIndex: 2,
          hint1Html: '增加样本行数 m 能消除第 1 列和第 3 列之间的恒等倍数关系吗？',
          hint2Html: '无论加多少行，体重(斤) 永远等于 2×体重(kg)，列秩永远缺 1。必须删掉冗余列，或通过岭回归 AᵀA + λI 把 0 特征值抬升到 λ > 0。',
          explanationHtml: '多重共线性导致列不满秩，增加样本数无法修复。删除冗余特征恢复列满秩，或加入 L2 正则项（岭回归 AᵀA + λI 严格正定可逆）是医学统计与机器学习的标准解法。'
        }
      ],
      feynman: {
        prompt: '请用大白话讲清楚：为什么最小二乘的本质是“把观测点投影到列空间”，以及“Aᵀe = 0”在直觉上说了件什么事？',
        rubric: [
          '说明所有模型预测值 Ax 构成一个子空间 Col(A)，含噪数据 b 落在这个空间外面',
          '说明要让误差最短，必须作垂线，因此残差向量 e 垂直于列空间',
          '把 Aᵀe = 0 翻译成“残差与每个特征列都不相关（点积为 0）”'
        ]
      }
    },

    /* =====================================================================
       MODULE 4: 特征值与特征向量
       ===================================================================== */
    {
      id: 'm4',
      code: 'M4',
      shortTitle: '特征值与特征向量',
      title: '特征值与特征向量',
      subtitle: 'Av = λv、对角化、矩阵幂 Aᵏx 与稳定性',
      examTag: '线代主线：特征方程、对角化与 Aᵏ',
      aiTag: '医学 AI：图像主方向与梯度爆炸/消失',
      duration: '15–20 分钟',
      intuition: {
        hookTitle: '深度神经网络连乘几十层权重矩阵，为什么梯度不是瞬间炸飞就是彻底归零？',
        lead: '当你用矩阵 A 反复变换一个向量（就像深度网络/RNN 连续传播 k 层，算出 Aᵏx），绝大多数向量会被又转又拉、轨迹杂乱无章；但存在几条神奇的“轴线”——落在上面的向量方向纹丝不动，只做纯缩放 λ 倍！顺着这些特征方向看，复杂的矩阵幂 Aᵏ 瞬间退化成中学就会算的标量幂 λᵏ。',
        bridge: [
          {
            label: '大一下线代考点',
            text: '满足 Av = λv（v ≠ 0）的标量 λ 与方向 v 是特征值与特征向量；通过 det(A − λI) = 0 求解；若有 n 个线性无关特征向量，可相似对角化 A = PΛP⁻¹，秒算 Aᵏ = PΛᵏP⁻¹。'
          },
          {
            label: '医学 AI 底层直觉',
            text: '① 深度网络连续反向传播中，最大特征值 |λ|_max > 1 导致梯度爆炸，|λ|_max < 1 导致梯度消失；② 医学图像局部结构张量/Hessian 矩阵的特征方向直接标出血管走向与肿瘤主轴。'
          }
        ]
      },
      board: {
        steps: [
          {
            title: '第 1 步：几何定义——变换后“不偏航”的特殊方向',
            bodyHtml:
              '一般向量 <b>x</b> 经过矩阵 <span class="math">A</span> 后方向会发生偏转；而<strong>特征向量 <b>v</b> (≠ <b>0</b>)</strong> 经过 <span class="math">A</span> 后仍留在自己所在的直线上，仅仅按比例伸缩 <span class="math">λ</span> 倍：',
            formulaHtml: 'A<b>v</b> = λ<b>v</b> &nbsp;⇔&nbsp; (A − λI)<b>v</b> = <b>0</b>',
            takeaway: 'λ > 1 沿原方向拉长，0 < λ < 1 缩短，λ < 0 反向翻转，λ = 0 直接压回原点。'
          },
          {
            title: '第 2 步：特征多项式与 2×2 速算口诀（迹与行列式）',
            bodyHtml:
              '要使齐次方程 <span class="math">(A − λI)<b>v</b> = <b>0</b></span> 有非零解 <b>v</b>，系数矩阵必须奇异：',
            formulaHtml: 'det(A − λI) = 0 &nbsp;⇒&nbsp; λ² − tr(A)·λ + det(A) = 0',
            takeaway: '超级好用验算口诀：所有特征值之和 = 矩阵主对角线之和（迹 tr(A)）；所有特征值之积 = 行列式 det(A)！考试算完特征值花 3 秒就能验算对错。'
          },
          {
            title: '第 3 步：相似对角化与矩阵幂 Aᵏ 的威力',
            bodyHtml:
              '如果 <span class="math">A</span> 有 n 个线性无关特征向量拼成矩阵 <span class="math">P</span>，则 <span class="math">A = PΛP<sup>−1</sup></span>（Λ 是特征值构成的对角阵）。连续作用 k 次，中间的 <span class="math">P<sup>−1</sup>P</span> 全部抵消：',
            formulaHtml: 'A<sup>k</sup> = P Λ<sup>k</sup> P<sup>−1</sup> = P <span class="mat"><span class="mat-grid" style="--cols:2"><span>λ<sub>1</sub><sup>k</sup></span><span>0</span><span>0</span><span>λ<sub>2</sub><sup>k</sup></span></span></span> P<sup>−1</sup>',
            takeaway: '只要把初始向量 x 拆成特征向量的组合 x = c₁v₁ + c₂v₂，就有 Aᵏx = c₁λ₁ᵏv₁ + c₂λ₂ᵏv₂！'
          },
          {
            title: '第 4 步：从 λᵏ 看透梯度爆炸、梯度消失与复特征值旋转',
            bodyHtml:
              '当迭代层数 <span class="math">k → ∞</span> 时，命运完全由最大模特征值 <span class="math">|λ|<sub>max</sub></span> 决定：',
            formulaHtml:
              '|λ|<sub>max</sub> > 1 ⇒ 指数发散（梯度爆炸）；&nbsp; |λ|<sub>max</sub> < 1 ⇒ 衰减归零（梯度消失）；&nbsp; 复特征值 α ± βi ⇒ 螺旋旋转震荡',
            takeaway: '这就是为什么 ResNet 残差连接 y = x + F(x) 相当于把雅可比矩阵特征值稳在 1 附近，从而让百层医学影像网络能稳定训练！'
          }
        ],
        examMustKnow: [
          {
            title: '迹与行列式双验算定理（期末送分神器）',
            formulaHtml: '∑ λ<sub>i</sub> = tr(A) = ∑ a<sub>ii</sub>，&nbsp; ∏ λ<sub>i</sub> = det(A)',
            note: '选择题常直接问某矩阵特征值乘积或和，甚至不需要解特征方程就能秒杀！'
          },
          {
            title: '特征向量不可为零向量',
            formulaHtml: 'A<b>v</b> = λ<b>v</b> 要求 <b>v</b> ≠ <b>0</b>；但特征值 λ 可以等于 0（当且仅当 A 奇异）',
            note: '千万别混淆：λ = 0 合法（说明 det(A)=0），但 v = 0 永远不是特征向量。'
          }
        ]
      },
      lab: {
        title: '交互实验：特征方向实时锁定 + 矩阵幂 Aᵏx 梯度动力学',
        instructions: '拖动左侧画布上的蓝色输入向量 x 旋转一周，观察红色输出 Ax：当 x 扫过紫色虚线特征轴时，Ax 与 x 严格共线并触发“特征方向锁定”高亮！拖动右侧步进滑块 k = 1..12，并切换“梯度爆炸 / 梯度消失 / 复特征值旋转”预设，直观看见轨迹如何发散、塌缩或螺旋。'
      },
      pitfalls: [
        {
          question: '同学常问：“纯旋转矩阵（比如旋转 45°）为什么没有实特征向量？”',
          answerHtml:
            '想想几何含义：除了旋转 0° 或 180°，平面上<strong>每一根非零向量都会被转偏 45°</strong>，没有任何一根实向量能留在自己原本的直线上！代数上对应特征方程判别式 Δ < 0，解出共轭复特征值 e<sup>±iθ</sup> = cos θ ± i sin θ。'
        },
        {
          question: '高频误区：“重根特征值是不是一定不能相似对角化？”',
          answerHtml:
            '<strong>不一定！</strong>能否对角化取决于“每个重根的几何重数（线性无关特征向量个数）是否等于代数重数”。例如 2I 具有二重特征值 λ=2，但它本身就已经是对角阵（整个平面都是特征向量）；而剪切阵 [[1, 1], [0, 1]] 只有 1 条特征轴，缺少第 2 根独立特征向量，才是不可对角化的“亏损矩阵”。'
        }
      ],
      quizzes: [
        {
          id: 'm4_q1',
          tier: '基础概念',
          promptHtml: '关于矩阵 <span class="math">A</span> 的特征值 <span class="math">λ</span> 与特征向量 <span class="math"><b>v</b></span>，下列说法<strong>正确</strong>的是？',
          options: [
            '零向量是任何矩阵的特征向量',
            '可逆矩阵一定没有 λ = 0 的特征值',
            '特征向量乘以常数 3 后不再是特征向量',
            '2×2 实矩阵一定至少有 1 个实特征值'
          ],
          answerIndex: 1,
          hint1Html: '回忆特征值乘积等于什么？如果有一个 λ = 0，det(A) 会变成多少？',
          hint2Html: 'det(A) = ∏λᵢ。若 A 可逆则 det(A) ≠ 0，故所有特征值均不为 0。旋转 90° 的 2×2 矩阵没有实特征值；非零倍数的 cv 仍是同一 λ 的特征向量。',
          explanationHtml: 'A 可逆 ⇔ det(A) ≠ 0 ⇔ 0 不是 A 的特征值。选项 A 错在特征向量要求非零；选项 C 错在特征向量张成子空间，任意非零数乘仍是特征向量；选项 D 忽略了复特征值。'
        },
        {
          id: 'm4_q2',
          tier: '线代计算',
          promptHtml: '已知 2×2 矩阵 <span class="math">A = [[3, 1], [1, 3]]</span>，它的两个特征值分别是？',
          options: [
            'λ₁ = 3, λ₂ = 3',
            'λ₁ = 4, λ₂ = 2',
            'λ₁ = 5, λ₂ = 1',
            'λ₁ = 4, λ₂ = −2'
          ],
          answerIndex: 1,
          hint1Html: '先用“迹与行列式”速算口诀：λ₁ + λ₂ = tr(A)，λ₁ · λ₂ = det(A)。',
          hint2Html: 'tr(A) = 3 + 3 = 6，det(A) = 3×3 − 1×1 = 8。哪两个数加起来是 6、乘起来是 8？',
          explanationHtml: '由 λ₁+λ₂ = 6 且 λ₁λ₂ = 8，瞬间得出 λ₁ = 4（对应 v₁=[1,1]ᵀ）和 λ₂ = 2（对应 v₂=[1,−1]ᵀ），而且实对称矩阵的不同特征向量互相垂直！'
        },
        {
          id: 'm4_q3',
          tier: '医学AI迁移',
          promptHtml: '在一个简化的 20 层循环神经网络中，隐藏状态每一步按 <span class="math"><b>h</b><sub>t</sub> = W<b>h</b><sub>t−1</sub></span> 演化，权重矩阵 <span class="math">W</span> 的两个特征值为 <span class="math">λ<sub>1</sub> = 0.65, λ<sub>2</sub> = 0.40</span>。经过 20 步反向传播后最可能出现什么现象？',
          options: [
            '梯度指数级爆炸至 NaN',
            '梯度呈指数衰减（0.65²⁰ ≈ 0.00018），引发梯度消失，远期病史信号丢失',
            '隐藏状态做无衰减的周期性旋转震荡',
            '特征值之和大于 1，所以信号稳定放大'
          ],
          answerIndex: 1,
          hint1Html: '矩阵幂 Wᵏ 的幅度由特征值的 k 次方 λᵏ 决定，不是由特征值之和决定。',
          hint2Html: '最大模特征值 |λ|_max = 0.65 < 1，连续自乘 20 次后 0.65²⁰ < 2×10⁻⁴，梯度几乎衰减殆尽。',
          explanationHtml: '连乘稳定性看谱半径 ρ(W) = max|λᵢ|。这里 max|λᵢ| = 0.65 < 1，长序列反向传播必然发生梯度消失；若 max|λᵢ| > 1（如 1.35）则会梯度爆炸。'
        }
      ],
      feynman: {
        prompt: '请用大白话向同学解释：什么是矩阵的特征方向？为什么用它能一眼看穿“连续乘 10 次矩阵 A¹⁰x”会不会爆炸或归零？',
        rubric: [
          '解释特征向量在矩阵变换下不改变方向，只做 λ 倍伸缩',
          '说明把输入拆到特征方向上后，连乘 k 次就变成各自的标量幂 λᵏ',
          '清晰区分 |λ|>1 发散（爆炸）、|λ|<1 归零（消失）与复特征值旋转'
        ]
      }
    },

    /* =====================================================================
       MODULE 5: 对称矩阵、正交分解与 SVD
       ===================================================================== */
    {
      id: 'm5',
      code: 'M5',
      shortTitle: '对称矩阵、正交分解与 SVD',
      title: '对称矩阵、正交分解与 SVD',
      subtitle: '正交对角化、A = UΣVᵀ、低秩近似与 LoRA',
      examTag: '线代主线：实对称谱定理与奇异值分解',
      aiTag: '医学 AI：影像压缩去噪 & 大模型 LoRA',
      duration: '18–25 分钟',
      intuition: {
        hookTitle: '为什么几百亿参数的医学大模型，只用“两个细长小矩阵 B·A”就能微调出专科能力？',
        lead: '一张 32×32 的脑部 MRI 或一个 4096×4096 的大模型权重矩阵，表面上密密麻麻存着成千上万个数，但真正承载核心解剖结构或知识增量的“有效秩”往往很低！奇异值分解（SVD）像一把解剖刀，把任意矩阵拆成按能量从大到小排列的秩-1 图层叠加：保留前 k 层就能压缩去噪，这正是大模型低秩微调（LoRA）的数学根基。',
        bridge: [
          {
            label: '大一下线代考点',
            text: '实对称矩阵必有实特征值，且可正交对角化 S = QΛQᵀ；任意 m×n 矩阵 A 可借对称矩阵 AᵀA 做奇异值分解 A = UΣVᵀ，其中奇异值 σᵢ = √λᵢ(AᵀA)。'
          },
          {
            label: '医学 AI 底层直觉',
            text: '① CT/MRI 低秩截断保留主要解剖轮廓（大 σᵢ）同时滤掉高频随机噪声（小 σᵢ）；② LoRA 用低秩增量 ΔW = B·A 替代全参数更新，显存与训练成本暴降 90%+。'
          }
        ]
      },
      board: {
        steps: [
          {
            title: '第 1 步：实对称矩阵的完美性质——谱定理（考试压轴）',
            bodyHtml:
              '若实矩阵满足 <span class="math">S<sup>T</sup> = S</span>，它永远不会出现复特征值，也不会“亏损”不可对角化，更妙的是不同特征值的特征向量<strong>天然互相正交</strong>，可以找到正交矩阵 <span class="math">Q</span>（<span class="math">Q<sup>T</sup>Q = I</span>）使之正交对角化：',
            formulaHtml: 'S = Q Λ Q<sup>T</sup> &nbsp;（因为正交阵满足 Q<sup>−1</sup> = Q<sup>T</sup>）',
            takeaway: '几何意义：任何实对称矩阵的本质只是“先旋转对齐正交主轴（Qᵀ）→ 沿各轴独立缩放（Λ）→ 再旋转回去（Q）”。'
          },
          {
            title: '第 2 步：把任意长方形矩阵推广为 SVD：A = UΣVᵀ',
            bodyHtml:
              '一般医学图像或权重矩阵 <span class="math">A</span>（m×n）既不对称也不一定是方阵，但 <span class="math">A<sup>T</sup>A</span> 永远是半正定实对称方阵！对它正交对角化得到右奇异向量 <span class="math">V</span> 和奇异值 <span class="math">σ<sub>i</sub> = √λ<sub>i</sub> ≥ 0</span>，再令 <span class="math"><b>u</b><sub>i</sub> = A<b>v</b><sub>i</sub> / σ<sub>i</sub></span>，便得完整 SVD：',
            formulaHtml:
              'A = U Σ V<sup>T</sup> = ∑<sub>i=1</sub><sup>r</sup> σ<sub>i</sub> <b>u</b><sub>i</sub> <b>v</b><sub>i</sub><sup>T</sup> &nbsp;（σ<sub>1</sub> ≥ σ<sub>2</sub> ≥ … ≥ σ<sub>r</sub> > 0）',
            takeaway: '每一项 σᵢ uᵢ vᵢᵀ 都是一张“秩为 1 的基础图像/图层”，按重要程度 σᵢ 从大到小排好队！'
          },
          {
            title: '第 3 步：Eckart-Young 低秩最优近似与 Frobenius 能量占比',
            bodyHtml:
              '只保留前 <span class="math">k</span> 个最大奇异值重构 <span class="math">A<sub>k</sub> = ∑<sub>i=1</sub><sup>k</sup> σ<sub>i</sub><b>u</b><sub>i</sub><b>v</b><sub>i</sub><sup>T</sup></span>，它是在所有秩 ≤ k 矩阵中误差最小的<strong>全局最优近似</strong>。总能量等于奇异值平方和：',
            formulaHtml:
              '‖A‖<sub>F</sub><sup>2</sup> = ∑<sub>i=1</sub><sup>r</sup> σ<sub>i</sub><sup>2</sup>，&nbsp; 前 k 项能量占比 = <span class="frac"><span class="num">∑<sub>i=1</sub><sup>k</sup> σ<sub>i</sub><sup>2</sup></span><span class="den">∑<sub>i=1</sub><sup>r</sup> σ<sub>i</sub><sup>2</sup></span></span>',
            takeaway: '医学图像的解剖主体集中在少数大 σᵢ，随机高斯噪声则均匀铺在尾部小 σᵢ 上；截断到 k ≈ 6–10 既能大幅压缩，又能顺手去噪！'
          },
          {
            title: '第 4 步：从 SVD 直通大模型 LoRA 微调原理',
            bodyHtml:
              '冻结预训练医学大模型的原权重 <span class="math">W<sub>0</sub></span>（d×d），假设专科微调所需的权重增量 <span class="math">ΔW</span> 近似是低秩的（秩 r ≪ d），直接用两个细长矩阵相乘来参数化：',
            formulaHtml: 'W = W<sub>0</sub> + ΔW = W<sub>0</sub> + B A &nbsp;（B: d×r, &nbsp; A: r×d，参数量从 d² 降至 2dr）',
            takeaway: '当 d = 4096、r = 8 时，参数量压缩比高达 2×4096×8 / 4096² = 0.39%，这就是单张消费级显卡就能微调医疗大模型的数学魔法！'
          }
        ],
        examMustKnow: [
          {
            title: '正交矩阵的黄金等价性质',
            formulaHtml: 'Q<sup>T</sup>Q = I ⇔ Q<sup>−1</sup> = Q<sup>T</sup> ⇔ 各列是标准正交基 ⇔ 保持长度与夹角不变 ‖Q<b>x</b>‖ = ‖<b>x</b>‖',
            note: '实对称矩阵做正交对角化步骤：求特征值 → 求特征向量 → 重根内施密特正交化 → 全部单位化拼成 Q。'
          },
          {
            title: 'SVD 奇异值与 AᵀA 特征值关系',
            formulaHtml: 'σ<sub>i</sub>(A) = √λ<sub>i</sub>(A<sup>T</sup>A)，&nbsp; rank(A) = 非零奇异值个数',
            note: '注意奇异值永远非负，且满秩 SVD 保留原矩阵 100% 信息。'
          }
        ]
      },
      lab: {
        title: '交互实验：32×32 医学影像真实 SVD 实时压缩、去噪与 LoRA 类比',
        instructions: '本实验在你的浏览器本地运行真实数值 Jacobi SVD 分解 32×32 颅脑 MRI / 胸部 CT 仿真切片。拖动秩滑块 k (1–32) 实时对比原图、秩-k 重建图、残差热图、奇异值衰减曲线与能量占比；勾选“叠加扫描噪声”亲自验证低秩截断的神奇去噪效果！'
      },
      pitfalls: [
        {
          question: '同学常问：“奇异值 σᵢ 和特征值 λᵢ 到底有什么区别？”',
          answerHtml:
            '① 特征值只对<strong>方阵</strong>有定义，且可能是负数甚至复数；② 奇异值对<strong>任意 m×n 长方形矩阵</strong>都有定义，且永远是<strong>非负实数</strong>（σᵢ ≥ 0）。只有当 A 是对称半正定方阵时，奇异值才恰好等于特征值；若 A 是对称但含负特征值，则 σᵢ = |λᵢ|。'
        },
        {
          question: '高频误区：“在加噪 MRI 上，把秩 k 拖到满秩 32，重建图像是不是越清晰？”',
          answerHtml:
            '<strong>恰恰相反！</strong>当输入图像本身含噪时，把 k 拉到 32 会把高频噪声也 100% 原样重建回来；而停在中间最佳秩（如 k = 6–10）时，信号能量已恢复 >95%，同时丢弃了后 22 个主要装着噪声的微小奇异值，重建图反而比含噪原图更接近干净真值！'
        }
      ],
      quizzes: [
        {
          id: 'm5_q1',
          tier: '基础概念',
          promptHtml: '对于任意实对称矩阵 <span class="math">S</span>（<span class="math">S<sup>T</sup> = S</span>），下列性质<strong>必定成立</strong>的是？',
          options: [
            '所有特征值都严格大于 0',
            '对应于不同特征值的特征向量必然互相正交',
            '一定可逆（det(S) ≠ 0）',
            '矩阵的所有元素都必须非负'
          ],
          answerIndex: 1,
          hint1Html: '实对称矩阵可以有 0 或负特征值（例如 [[1,0],[0,−1]] 或零矩阵），但不同特征值对应的特征向量满足什么几何关系？',
          hint2Html: '设 Sv₁=λ₁v₁, Sv₂=λ₂v₂ (λ₁≠λ₂)，利用 Sᵀ=S 得 λ₁(v₁ᵀv₂) = (Sv₁)ᵀv₂ = v₁ᵀSv₂ = λ₂(v₁ᵀv₂)，故 v₁ᵀv₂ = 0。',
          explanationHtml: '实对称矩阵谱定理的核心结论之一是“不同特征值对应的特征向量必正交”，且特征值必为实数（但不保证为正或非零）。'
        },
        {
          id: 'm5_q2',
          tier: '线代计算',
          promptHtml: '一张 <span class="math">32 × 32</span> 图像矩阵（共 1024 个数值）用 SVD 保留前 <span class="math">k = 4</span> 项近似（存储 4 个奇异值、U 的前 4 列和 V 的前 4 列），一共需要存储多少个实数？',
          options: [
            '4 个',
            '4 × (32 + 32 + 1) = 260 个（约压缩至原来的 25.4%）',
            '4 × 32 = 128 个',
            '32 × 4 × 4 = 512 个'
          ],
          answerIndex: 1,
          hint1Html: '每一层秩-1 分量 σᵢ uᵢ vᵢᵀ 包含：1 个标量 σᵢ + 长度为 32 的列向量 uᵢ + 长度为 32 的列向量 vᵢ。',
          hint2Html: '每层存 32 + 32 + 1 = 65 个数，共 k = 4 层，即 4 × 65 = 260 个数，远小于原图的 1024 个像素。',
          explanationHtml: 'm×n 矩阵的秩-k SVD 截断存储量为 k(m + n + 1)（若将 σ 吸收进 u 或 v，则为 k(m + n)）。当 k 远小于 m, n 时压缩率极其可观。'
        },
        {
          id: 'm5_q3',
          tier: '医学AI迁移',
          promptHtml: '在微调一个权重维度为 <span class="math">4096 × 4096</span> 的医学大模型线性层时，LoRA 设定秩 <span class="math">r = 8</span>（用 <span class="math">B<sub>4096×8</sub> · A<sub>8×4096</sub></span> 代替全矩阵增量 ΔW）。相比全参数微调，该层的可训练参数量大约减少了多少？',
          options: [
            '减少约 50%',
            '减少约 80%',
            '减少超过 99.6%（仅剩原来的 2r / d = 16 / 4096 ≈ 0.39%）',
            '参数量没有减少，只是算得更快'
          ],
          answerIndex: 2,
          hint1Html: '计算 LoRA 参数量 4096×8 + 8×4096，除以原全矩阵参数量 4096×4096。',
          hint2Html: '占比 = (2 × 4096 × 8) / (4096 × 4096) = 16 / 4096 = 1/256 ≈ 0.39%，所以减少了 99.61%！',
          explanationHtml: 'LoRA 把 d×d 的满秩更新降维为两个细长矩阵 B(d×r) 与 A(r×d)，参数占比为 2r/d。r=8, d=4096 时仅需 0.39% 的参数即可逼近全参数微调效果。'
        }
      ],
      feynman: {
        prompt: '请用大白话向同学解释：SVD 为什么能把一张模糊/带噪的 CT 图既“压缩”又“去噪”，它和大模型里的 LoRA 有什么血缘关系？',
        rubric: [
          '把 SVD 解释为把矩阵拆成按重要性（奇异值 σ）排序的基础图层叠加',
          '说明主要解剖结构由前几个大奇异值承载，随机噪声藏在尾部小奇异值里，截断即压缩兼去噪',
          '点出 LoRA 同样利用“低秩足够表达核心增量”，用 B·A 代替庞大满秩更新 ΔW'
        ]
      }
    },

    /* =====================================================================
       MODULE 6: 内积、余弦相似度与注意力矩阵
       ===================================================================== */
    {
      id: 'm6',
      code: 'M6',
      shortTitle: '内积、余弦与注意力矩阵',
      title: '内积、余弦相似度与注意力矩阵',
      subtitle: '点积、夹角余弦、批量相似度与 Softmax Attention',
      examTag: '线代主线：内积空间、夹角与矩阵乘法',
      aiTag: '医学 AI：Self-Attention 与病例语义检索',
      duration: '15–20 分钟',
      intuition: {
        hookTitle: '医生读病历时一眼把“胸痛”和“ST段抬高、心肌酶”关联起来，大模型靠什么做到？',
        lead: 'Transformer 看似神秘的 Self-Attention（自注意力），拆开外壳不过是三步大一就能手算的线性代数：① 用点积（矩阵乘法 QKᵀ）批量测量所有医学词元两两之间的语义相似度；② 除以 √dₖ 并用 Softmax 变成每行和为 1 的概率权重；③ 再用一次矩阵乘法 Attention·V 做加权汇总！',
        bridge: [
          {
            label: '大一下线代考点',
            text: '向量内积 u·v = ‖u‖‖v‖ cos θ 衡量方向一致性；矩阵乘积 QKᵀ 一次批量算出所有 Query 与 Key 的两两点积矩阵。'
          },
          {
            label: '医学 AI 底层直觉',
            text: '临床 RAG 病例检索（余弦相似度）、医学大模型 Transformer 核心公式 Attention(Q,K,V) = Softmax(QKᵀ / √dₖ)V 以及温度系数 τ 对输出聚焦/发散的调控。'
          }
        ]
      },
      board: {
        steps: [
          {
            title: '第 1 步：点积与余弦相似度——衡量语义有多“同向”',
            bodyHtml:
              '在语义向量空间里，两个医学词元（如“胸痛”与“ST段抬高”）向量夹角越小，余弦值越接近 1；如果方向垂直（如“ST段抬高”与“干咳”），点积接近 0：',
            formulaHtml:
              '<b>u</b> · <b>v</b> = ∑ u<sub>i</sub>v<sub>i</sub> = ‖<b>u</b>‖‖<b>v</b>‖ cos θ，&nbsp; cos(<b>u</b>, <b>v</b>) = <span class="frac"><span class="num"><b>u</b> · <b>v</b></span><span class="den">‖<b>u</b>‖ ‖<b>v</b>‖</span></span>',
            takeaway: '记住柯西-施瓦茨不等式 |u·v| ≤ ‖u‖‖v‖，它保证了余弦相似度永远严格落在 [−1, 1] 之间。'
          },
          {
            title: '第 2 步：QKᵀ 矩阵乘法 = 一次算完整个病例词表相似度矩阵',
            bodyHtml:
              '把 6 个查询向量竖着排成矩阵 <span class="math">Q</span>（6×dₖ），6 个键向量排成 <span class="math">K</span>（6×dₖ），则 <span class="math">Q K<sup>T</sup></span> 的第 (i, j) 个元素正好就是第 i 个词与第 j 个词的点积：',
            formulaHtml:
              '(Q K<sup>T</sup>)<sub>ij</sub> = <b>q</b><sub>i</sub> · <b>k</b><sub>j</sub> &nbsp;（输出 6×6 相似度分数矩阵）',
            takeaway: 'GPU 最擅长并行矩阵乘法，所以 Transformer 用一次 QKᵀ 就取代了串行循环扫描！'
          },
          {
            title: '第 3 步：为什么要除以 √dₖ 并做行 Softmax？',
            bodyHtml:
              '当维度 <span class="math">d<sub>k</sub></span> 很大时，点积方差会随 <span class="math">d<sub>k</sub></span> 线性膨胀，导致 Softmax 指数饱和、梯度消失。除以 <span class="math">√d<sub>k</sub></span> 把方差拉回 1，再经带温度 <span class="math">τ</span> 的行 Softmax 变为概率分布：',
            formulaHtml:
              'w<sub>ij</sub> = <span class="frac"><span class="num">exp(s<sub>ij</sub> / τ)</span><span class="den">∑<sub>t</sub> exp(s<sub>it</sub> / τ)</span></span> &nbsp;（每行严格 > 0 且 ∑<sub>j</sub> w<sub>ij</sub> = 1）',
            takeaway: '温度 τ 越小，分布越尖锐（赢者通吃，只盯最相关症状）；τ 越大，分布越平坦均匀。'
          },
          {
            title: '第 4 步：Attention · V —— 语义信息的动态加权聚合',
            bodyHtml:
              '最后把概率权重矩阵 <span class="math">W</span>（6×6）乘以值矩阵 <span class="math">V</span>（6×dᵥ），把最相关临床证据的诊断信息按权重融合出来：',
            formulaHtml:
              'Attention(Q, K, V) = Softmax<span class="paren">(</span><span class="frac"><span class="num">Q K<sup>T</sup></span><span class="den">√d<sub>k</sub></span></span><span class="paren">)</span> V',
            takeaway: '整条公式没有半点黑魔法：就是“点积打分 → 缩放防饱和 → 概率归一化 → 线性加权平均”！'
          }
        ],
        examMustKnow: [
          {
            title: '柯西-施瓦茨不等式与正交判定',
            formulaHtml: '|<b>u</b> · <b>v</b>| ≤ ‖<b>u</b>‖ ‖<b>v</b>‖；&nbsp; <b>u</b> ⊥ <b>v</b> ⇔ <b>u</b> · <b>v</b> = 0',
            note: '等号成立当且仅当 u 与 v 线性相关（共线）。'
          },
          {
            title: '矩阵乘法维数匹配检查法（读论文必备）',
            formulaHtml: 'Q(N×d<sub>k</sub>) · K<sup>T</sup>(d<sub>k</sub>×N) → S(N×N)；&nbsp; W(N×N) · V(N×d<sub>v</sub>) → O(N×d<sub>v</sub>)',
            note: '看到复杂神经网络公式时，先标出每个矩阵的形状 (行×列)，立刻就能看懂数据流向。'
          }
        ]
      },
      lab: {
        title: '交互实验：临床病例 Self-Attention 实时计算与热力图',
        instructions: '内置 6 个医学词元（胸痛、ST段抬高、心肌酶、发热、干咳、肺部磨玻璃影）。调节右侧自定义查询向量 Q 的 4 个语义维度与温度系数 τ，或一键切换“急诊心梗 / 呼吸影像 / 高温失焦”预设，实时查看 6×6 自注意力热力图、当前 Query 权重条与加权诊断输出 Attention·V！'
      },
      pitfalls: [
        {
          question: '同学常问：“余弦相似度和直接点积有什么区别？为什么 RAG 病例检索偏爱余弦？”',
          answerHtml:
            '点积 u·v = ‖u‖‖v‖ cos θ 会受向量长度 ‖u‖ 影响——一份超长病历的词频向量长度大，哪怕主题不太相关，点积也可能比短病历高。除以模长得到<strong>余弦相似度</strong>后，纯粹比较语义“方向”夹角，不再被文档长短干扰。'
        },
        {
          question: '高频误区：“温度系数 τ 调高（例如 τ = 2.0）是不是让模型更‘专注’？”',
          answerHtml:
            '<strong>正好相反！</strong>因为分数是 sᵢ / τ：τ 越大，高分和低分之间的差距被缩小，Softmax 后的概率越来越接近平均分配（1/N），注意力<strong>分散/随机性增强</strong>；τ 越小（如 0.2），微小分数优势被指数急剧放大，注意力高度集中在最高分词元上。'
        }
      ],
      quizzes: [
        {
          id: 'm6_q1',
          tier: '基础概念',
          promptHtml: '已知词元向量 <span class="math"><b>q</b> = (1, 0, 1, 0)</span>，<span class="math"><b>k</b><sub>1</sub> = (2, 0, 2, 0)</span>，<span class="math"><b>k</b><sub>2</sub> = (0, 2, 0, 2)</span>，则 <span class="math"><b>q</b></span> 与 <span class="math"><b>k</b><sub>1</sub>, <b>k</b><sub>2</sub></span> 的余弦相似度分别是？',
          options: [
            'cos(q, k₁) = 1，cos(q, k₂) = 0',
            'cos(q, k₁) = 4，cos(q, k₂) = 0',
            'cos(q, k₁) = 0.5，cos(q, k₂) = 0.5',
            'cos(q, k₁) = 1，cos(q, k₂) = −1'
          ],
          answerIndex: 0,
          hint1Html: '观察 k₁ 和 q 是否是正数倍关系？再算一下 q · k₂ 的点积是多少。',
          hint2Html: 'k₁ = 2q，方向完全一致，夹角 0° ⇒ cos = 1；q·k₂ = 1×0 + 0×2 + 1×0 + 0×2 = 0 ⇒ 正交，cos = 0。注意余弦值不可能大于 1！',
          explanationHtml: 'k₁ 与 q 同向共线故余弦为 1（点积虽为 4，但除以模长 √2·√8 = 4 后归一化为 1）；k₂ 与 q 点积为 0，语义完全正交。'
        },
        {
          id: 'm6_q2',
          tier: '线代计算',
          promptHtml: '在 Self-Attention 中，设有 <span class="math">N = 6</span> 个医学词元，键向量维度 <span class="math">d<sub>k</sub> = 64</span>，值向量维度 <span class="math">d<sub>v</sub> = 32</span>。那么注意力权重矩阵 <span class="math">W = Softmax(QK<sup>T</sup> / √d<sub>k</sub>)</span> 与最终输出 <span class="math">W·V</span> 的形状分别是？',
          options: [
            'W 为 64×64，输出为 64×32',
            'W 为 6×6（且每行元素之和恒为 1），输出为 6×32',
            'W 为 6×32，输出为 6×64',
            'W 为 6×6（且所有 36 个元素总和为 1），输出为 6×6'
          ],
          answerIndex: 1,
          hint1Html: '按矩阵乘法维数拼接：Q 是 6×64，Kᵀ 是 64×6，相乘后中间的 64 消掉；Softmax 是按“行”做归一化。',
          hint2Html: 'Q(6×64)·Kᵀ(64×6) → 6×6；行 Softmax 使每一行和为 1（共 6 行，总和为 6）；最后 W(6×6)·V(6×32) → 6×32。',
          explanationHtml: 'W 是 N×N = 6×6 的行随机矩阵（每行非负且行和为 1，代表每个词对 6 个词的注意力分配）；乘以 V(6×32) 得到 6×32 的上下文新表征。'
        },
        {
          id: 'm6_q3',
          tier: '医学AI迁移',
          promptHtml: '如果将 Transformer 注意力计算中的缩放因子 <span class="math">1 / √d<sub>k</sub></span> 删掉，当隐藏维度 <span class="math">d<sub>k</sub></span> 从 4 增大到 1024 时，最可能直接引发什么问题？',
          options: [
            '矩阵乘法维度不匹配，代码报错',
            '点积数值幅度剧烈增大，导致 Softmax 进入饱和区（近似 one-hot），反向传播梯度几乎消失',
            '注意力权重出现负数，破坏概率解释',
            '所有词元权重变得完全平均（1/N）'
          ],
          answerIndex: 1,
          hint1Html: '1024 个独立随机变量相乘求和，标准差会放大 √1024 = 32 倍。极大的数送进 exp(x) 会发生什么？',
          hint2Html: '例如分数从 [1, 0] 放大到 [32, 0] 后，exp(32) / (exp(32)+1) ≈ 0.99999999999999，几乎变成硬性的 1 和 0，导数接近 0！',
          explanationHtml: '不除以 √dₖ 会使点积方差随 dₖ 增大，分数差距拉大相当于把温度 τ 压得极低，Softmax 极端饱和、梯度消失，大模型极难收敛。'
        }
      ],
      feynman: {
        prompt: '请用大白话向同学讲清：Transformer 的 Self-Attention 公式 Softmax(QKᵀ/√dₖ)V 里，每一步分别在干什么线代操作？温度 τ 调大调小怎么影响结果？',
        rubric: [
          '说清 QKᵀ 是用点积批量计算词元两两相关性',
          '说清除以 √dₖ 防数值膨胀、Softmax 把每行转成和为 1 的注意力权重',
          '说清乘 V 是按权重加权融合信息，且 τ 小更聚焦、τ 大更平滑分散'
        ]
      }
    }
  ];

  const CourseData = {
    MASTERY_LEVELS: MASTERY_LEVELS,
    MODULES: MODULES
  };

  global.LinAlgMedAI = global.LinAlgMedAI || {};
  global.LinAlgMedAI.CourseData = CourseData;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CourseData;
  }
})(typeof window !== 'undefined' ? window : globalThis);
