/* ==========================================================================
   LinAlg × MedAI — Main Application Controller
   Navigation, 5-Step Closure, Tiered Quiz Hints, Theme & Export Modal
   ========================================================================== */
(function (global) {
  'use strict';

  const CourseData = global.LinAlgMedAI.CourseData;
  const Storage = global.LinAlgMedAI.Storage;
  const Labs = global.LinAlgMedAI.Labs;

  const MODULES = CourseData.MODULES;
  const MASTERY_LEVELS = CourseData.MASTERY_LEVELS;
  const STEP_NAMES = ['直觉钩子', '动态板书', '交互实验', '易错与独练', '复述自评'];

  let state = Storage.loadState(MODULES);
  let activeLabInstance = null;
  let toastTimer = null;

  /* ---------- DOM References ---------- */
  const el = {
    appRoot: document.getElementById('appRoot'),
    sidebar: document.getElementById('sidebar'),
    sidebarBackdrop: document.getElementById('sidebarBackdrop'),
    sidebarNav: document.getElementById('sidebarNav'),
    sidebarProgressCount: document.getElementById('sidebarProgressCount'),
    sidebarProgressSegments: document.getElementById('sidebarProgressSegments'),
    topbarTitle: document.getElementById('topbarTitle'),
    topbarProgress: document.getElementById('topbarProgress'),
    sidebarThemeLabel: document.getElementById('sidebarThemeLabel'),
    exportModal: document.getElementById('exportModal'),
    summaryMarkdownBox: document.getElementById('summaryMarkdownBox'),
    importJsonInput: document.getElementById('importJsonInput'),
    toast: document.getElementById('toast')
  };

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.toast.classList.remove('show');
    }, 2400);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ---------- Theme Management ---------- */
  function sunIcon() {
    return '<svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10" cy="10" r="3.6"></circle><line x1="10" y1="2" x2="10" y2="4"></line><line x1="10" y1="16" x2="10" y2="18"></line><line x1="2" y1="10" x2="4" y2="10"></line><line x1="16" y1="10" x2="18" y2="10"></line><line x1="4.3" y1="4.3" x2="5.7" y2="5.7"></line><line x1="14.3" y1="14.3" x2="15.7" y2="15.7"></line><line x1="15.7" y1="4.3" x2="14.3" y2="5.7"></line><line x1="5.7" y1="14.3" x2="4.3" y2="15.7"></line></svg>';
  }

  function moonIcon() {
    return '<svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 12.2A6.8 6.8 0 0 1 7.8 3.5a7 7 0 1 0 8.7 8.7z"></path></svg>';
  }

  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    const iconHtml = state.theme === 'dark' ? sunIcon() : moonIcon();
    document.querySelectorAll('.theme-icon-slot').forEach(function (slot) {
      slot.innerHTML = iconHtml;
    });
    if (el.sidebarThemeLabel) {
      el.sidebarThemeLabel.textContent = state.theme === 'dark' ? '浅色模式' : '深色模式';
    }
    const tcMeta = document.getElementById('themeColorMeta');
    if (tcMeta) {
      tcMeta.setAttribute('content', state.theme === 'dark' ? '#111318' : '#f6f5f1');
    }
    Storage.saveState(state);
    if (activeLabInstance && typeof activeLabInstance.redraw === 'function') {
      requestAnimationFrame(function () { activeLabInstance.redraw(); });
    }
  }

  function toggleTheme() {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  }

  /* ---------- Drawer Management (iPad / Compact) ---------- */
  function openDrawer() {
    el.sidebar.classList.add('open');
    el.sidebarBackdrop.classList.add('open');
  }

  function closeDrawer() {
    el.sidebar.classList.remove('open');
    el.sidebarBackdrop.classList.remove('open');
  }

  /* ---------- Sidebar & Course-Level Progress ---------- */
  function renderChrome() {
    const stats = Storage.getCourseStats(state, MODULES);
    el.sidebarProgressCount.textContent = '已完成 ' + stats.completedChapters + ' / ' + stats.totalChapters + ' 章';
    el.topbarProgress.textContent = stats.completedChapters + ' / ' + stats.totalChapters + ' 章';

    el.sidebarProgressSegments.innerHTML = MODULES.map(function (m) {
      const ms = state.modules[m.id];
      const lv = Number((ms.mastery || 'L0').slice(1));
      const cls = lv >= 2 ? 'progress-seg done' : (lv >= 1 || ms.visitedSteps.length > 1 ? 'progress-seg in-progress' : 'progress-seg');
      return '<div class="' + cls + '" title="' + m.code + ' ' + m.shortTitle + '：' + ms.mastery + '"></div>';
    }).join('');

    const curMod = MODULES.find(function (m) { return m.id === state.activeRoute; });
    el.topbarTitle.textContent = curMod ? (curMod.code + ' ' + curMod.shortTitle) : '线性代数 × 医学 AI';

    el.sidebarNav.innerHTML =
      '<div class="nav-section-label">6 大核心模块</div>' +
      MODULES.map(function (m) {
        const ms = state.modules[m.id];
        const active = state.activeRoute === m.id ? ' active' : '';
        return '<button type="button" class="nav-item' + active + '" data-route="' + m.id + '">' +
          '<span class="nav-code">' + m.code + '</span>' +
          '<span class="nav-text">' +
            '<span class="nav-title">' + m.shortTitle + '</span>' +
            '<span class="nav-step-sub tabular">本章进度 ' + ms.visitedSteps.length + '/5 步</span>' +
          '</span>' +
          '<span class="mastery-badge mastery-' + ms.mastery + '">' + ms.mastery + '</span>' +
        '</button>';
      }).join('');
  }

  /* ---------- Destroy Active Lab ---------- */
  function teardownLab() {
    if (activeLabInstance && typeof activeLabInstance.destroy === 'function') {
      activeLabInstance.destroy();
    }
    activeLabInstance = null;
  }

  /* ---------- Route Switching ---------- */
  function navigate(routeId, scrollTop) {
    teardownLab();
    state.activeRoute = routeId;
    Storage.saveState(state);
    closeDrawer();
    renderChrome();
    if (routeId === 'overview') {
      renderOverview();
    } else {
      const mod = MODULES.find(function (m) { return m.id === routeId; });
      if (mod) renderChapter(mod);
      else renderOverview();
    }
    if (scrollTop !== false) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  /* ---------- Overview View ---------- */
  function renderOverview() {
    const stats = Storage.getCourseStats(state, MODULES);
    const nextMod = MODULES.find(function (m) {
      return Number(state.modules[m.id].mastery.slice(1)) < 2;
    }) || MODULES[0];

    el.appRoot.innerHTML =
      '<section class="overview-hero">' +
        '<div class="hero-eyebrow">东北大学 BME 大一下《线性代数》× 医学影像 AI & 大模型</div>' +
        '<h1>用真实数值与空间直觉，打通线代高分与医学 AI 底层</h1>' +
        '<p>本课件完全本地离线运行（支持 Windows 桌面与 iPad Safari 触控）。每一章均包含 5 步教学闭环：直觉钩子 → 考试动态板书 → 真实数值 Canvas 实验 → 易错诊所与分级提示独练 → 费曼复述与 L0–L5 掌握度留痕。</p>' +
        '<div class="hero-stats-row">' +
          '<div class="hero-kpi-group">' +
            '<div class="kpi-chip">整套总进度<strong>' + stats.completedChapters + ' / 6 章</strong></div>' +
            '<div class="kpi-chip">分层独练<strong>' + stats.correctQuiz + ' / ' + stats.totalQuiz + ' 题答对</strong></div>' +
            '<div class="kpi-chip">首次独立答对<strong>' + stats.firstTryCorrect + ' 题</strong></div>' +
          '</div>' +
          '<button type="button" class="btn btn-primary" data-route="' + nextMod.id + '">继续学习：' + nextMod.code + ' ' + nextMod.shortTitle + ' →</button>' +
        '</div>' +
      '</section>' +
      '<section class="overview-grid">' +
        MODULES.map(function (m) {
          const ms = state.modules[m.id];
          let qRight = 0;
          m.quizzes.forEach(function (q) { if (ms.quiz[q.id] && ms.quiz[q.id].correct) qRight++; });
          return '<button type="button" class="module-overview-card" data-route="' + m.id + '">' +
            '<div class="moc-top">' +
              '<span class="moc-code">' + m.code + ' · ' + m.duration + '</span>' +
              '<span class="mastery-badge mastery-' + ms.mastery + '">' + ms.mastery + '</span>' +
            '</div>' +
            '<h2 class="moc-title">' + m.title + '</h2>' +
            '<p class="moc-sub">' + m.subtitle + '</p>' +
            '<div class="moc-tags">' +
              '<span class="tag-pill">' + m.examTag + '</span>' +
              '<span class="tag-pill ai">' + m.aiTag + '</span>' +
            '</div>' +
            '<div class="moc-footer">' +
              '<span>本章进度：' + ms.visitedSteps.length + ' / 5 步</span>' +
              '<span>练习：' + qRight + ' / 3 题</span>' +
            '</div>' +
          '</button>';
        }).join('') +
      '</section>';
  }

  /* ---------- Chapter View (5-Step Closure) ---------- */
  function renderChapter(mod) {
    teardownLab();
    const modIndex = MODULES.findIndex(function (x) { return x.id === mod.id; });
    const prevMod = modIndex > 0 ? MODULES[modIndex - 1] : null;
    const nextMod = modIndex < MODULES.length - 1 ? MODULES[modIndex + 1] : null;
    const ms = state.modules[mod.id];

    // Record visit to current step
    if (ms.visitedSteps.indexOf(ms.currentStep) === -1) {
      ms.visitedSteps.push(ms.currentStep);
      ms.visitedSteps.sort(function (a, b) { return a - b; });
      if (ms.mastery === 'L0') ms.mastery = 'L1';
      Storage.saveState(state);
      renderChrome();
    }

    const showStep = function (stepNum) {
      return state.viewMode === 'all' || ms.currentStep === stepNum;
    };

    const html =
      '<header class="chapter-header">' +
        '<div class="chapter-breadcrumb">' +
          '<div class="chapter-eyebrow-group">' +
            '<span class="chapter-code-badge">' + mod.code + ' / 6</span>' +
            '<span class="tag-pill">' + mod.examTag + '</span>' +
            '<span class="tag-pill ai">' + mod.aiTag + '</span>' +
          '</div>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="resetChapterBtn">重置本章状态</button>' +
        '</div>' +
        '<h1>' + mod.title + '</h1>' +
        '<p class="chapter-subtitle">' + mod.subtitle + '</p>' +

        '<div class="chapter-toolbar">' +
          '<div class="stepper-wrap">' +
            '<span class="chapter-step-label tabular">本章步骤 ' + ms.currentStep + ' / 5：</span>' +
            STEP_NAMES.map(function (name, idx) {
              const s = idx + 1;
              const isAct = state.viewMode === 'step' && ms.currentStep === s;
              const isVis = ms.visitedSteps.indexOf(s) !== -1;
              return '<button type="button" class="step-pill' +
                (isAct ? ' active' : '') + (isVis ? ' visited' : '') +
                '" data-step="' + s + '">' +
                '<span class="step-num">' + s + '</span>' + name +
              '</button>';
            }).join('') +
          '</div>' +
          '<div class="mode-toggle-group" role="group" aria-label="章节显示模式">' +
            '<button type="button" class="mode-btn ' + (state.viewMode === 'step' ? 'active' : '') + '" data-mode="step">分步推进</button>' +
            '<button type="button" class="mode-btn ' + (state.viewMode === 'all' ? 'active' : '') + '" data-mode="all">展开全章</button>' +
          '</div>' +
        '</div>' +
      '</header>' +

      '<div class="chapter-sections">' +
        (showStep(1) ? renderStep1Intuition(mod) : '') +
        (showStep(2) ? renderStep2Board(mod, ms) : '') +
        (showStep(3) ? renderStep3LabShell(mod) : '') +
        (showStep(4) ? renderStep4Practice(mod, ms) : '') +
        (showStep(5) ? renderStep5Checkpoint(mod, ms) : '') +
      '</div>' +

      renderChapterFooter(mod, ms, prevMod, nextMod);

    el.appRoot.innerHTML = html;

    // Mount interactive Canvas lab if Step 3 is visible
    if (showStep(3)) {
      const labHost = document.getElementById('labMountHost');
      if (labHost) {
        activeLabInstance = Labs.mount(mod.id, labHost, ms.labParams, function (newParams) {
          ms.labParams = newParams;
          Storage.saveState(state);
        });
      }
    }

    bindChapterEvents(mod, ms, nextMod);
  }

  function renderStep1Intuition(mod) {
    return '<section class="step-section" id="stepSection1">' +
      '<div class="section-header">' +
        '<div><div class="section-kicker">步骤 1 / 5 · 直觉钩子</div><h2 class="section-title">为什么非学这个概念不可？</h2></div>' +
      '</div>' +
      '<h3 class="intuition-hook">' + mod.intuition.hookTitle + '</h3>' +
      '<p class="intuition-lead">' + mod.intuition.lead + '</p>' +
      '<div class="bridge-grid">' +
        mod.intuition.bridge.map(function (b, idx) {
          return '<div class="bridge-card' + (idx === 1 ? ' ai-card' : '') + '">' +
            '<div class="bridge-label">' + b.label + '</div>' +
            '<p>' + b.text + '</p>' +
          '</div>';
        }).join('') +
      '</div>' +
    '</section>';
  }

  function renderStep2Board(mod, ms) {
    const total = mod.board.steps.length;
    const shownCount = Math.min(total, Math.max(1, ms.boardRevealed || 1));
    const visibleSteps = mod.board.steps.slice(0, shownCount);

    return '<section class="step-section" id="stepSection2">' +
      '<div class="section-header">' +
        '<div><div class="section-kicker">步骤 2 / 5 · 动态板书与核心推导</div><h2 class="section-title">紧扣大一下线代考试的标准推导</h2></div>' +
        '<div class="board-controls">' +
          '<button type="button" class="btn btn-secondary btn-sm" id="boardExpandAllBtn">' +
            (shownCount < total ? '全部展开推导 (' + total + ' 步)' : '收起回第 1 步') +
          '</button>' +
        '</div>' +
      '</div>' +

      '<div class="board-steps-list">' +
        visibleSteps.map(function (st, i) {
          const latest = i === visibleSteps.length - 1 && shownCount < total;
          return '<article class="board-step-card' + (latest ? ' is-latest' : '') + '">' +
            '<h3 class="board-step-title">' + st.title + '</h3>' +
            '<p class="board-step-body">' + st.bodyHtml + '</p>' +
            '<div class="math-block">' + st.formulaHtml + '</div>' +
            '<p class="board-takeaway">' + st.takeaway + '</p>' +
          '</article>';
        }).join('') +
      '</div>' +

      '<div class="board-step-actions">' +
        '<span style="font-size:13px; color:var(--text-tertiary);" class="tabular">已展开板书：' + shownCount + ' / ' + total + ' 步</span>' +
        (shownCount < total
          ? '<button type="button" class="btn btn-primary btn-sm" id="boardNextStepBtn">展开下一步推导（' + (shownCount + 1) + '/' + total + '）→</button>'
          : '<span style="font-size:13px; font-weight:600; color:var(--emerald);">✓ 本章核心推导已全部展开</span>') +
      '</div>' +

      '<div class="exam-box">' +
        '<div class="exam-box-title">★ 考试必背公式与高频判定条件</div>' +
        '<div class="exam-items">' +
          mod.board.examMustKnow.map(function (item) {
            return '<div class="exam-item">' +
              '<div class="exam-item-title">' + item.title + '</div>' +
              '<div class="exam-item-formula">' + item.formulaHtml + '</div>' +
              '<div class="exam-item-note">' + item.note + '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function renderStep3LabShell(mod) {
    return '<section class="step-section" id="stepSection3">' +
      '<div class="section-header">' +
        '<div><div class="section-kicker">步骤 3 / 5 · 交互实验室（真实数值计算）</div><h2 class="section-title">' + mod.lab.title + '</h2></div>' +
      '</div>' +
      '<p class="lab-intro">' + mod.lab.instructions + '</p>' +
      '<div id="labMountHost"></div>' +
    '</section>';
  }

  function renderStep4Practice(mod, ms) {
    const letters = ['A', 'B', 'C', 'D'];
    return '<section class="step-section" id="stepSection4">' +
      '<div class="section-header">' +
        '<div><div class="section-kicker">步骤 4 / 5 · 易错诊所 & 分级提示独练</div><h2 class="section-title">击破高频误区 + 3 道分层自测</h2></div>' +
      '</div>' +

      '<div class="panel-block-title">同学高频提问与概念误区（点击展开）</div>' +
      '<div class="pitfalls-list">' +
        mod.pitfalls.map(function (pf) {
          return '<details class="pitfall-details">' +
            '<summary><span>' + pf.question + '</span><span class="pitfall-chevron">▼</span></summary>' +
            '<div class="pitfall-answer">' + pf.answerHtml + '</div>' +
          '</details>';
        }).join('') +
      '</div>' +

      '<div class="panel-block-title">本章 3 道分层自测题（答错先给分级提示，不直接剧透答案）</div>' +
      '<div class="quiz-list">' +
        mod.quizzes.map(function (q, qIdx) {
          const qr = ms.quiz[q.id] || {
            selected: null, submitted: false, correct: false,
            firstTryCorrect: false, hintsUsed: 0, revealedSolution: false, attempts: 0
          };
          const showFull = qr.correct || qr.revealedSolution;
          return '<article class="quiz-card' + (qr.correct ? ' is-correct' : '') + '" data-quiz-id="' + q.id + '">' +
            '<div class="quiz-header">' +
              '<span class="quiz-tier">第 ' + (qIdx + 1) + ' 题 · ' + q.tier + '</span>' +
              '<span class="quiz-meta">尝试 ' + qr.attempts + ' 次 · 提示 ' + qr.hintsUsed + ' 次' +
                (qr.firstTryCorrect ? ' · ★ 首次独立答对' : '') + '</span>' +
            '</div>' +
            '<p class="quiz-prompt">' + q.promptHtml + '</p>' +
            '<div class="quiz-options">' +
              q.options.map(function (opt, oIdx) {
                let cls = 'quiz-opt';
                if (qr.selected === oIdx) cls += ' selected';
                if (qr.submitted) {
                  if (oIdx === q.answerIndex && showFull) cls += ' correct';
                  else if (qr.selected === oIdx && oIdx !== q.answerIndex) cls += ' wrong';
                }
                return '<button type="button" class="' + cls + '" data-quiz-opt="' + q.id + '" data-opt-idx="' + oIdx + '">' +
                  '<span class="opt-letter">' + letters[oIdx] + '</span>' +
                  '<span>' + opt + '</span>' +
                '</button>';
              }).join('') +
            '</div>' +
            '<div class="quiz-actions">' +
              '<button type="button" class="btn btn-primary btn-sm" data-quiz-submit="' + q.id + '">提交检验</button>' +
              (qr.hintsUsed < 1 && !showFull
                ? '<button type="button" class="btn btn-secondary btn-sm" data-quiz-hint="' + q.id + '" data-hint-level="1">需要思路？查看提示 1</button>'
                : '') +
              (qr.hintsUsed === 1 && !showFull
                ? '<button type="button" class="btn btn-secondary btn-sm" data-quiz-hint="' + q.id + '" data-hint-level="2">查看提示 2（关键公式）</button>'
                : '') +
              (qr.hintsUsed >= 2 && !showFull
                ? '<button type="button" class="btn btn-secondary btn-sm" data-quiz-solve="' + q.id + '">查看完整解析</button>'
                : '') +
            '</div>' +
            (qr.submitted && !qr.correct && !showFull
              ? '<div class="quiz-feedback wrong-msg"><strong>还没选对哦！</strong>别急着看答案，先点上方「查看提示 ' + Math.min(2, qr.hintsUsed + 1) + '」再重新选一次试试。</div>'
              : '') +
            (qr.hintsUsed >= 1
              ? '<div class="quiz-feedback hint"><strong>提示 1（直觉方向）：</strong>' + q.hint1Html + '</div>'
              : '') +
            (qr.hintsUsed >= 2
              ? '<div class="quiz-feedback hint"><strong>提示 2（核心步骤）：</strong>' + q.hint2Html + '</div>'
              : '') +
            (showFull
              ? '<div class="quiz-feedback solution"><strong>' + (qr.correct ? '✓ 回答正确！' : '完整解析：') + '</strong>' + q.explanationHtml + '</div>'
              : '') +
          '</article>';
        }).join('') +
      '</div>' +
    '</section>';
  }

  function renderStep5Checkpoint(mod, ms) {
    return '<section class="step-section" id="stepSection5">' +
      '<div class="section-header">' +
        '<div><div class="section-kicker">步骤 5 / 5 · 费曼复述 & 掌握度自评</div><h2 class="section-title">讲得清楚，才是真的学会</h2></div>' +
      '</div>' +
      '<p class="feynman-prompt">' + mod.feynman.prompt + '</p>' +
      '<textarea class="feynman-textarea" id="feynmanDraftInput" placeholder="试着不看上面推导，用你自己的大白话写下 2–4 句话……">' + escapeHtml(ms.feynmanDraft || '') + '</textarea>' +
      '<div class="feynman-save-note" id="feynmanSaveNote">草稿会自动保存到本机浏览器，并写入「导出学习摘要」供复盘使用。</div>' +

      '<details class="rubric-box">' +
        '<summary>写完后展开：自检要点清单（是否说到了这 3 个核心？）</summary>' +
        '<ul>' +
          mod.feynman.rubric.map(function (r) { return '<li>' + r + '</li>'; }).join('') +
        '</ul>' +
      '</details>' +

      '<div class="panel-block-title" style="margin-top:20px;">自评本章当前掌握等级（更新左侧总进度徽标）</div>' +
      '<div class="mastery-grid">' +
        MASTERY_LEVELS.map(function (lv) {
          const act = ms.mastery === lv.id ? ' active' : '';
          return '<button type="button" class="mastery-option' + act + '" data-mastery="' + lv.id + '">' +
            '<span class="mastery-opt-title">' + lv.label + '</span>' +
            '<span class="mastery-opt-desc">' + lv.desc + '</span>' +
          '</button>';
        }).join('') +
      '</div>' +
    '</section>';
  }

  function renderChapterFooter(mod, ms, prevMod, nextMod) {
    const isStepMode = state.viewMode === 'step';
    const curStep = ms.currentStep;

    let leftButtons = '';
    if (isStepMode && curStep > 1) {
      leftButtons = '<button type="button" class="btn btn-secondary" id="prevStepBtn">← 上一步：' + STEP_NAMES[curStep - 2] + '</button>';
    } else if (prevMod) {
      leftButtons = '<button type="button" class="btn btn-secondary" data-route="' + prevMod.id + '">← 上一章：' + prevMod.code + '</button>';
    } else {
      leftButtons = '<button type="button" class="btn btn-secondary" data-route="overview">← 回到课程总览</button>';
    }

    let rightButtons = '';
    if (isStepMode && curStep < 5) {
      rightButtons =
        '<button type="button" class="btn btn-primary" id="nextStepBtn">下一步（' + (curStep + 1) + '/5）：' + STEP_NAMES[curStep] + ' →</button>';
    } else {
      // End of chapter: explicitly highlight next chapter + overview so user never mistakes chapter end for course end!
      rightButtons =
        '<button type="button" class="btn btn-secondary" data-route="overview">回到总览</button>' +
        (nextMod
          ? '<button type="button" class="btn btn-primary" data-route="' + nextMod.id + '">进入下一章：' + nextMod.code + ' ' + nextMod.shortTitle + ' →</button>'
          : '<button type="button" class="btn btn-primary" id="footerExportBtn">全部 6 章已学完！导出学习摘要</button>');
    }

    return '<footer class="chapter-footer-nav">' +
      '<div class="chapter-footer-group">' + leftButtons + '</div>' +
      '<div class="chapter-footer-group">' + rightButtons + '</div>' +
    '</footer>';
  }

  function bindChapterEvents(mod, ms) {
    // Stepper clicks
    el.appRoot.querySelectorAll('[data-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const s = parseInt(btn.dataset.step, 10);
        ms.currentStep = s;
        if (state.viewMode === 'all') {
          const target = document.getElementById('stepSection' + s);
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          if (ms.visitedSteps.indexOf(s) === -1) ms.visitedSteps.push(s);
          Storage.saveState(state);
          renderChrome();
          return;
        }
        Storage.saveState(state);
        renderChapter(mod);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    // View mode switch (step vs all)
    el.appRoot.querySelectorAll('[data-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.viewMode = btn.dataset.mode;
        if (state.viewMode === 'all') {
          ms.visitedSteps = [1, 2, 3, 4, 5];
          if (ms.mastery === 'L0') ms.mastery = 'L1';
        }
        Storage.saveState(state);
        renderChrome();
        renderChapter(mod);
      });
    });

    // Reset chapter
    const resetBtn = document.getElementById('resetChapterBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        Storage.resetModuleState(state, mod.id);
        renderChrome();
        renderChapter(mod);
        showToast('已重置 ' + mod.code + ' 本章实验与答题状态');
      });
    }

    // Dynamic Board controls
    const nextBoardBtn = document.getElementById('boardNextStepBtn');
    if (nextBoardBtn) {
      nextBoardBtn.addEventListener('click', function () {
        ms.boardRevealed = Math.min(mod.board.steps.length, (ms.boardRevealed || 1) + 1);
        Storage.saveState(state);
        renderChapter(mod);
      });
    }
    const expandBoardBtn = document.getElementById('boardExpandAllBtn');
    if (expandBoardBtn) {
      expandBoardBtn.addEventListener('click', function () {
        ms.boardRevealed = (ms.boardRevealed || 1) < mod.board.steps.length ? mod.board.steps.length : 1;
        Storage.saveState(state);
        renderChapter(mod);
      });
    }

    // Prev / Next step buttons
    const prevStepBtn = document.getElementById('prevStepBtn');
    if (prevStepBtn) {
      prevStepBtn.addEventListener('click', function () {
        ms.currentStep = Math.max(1, ms.currentStep - 1);
        Storage.saveState(state);
        renderChapter(mod);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
    const nextStepBtn = document.getElementById('nextStepBtn');
    if (nextStepBtn) {
      nextStepBtn.addEventListener('click', function () {
        ms.currentStep = Math.min(5, ms.currentStep + 1);
        Storage.saveState(state);
        renderChapter(mod);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // Quiz Interactions
    function ensureQuizRecord(qId) {
      if (!ms.quiz[qId]) {
        ms.quiz[qId] = {
          selected: null, submitted: false, correct: false,
          firstTryCorrect: false, hintsUsed: 0, revealedSolution: false, attempts: 0
        };
      }
      return ms.quiz[qId];
    }

    el.appRoot.querySelectorAll('[data-quiz-opt]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const qId = btn.dataset.quizOpt;
        const optIdx = parseInt(btn.dataset.optIdx, 10);
        const qr = ensureQuizRecord(qId);
        qr.selected = optIdx;
        Storage.saveState(state);
        // Update selection highlight without losing scroll
        const card = btn.closest('.quiz-card');
        card.querySelectorAll('.quiz-opt').forEach(function (o, i) {
          o.classList.toggle('selected', i === optIdx);
        });
      });
    });

    el.appRoot.querySelectorAll('[data-quiz-submit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const qId = btn.dataset.quizSubmit;
        const q = mod.quizzes.find(function (x) { return x.id === qId; });
        const qr = ensureQuizRecord(qId);
        if (qr.selected === null || qr.selected === undefined) {
          showToast('请先点选一个选项再提交检验');
          return;
        }
        const wasFirst = qr.attempts === 0;
        qr.attempts += 1;
        qr.submitted = true;
        qr.correct = qr.selected === q.answerIndex;
        if (wasFirst && qr.correct && qr.hintsUsed === 0) {
          qr.firstTryCorrect = true;
        }
        // Auto-promote mastery from L0/L1 when all 3 questions are solved
        const allRight = mod.quizzes.every(function (qq) {
          return ms.quiz[qq.id] && ms.quiz[qq.id].correct;
        });
        if (allRight && (ms.mastery === 'L0' || ms.mastery === 'L1')) {
          const usedAnyHint = mod.quizzes.some(function (qq) {
            return ms.quiz[qq.id] && ms.quiz[qq.id].hintsUsed > 0;
          });
          ms.mastery = usedAnyHint ? 'L2' : 'L3';
        }
        Storage.saveState(state);
        renderChrome();
        renderChapter(mod);
      });
    });

    el.appRoot.querySelectorAll('[data-quiz-hint]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const qId = btn.dataset.quizHint;
        const lv = parseInt(btn.dataset.hintLevel, 10);
        const qr = ensureQuizRecord(qId);
        qr.hintsUsed = Math.max(qr.hintsUsed || 0, lv);
        Storage.saveState(state);
        renderChapter(mod);
      });
    });

    el.appRoot.querySelectorAll('[data-quiz-solve]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const qId = btn.dataset.quizSolve;
        const qr = ensureQuizRecord(qId);
        qr.revealedSolution = true;
        Storage.saveState(state);
        renderChapter(mod);
      });
    });

    // Feynman textarea auto-save
    const feynmanInput = document.getElementById('feynmanDraftInput');
    if (feynmanInput) {
      let saveDebounce = null;
      feynmanInput.addEventListener('input', function () {
        ms.feynmanDraft = feynmanInput.value;
        if (saveDebounce) clearTimeout(saveDebounce);
        saveDebounce = setTimeout(function () {
          Storage.saveState(state);
          const note = document.getElementById('feynmanSaveNote');
          if (note) note.textContent = '✓ 已自动保存到本机（' + ms.feynmanDraft.trim().length + ' 字）';
        }, 250);
      });
    }

    // Mastery level selection
    el.appRoot.querySelectorAll('[data-mastery]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ms.mastery = btn.dataset.mastery;
        Storage.saveState(state);
        renderChrome();
        el.appRoot.querySelectorAll('[data-mastery]').forEach(function (b) {
          b.classList.toggle('active', b.dataset.mastery === ms.mastery);
        });
        showToast(mod.code + ' 掌握等级已更新为 ' + ms.mastery);
      });
    });

    const footerExportBtn = document.getElementById('footerExportBtn');
    if (footerExportBtn) {
      footerExportBtn.addEventListener('click', openExportModal);
    }
  }

  /* ---------- Export Summary & JSON Backup Modal ---------- */
  function openExportModal() {
    el.summaryMarkdownBox.value = Storage.generateMarkdownSummary(state, MODULES, MASTERY_LEVELS);
    el.exportModal.classList.add('open');
  }

  function closeExportModal() {
    el.exportModal.classList.remove('open');
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function copySummaryToClipboard() {
    const text = el.summaryMarkdownBox.value;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { showToast('Markdown 学习摘要已复制到剪贴板'); },
        function () { fallbackCopy(); }
      );
    } else {
      fallbackCopy();
    }
    function fallbackCopy() {
      el.summaryMarkdownBox.focus();
      el.summaryMarkdownBox.select();
      try {
        document.execCommand('copy');
        showToast('Markdown 学习摘要已复制到剪贴板');
      } catch (e) {
        showToast('请手动全选文本框内容进行复制');
      }
    }
  }

  /* ---------- Global Event Wiring ---------- */
  document.addEventListener('click', function (e) {
    const routeBtn = e.target.closest('[data-route]');
    if (routeBtn) {
      navigate(routeBtn.dataset.route);
    }
  });

  document.getElementById('brandHomeBtn').addEventListener('click', function () { navigate('overview'); });
  document.getElementById('sidebarOverviewBtn').addEventListener('click', function () { navigate('overview'); });
  document.getElementById('openDrawerBtn').addEventListener('click', openDrawer);
  document.getElementById('closeDrawerBtn').addEventListener('click', closeDrawer);
  el.sidebarBackdrop.addEventListener('click', closeDrawer);

  document.getElementById('sidebarThemeBtn').addEventListener('click', toggleTheme);
  document.getElementById('topbarThemeBtn').addEventListener('click', toggleTheme);

  document.getElementById('sidebarExportBtn').addEventListener('click', openExportModal);
  document.getElementById('topbarExportBtn').addEventListener('click', openExportModal);
  document.getElementById('closeExportModalBtn').addEventListener('click', closeExportModal);
  el.exportModal.addEventListener('click', function (e) {
    if (e.target === el.exportModal) closeExportModal();
  });

  document.getElementById('copySummaryBtn').addEventListener('click', copySummaryToClipboard);
  document.getElementById('downloadSummaryBtn').addEventListener('click', function () {
    const dateTag = new Date().toISOString().slice(0, 10);
    downloadFile('linalg-medai-summary-' + dateTag + '.md', el.summaryMarkdownBox.value, 'text/markdown;charset=utf-8');
    showToast('已下载 Markdown 学习摘要');
  });

  document.getElementById('exportJsonBtn').addEventListener('click', function () {
    const dateTag = new Date().toISOString().slice(0, 10);
    downloadFile('linalg-medai-backup-' + dateTag + '.json', Storage.exportJsonString(state), 'application/json;charset=utf-8');
    showToast('已导出 JSON 备份文件');
  });

  document.getElementById('importJsonBtn').addEventListener('click', function () {
    el.importJsonInput.value = '';
    el.importJsonInput.click();
  });

  el.importJsonInput.addEventListener('change', function (e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        state = Storage.importJsonString(String(reader.result || ''), MODULES);
        applyTheme(state.theme);
        navigate(state.activeRoute || 'overview', false);
        closeExportModal();
        showToast('已成功导入备份并恢复全部学习记录');
      } catch (err) {
        showToast('导入失败：' + err.message);
      }
    };
    reader.readAsText(file);
  });

  document.getElementById('resetAllBtn').addEventListener('click', function () {
    if (!window.confirm('确定清空全部 6 章的学习进度、实验参数、答题与草稿记录吗？')) return;
    state = Storage.resetAllState(MODULES);
    applyTheme('light');
    closeExportModal();
    navigate('overview');
    showToast('已清空全部学习记录');
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeDrawer();
      closeExportModal();
    }
  });

  /* ---------- Boot ---------- */
  applyTheme(state.theme);
  navigate(state.activeRoute || 'overview', false);

  /* Register offline PWA Service Worker on HTTPS / localhost only (never breaks file://) */
  if (
    'serviceWorker' in navigator &&
    (window.location.protocol === 'https:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1')
  ) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
