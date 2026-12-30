/* ==========================================================================
   LinAlg × MedAI — LocalStorage Persistence, Backup & Markdown Summary Export
   ========================================================================== */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'linalg_medai_course_v1';

  function createDefaultModuleState() {
    return {
      currentStep: 1,
      visitedSteps: [1],
      boardRevealed: 1,
      mastery: 'L0',
      feynmanDraft: '',
      labParams: null,
      quiz: {}
    };
  }

  function createDefaultState(modules) {
    const modMap = {};
    (modules || []).forEach(function (m) {
      modMap[m.id] = createDefaultModuleState();
    });
    return {
      version: 1,
      theme: 'light',
      activeRoute: 'overview',
      viewMode: 'step', // 'step' | 'all'
      updatedAt: new Date().toISOString(),
      modules: modMap
    };
  }

  function mergeWithDefaults(raw, modules) {
    const base = createDefaultState(modules);
    if (!raw || typeof raw !== 'object') return base;
    base.theme = raw.theme === 'dark' ? 'dark' : 'light';
    base.activeRoute = typeof raw.activeRoute === 'string' ? raw.activeRoute : 'overview';
    base.viewMode = raw.viewMode === 'all' ? 'all' : 'step';
    base.updatedAt = raw.updatedAt || base.updatedAt;
    if (raw.modules && typeof raw.modules === 'object') {
      (modules || []).forEach(function (m) {
        const saved = raw.modules[m.id];
        if (!saved || typeof saved !== 'object') return;
        const d = base.modules[m.id];
        d.currentStep = Math.max(1, Math.min(5, Number(saved.currentStep) || 1));
        d.visitedSteps = Array.isArray(saved.visitedSteps) && saved.visitedSteps.length
          ? saved.visitedSteps.filter(function (s) { return s >= 1 && s <= 5; })
          : [1];
        d.boardRevealed = Math.max(1, Number(saved.boardRevealed) || 1);
        d.mastery = /^L[0-5]$/.test(saved.mastery) ? saved.mastery : 'L0';
        d.feynmanDraft = typeof saved.feynmanDraft === 'string' ? saved.feynmanDraft : '';
        d.labParams = saved.labParams && typeof saved.labParams === 'object' ? saved.labParams : null;
        d.quiz = saved.quiz && typeof saved.quiz === 'object' ? saved.quiz : {};
      });
    }
    return base;
  }

  function loadState(modules) {
    try {
      const text = global.localStorage.getItem(STORAGE_KEY);
      if (!text) return createDefaultState(modules);
      const parsed = JSON.parse(text);
      return mergeWithDefaults(parsed, modules);
    } catch (e) {
      return createDefaultState(modules);
    }
  }

  function saveState(state) {
    state.updatedAt = new Date().toISOString();
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      return false;
    }
  }

  function resetModuleState(state, modId) {
    state.modules[modId] = createDefaultModuleState();
    saveState(state);
    return state;
  }

  function resetAllState(modules) {
    const fresh = createDefaultState(modules);
    saveState(fresh);
    return fresh;
  }

  function getCourseStats(state, modules) {
    let completedChapters = 0;
    let startedChapters = 0;
    let totalQuiz = 0;
    let answeredQuiz = 0;
    let correctQuiz = 0;
    let firstTryCorrect = 0;
    let totalHints = 0;

    modules.forEach(function (m) {
      const ms = state.modules[m.id] || createDefaultModuleState();
      const levelNum = Number((ms.mastery || 'L0').slice(1));
      if (levelNum >= 2) completedChapters++;
      if (levelNum >= 1 || ms.visitedSteps.length > 1 || Object.keys(ms.quiz).length > 0 || ms.feynmanDraft.trim()) {
        startedChapters++;
      }
      m.quizzes.forEach(function (q) {
        totalQuiz++;
        const qr = ms.quiz[q.id];
        if (qr) {
          totalHints += Number(qr.hintsUsed || 0);
          if (qr.attempts > 0 || qr.submitted) {
            answeredQuiz++;
            if (qr.correct) correctQuiz++;
            if (qr.firstTryCorrect) firstTryCorrect++;
          }
        }
      });
    });

    return {
      completedChapters: completedChapters,
      startedChapters: startedChapters,
      totalChapters: modules.length,
      totalQuiz: totalQuiz,
      answeredQuiz: answeredQuiz,
      correctQuiz: correctQuiz,
      firstTryCorrect: firstTryCorrect,
      totalHints: totalHints
    };
  }

  function generateMarkdownSummary(state, modules, masteryLevels) {
    const now = new Date();
    const dateStr =
      now.getFullYear() + '-' +
      String(now.getMonth() + 1).padStart(2, '0') + '-' +
      String(now.getDate()).padStart(2, '0') + ' ' +
      String(now.getHours()).padStart(2, '0') + ':' +
      String(now.getMinutes()).padStart(2, '0');

    const stats = getCourseStats(state, modules);
    const levelMap = {};
    masteryLevels.forEach(function (l) { levelMap[l.id] = l.label; });

    const lines = [];
    lines.push('# 《线性代数 × 医学 AI》学习复盘摘要');
    lines.push('');
    lines.push('- **导出时间**：' + dateStr);
    lines.push('- **整套课程总进度**：已完成 ' + stats.completedChapters + ' / ' + stats.totalChapters + ' 章（达到 L2 及以上记为完成）');
    lines.push(
      '- **分层练习统计**：已作答 ' + stats.answeredQuiz + ' / ' + stats.totalQuiz +
      ' 题｜当前答对 ' + stats.correctQuiz + ' 题｜首次无提示独立答对 ' + stats.firstTryCorrect +
      ' 题｜累计提示 ' + stats.totalHints + ' 次'
    );
    lines.push('');
    lines.push('## 一、各章掌握等级总览（L0–L5）');
    lines.push('');
    lines.push('| 模块 | 章节标题 | 掌握等级 | 本章进度 | 练习表现 | 提示次数 |');
    lines.push('|---|---|---|---|---|---|');

    const weakPoints = [];
    const drafts = [];

    modules.forEach(function (m) {
      const ms = state.modules[m.id] || createDefaultModuleState();
      let qCorrect = 0, qTotal = m.quizzes.length, qHints = 0;
      m.quizzes.forEach(function (q, idx) {
        const qr = ms.quiz[q.id];
        if (qr) {
          qHints += Number(qr.hintsUsed || 0);
          if (qr.correct) qCorrect++;
          if ((qr.attempts > 0 && !qr.firstTryCorrect) || !qr.correct && qr.attempts > 0) {
            weakPoints.push(
              '- **' + m.code + ' Q' + (idx + 1) + '（' + q.tier + '）**：' +
              (qr.correct ? '经提示/重试后答对' : '尚未答对') +
              '（尝试 ' + qr.attempts + ' 次，使用提示 ' + (qr.hintsUsed || 0) + ' 次）'
            );
          }
        }
      });
      lines.push(
        '| ' + m.code + ' | ' + m.shortTitle + ' | ' + (levelMap[ms.mastery] || ms.mastery) +
        ' | ' + ms.visitedSteps.length + ' / 5 步 | ' + qCorrect + ' / ' + qTotal + ' 对 | ' + qHints + ' 次 |'
      );
      if (ms.feynmanDraft && ms.feynmanDraft.trim()) {
        drafts.push('### ' + m.code + ' ' + m.title + '（' + ms.mastery + '）\n' + ms.feynmanDraft.trim());
      }
    });

    lines.push('');
    lines.push('## 二、错题与卡点记录');
    lines.push('');
    if (weakPoints.length) {
      weakPoints.forEach(function (w) { lines.push(w); });
    } else {
      lines.push('- 暂无错题或需提示卡点记录（或尚未开始答题）。');
    }

    lines.push('');
    lines.push('## 三、费曼复述草稿（可交由 AI 助教点评纠偏）');
    lines.push('');
    if (drafts.length) {
      drafts.forEach(function (d) { lines.push(d); lines.push(''); });
    } else {
      lines.push('- 尚未填写费曼复述草稿。');
    }

    return lines.join('\n');
  }

  function exportJsonString(state) {
    return JSON.stringify(state, null, 2);
  }

  function importJsonString(rawText, modules) {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object' || !parsed.modules) {
      throw new Error('备份文件格式不正确，缺少 modules 字段');
    }
    const merged = mergeWithDefaults(parsed, modules);
    saveState(merged);
    return merged;
  }

  const Storage = {
    STORAGE_KEY: STORAGE_KEY,
    createDefaultModuleState: createDefaultModuleState,
    createDefaultState: createDefaultState,
    loadState: loadState,
    saveState: saveState,
    resetModuleState: resetModuleState,
    resetAllState: resetAllState,
    getCourseStats: getCourseStats,
    generateMarkdownSummary: generateMarkdownSummary,
    exportJsonString: exportJsonString,
    importJsonString: importJsonString
  };

  global.LinAlgMedAI = global.LinAlgMedAI || {};
  global.LinAlgMedAI.Storage = Storage;
})(typeof window !== 'undefined' ? window : globalThis);
