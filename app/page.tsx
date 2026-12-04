'use client';
/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- Code panels need keyboard focus so long lines can be scrolled without a mouse. */
import { useEffect, useRef, useState, useCallback } from 'react';
import problems from '@/lib/problems.json';
import confetti from 'canvas-confetti';
import { Checkbox } from '@/components/ui/checkbox';
import {
  type ReviewRound,
  reconcileRound,
  resetRound,
  markRound,
} from '@/lib/review';
import allSolutions from '@/lib/solutions.json';
import {
  SidebarProvider,
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  BookOpen,
  CalendarDays,
  ArrowUpRight,
  Code2,
  Download,
  Upload,
  Check,
  ChevronRight,
  Lightbulb,
  Clock3,
  ArrowRight,
  ShieldCheck,
  Settings2,
  Copy,
  CircleCheck,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import {
  type StudyState,
  type Status,
  STORAGE_KEY,
  categories,
  labels,
  batches,
  dateKey,
  validDate,
  schedule,
  parseBackup,
  updateStatus,
} from '@/lib/study';
const solutions = allSolutions as Record<
  string,
  { hint: string; steps: string[]; time: string; space: string; code: string }
>;
type Problem = (typeof problems)[number];
const difficultyNames: Record<string, string> = {
  EASY: '简单',
  MEDIUM: '中等',
  HARD: '困难',
};
const englishCategories = [
  'HASH TABLE',
  'TWO POINTERS',
  'SLIDING WINDOW',
  'SUBSTRING',
  'ARRAY',
  'MATRIX',
  'LINKED LIST',
  'BINARY TREE',
  'GRAPH',
  'BACKTRACKING',
  'BINARY SEARCH',
  'STACK',
  'HEAP',
  'GREEDY',
  'DYNAMIC PROGRAMMING',
  'MULTIDIMENSIONAL DP',
  'TECHNIQUES',
];
function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('zh-CN', {
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  });
}
function Navigation({
  view,
  category,
  onNavigate,
  state,
  onExport,
  onImport,
}: {
  view: string;
  category: string;
  onNavigate: (v: string, c?: string) => void;
  state: StudyState | null;
  onExport: () => void;
  onImport: () => void;
}) {
  const { setOpenMobile, isMobile } = useSidebar();
  const go = (v: string, c?: string) => {
    onNavigate(v, c);
    if (isMobile) setOpenMobile(false);
  };
  return (
    <Sidebar>
      <SidebarHeader>
        <div className="brand">
          <Code2 />
          <b>
            拾题<span>HOT 100</span>
          </b>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              isActive={view === 'library'}
              onClick={() => go('library')}
            >
              <BookOpen />
              分类题库<span className="nav-count">100</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              isActive={view === 'review'}
              onClick={() => go('review')}
            >
              <Shuffle />
              乱序复习
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              isActive={view === 'plan'}
              onClick={() => go('plan')}
            >
              <CalendarDays />
              每日计划
              <ChevronRight className="ml-auto" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <p className="nav-label">知识地图 · 17 个分类</p>
        <nav aria-label="算法分类">
          {categories.map((c, i) => {
            const list = problems.filter((p) => p.category === c);
            const done = list.filter(
              (p) =>
                state?.entries[p.id] && state.entries[p.id].status !== 'todo',
            ).length;
            return (
              <button
                className={`category-nav ${view === 'library' && category === c ? 'selected' : ''}`}
                key={c}
                onClick={() => go('library', c)}
                aria-current={
                  view === 'library' && category === c ? 'page' : undefined
                }
              >
                <span>{String(i + 1).padStart(2, '0')}</span>
                <span>{c}</span>
                <span className="category-count">
                  {done}/{list.length}
                </span>
              </button>
            );
          })}
        </nav>
      </SidebarContent>
      <SidebarFooter>
        <div className="backup-actions">
          <button onClick={onExport} disabled={!state}>
            <Download size={15} />
            导出进度
          </button>
          <button onClick={onImport}>
            <Upload size={15} />
            导入备份
          </button>
        </div>
        <p className="sidebar-footnote">
          <ShieldCheck size={13} />
          仅保存在当前浏览器
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}
function ProblemCard({
  p,
  state,
  onStatus,
  disabled,
  roundCheck,
}: {
  p: Problem;
  state: StudyState | null;
  onStatus: (id: number, s: Status) => void;
  disabled: boolean;
  roundCheck?: { checked: boolean; onChange: (checked: boolean) => void };
}) {
  const [open, setOpen] = useState(false),
    [full, setFull] = useState(false),
    [copied, setCopied] = useState(false),
    [copyError, setCopyError] = useState(false);
  const status = state?.entries[p.id]?.status ?? 'todo';
  const solution = solutions[p.id];
  return (
    <div
      className={`problem-unit ${open ? 'expanded' : ''} ${roundCheck ? 'review-problem' : ''} ${roundCheck?.checked ? 'round-checked' : ''}`}
    >
      <article className="problem">
        {!roundCheck && (
          <span className={`status-icon ${status}`}>
            {status === 'mastered' ? (
              <CircleCheck size={19} />
            ) : status === 'review' ? (
              <RotateCcw size={18} />
            ) : (
              <span />
            )}
          </span>
        )}
        <span className="problem-id">
          {roundCheck ? p.id : String(p.id).padStart(3, '0')}
        </span>
        <a
          className="problem-title"
          href={`https://leetcode.cn/problems/${p.slug}/`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {p.title}
          <ArrowUpRight size={16} />
          <span className="sr-only">（在力扣中文站新窗口打开）</span>
        </a>
        <span className={`difficulty ${p.difficulty}`}>
          {difficultyNames[p.difficulty]}
        </span>
        {!roundCheck && (
          <Select
            value={status}
            onValueChange={(v) => {
              if (v) onStatus(p.id, v as Status);
            }}
            disabled={disabled}
          >
            <SelectTrigger
              className={`status-select ${status}`}
              aria-label={`${p.title}的学习状态`}
            >
              <SelectValue>{labels[status]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(labels).map(([s, label]) => (
                <SelectItem key={s} value={s}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <button
          className="text-button solution-toggle"
          onClick={() => {
            setOpen(!open);
            if (open) setFull(false);
          }}
          aria-expanded={open}
          aria-controls={`${roundCheck ? 'review' : 'solution'}-${p.id}`}
        >
          {open ? '收起' : '看提示'}
          <ChevronRight size={15} className={open ? 'rotate-90' : ''} />
        </button>
        {roundCheck && (
          <label className="round-check">
            <Checkbox
              checked={roundCheck.checked}
              onCheckedChange={roundCheck.onChange}
              aria-label={`${p.title}本轮完成`}
            />
            <span>本轮完成</span>
          </label>
        )}
      </article>
      {open && (
        <section
          className="solution-panel"
          id={`${roundCheck ? 'review' : 'solution'}-${p.id}`}
          aria-label={`${p.title}题解`}
        >
          <div className="hint">
            <Lightbulb size={19} />
            <div>
              <strong>先想一想</strong>
              <p>{solution.hint}</p>
            </div>
          </div>
          <button
            className="reveal-button"
            onClick={() => setFull(!full)}
            aria-expanded={full}
          >
            {full ? '收起完整题解' : '展开完整题解'}
            <ChevronRight size={16} className={full ? 'rotate-90' : ''} />
          </button>
          {full && (
            <div className="full-solution">
              <h3>解题思路</h3>
              <ol>
                {solution.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              <div className="code-header">
                <span>
                  <Code2 size={15} />
                  Python 3
                </span>
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(solution.code);
                      setCopied(true);
                      setCopyError(false);
                      setTimeout(() => setCopied(false), 1800);
                    } catch {
                      setCopyError(true);
                    }
                  }}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}{' '}
                  {copied
                    ? '已复制'
                    : copyError
                      ? '请选中代码复制'
                      : '复制代码'}
                </button>
              </div>
              <pre tabIndex={0} aria-label={`${p.title} Python 3 代码`}>
                <code>{solution.code}</code>
              </pre>
              {['链表', '二叉树'].includes(p.category) && (
                <p className="code-note">
                  ListNode、TreeNode 或 Node
                  由力扣环境提供，提交时保留题目给定的节点定义。
                </p>
              )}
              <div className="complexity">
                <div>
                  <h4>时间复杂度</h4>
                  <p>{solution.time}</p>
                </div>
                <div>
                  <h4>空间复杂度</h4>
                  <p>{solution.space}</p>
                </div>
              </div>
              <p className="code-note">
                本站独立编写的学习题解；先理解，再尝试关掉题解独立重写。复杂度采用常用的单位成本计算模型。
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
function ReviewPanel({
  state,
  active,
  onLibrary,
}: {
  state: StudyState | null;
  active: boolean;
  onLibrary: () => void;
}) {
  const [round, setRound] = useState<ReviewRound>({
    order: [],
    checked: [],
    generation: 0,
  });
  const roundRef = useRef(round);
  const initialized = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const visible = useRef(active);
  visible.current = active;
  const eligible = problems
    .filter((p) =>
      ['review', 'mastered'].includes(state?.entries[p.id]?.status ?? ''),
    )
    .map((p) => p.id);
  const signature = eligible.join(',');
  const writeRound = (next: ReviewRound) => {
    roundRef.current = next;
    setRound(next);
  };
  useEffect(() => {
    if (!active && !initialized.current) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      initialized.current = true;
      const ids = signature ? signature.split(',').map(Number) : [];
      const next = reconcileRound(roundRef.current, ids);
      roundRef.current = next;
      setRound(next);
    });
    return () => {
      cancelled = true;
    };
  }, [signature, active]);
  const stopCelebration = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    confetti.reset();
  };
  useEffect(() => {
    if (!active) stopCelebration();
    return stopCelebration;
  }, [active]);
  const celebrate = () => {
    stopCelebration();
    const burst = () => {
      if (!visible.current) return;
      const options = {
        particleCount: 90,
        spread: 72,
        startVelocity: 78,
        gravity: 1.05,
        ticks: 140,
        scalar: 1.15,
        disableForReducedMotion: true,
        colors: ['#245bea', '#49cba0', '#ffcc56', '#f58aa4'],
      };
      void confetti({ ...options, angle: 55, origin: { x: 0, y: 0.78 } });
      void confetti({ ...options, angle: 125, origin: { x: 1, y: 0.78 } });
    };
    burst();
    timer.current = setTimeout(burst, 220);
  };
  const allowed = new Set(eligible);
  const items = round.order
    .filter((id) => allowed.has(id))
    .map((id) => problems.find((p) => p.id === id)!);
  const done = round.checked.filter((id) => allowed.has(id)).length;
  return (
    <section hidden={!active} className="review-section" aria-label="乱序复习">
      <div className="section-heading review-heading">
        <div>
          <h2>乱序复习</h2>
          <p>打破顺序，用自己的思路再做一次。</p>
        </div>
        <button
          className="primary-button"
          disabled={!items.length}
          onClick={() => {
            stopCelebration();
            writeRound(resetRound(roundRef.current));
          }}
        >
          <Shuffle size={17} />
          换一组顺序
        </button>
      </div>
      <div className="round-progress">
        <span aria-live="polite">
          本轮已完成 <strong>{done}</strong> / {items.length}
        </span>
        <Progress
          value={items.length ? (done / items.length) * 100 : 0}
          aria-label="本轮复习进度"
        />
        {items.length > 0 && done === items.length && (
          <span className="round-success">本轮全部完成，做得好！</span>
        )}
      </div>
      <p className="review-note">
        本轮勾选独立记录；换一组顺序或刷新页面后清空，原有学习进度保留。
      </p>
      {!items.length ? (
        <div className="empty-state">
          <Shuffle size={32} />
          <h3>做过的题，会在这里相遇</h3>
          <p>
            先在分类题库中将题目标记为“待复习”或“已掌握”，再来挑战乱序复习。
          </p>
          <button className="primary-button" onClick={onLibrary}>
            前往分类题库
          </button>
        </div>
      ) : (
        <div className="problem-list" key={round.generation}>
          {items.map((p) => (
            <ProblemCard
              key={p.id}
              p={p}
              state={state}
              disabled={false}
              onStatus={() => {}}
              roundCheck={{
                checked: round.checked.includes(p.id),
                onChange: (checked) => {
                  const wasChecked = roundRef.current.checked.includes(p.id);
                  writeRound(markRound(roundRef.current, p.id, checked));
                  if (checked && !wasChecked) celebrate();
                },
              }}
            />
          ))}
        </div>
      )}
    </section>
  );
}
export default function Home() {
  const [state, setState] = useState<StudyState | null>(null),
    [loaded, setLoaded] = useState(false),
    [notice, setNotice] = useState(''),
    [saveWarning, setSaveWarning] = useState('');
  const stateRef = useRef<StudyState | null>(null);
  const [view, setView] = useState('library'),
    [category, setCategory] = useState(categories[0]);
  const [today, setToday] = useState(dateKey()),
    [settings, setSettings] = useState(false),
    [startInput, setStartInput] = useState(dateKey()),
    [pendingImport, setPendingImport] = useState<StudyState | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let mounted = true;
    queueMicrotask(() => {
      if (!mounted) return;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const saved = parseBackup(raw);
          stateRef.current = saved;
          setState(saved);
          setStartInput(saved.startDate);
        }
      } catch {
        setSaveWarning(
          '本地进度暂时无法读取。请先导出原始记录或导入有效备份，再开始新计划。',
        );
      }
      setLoaded(true);
    });
    const updateClock = () => setToday(dateKey());
    const timer = setInterval(updateClock, 30000);
    window.addEventListener('focus', updateClock);
    const sync = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      try {
        const saved = e.newValue ? parseBackup(e.newValue) : null;
        stateRef.current = saved;
        setState(saved);
        setNotice('已同步另一个标签页的进度。');
      } catch {
        setSaveWarning('其他标签页写入的进度无效，当前进度已保留。');
      }
    };
    window.addEventListener('storage', sync);
    return () => {
      mounted = false;
      clearInterval(timer);
      window.removeEventListener('focus', updateClock);
      window.removeEventListener('storage', sync);
    };
  }, []);
  const commit = useCallback((next: StudyState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSaveWarning('');
    } catch {
      setSaveWarning(
        '浏览器未能保存进度。当前操作仍在本页，请及时导出备份，避免关闭后丢失。',
      );
    }
    stateRef.current = next;
    setState(next);
  }, []);
  const changeStatus = useCallback(
    (id: number, status: Status) => {
      const current = stateRef.current;
      if (!current) return;
      commit(updateStatus(current, id, status));
    },
    [commit],
  );
  useEffect(() => {
    type Tool = {
      name: string;
      description: string;
      inputSchema: object;
      annotations: { readOnlyHint: boolean };
      execute: (input: unknown) => unknown;
    };
    const context = (
      document as Document & {
        modelContext?: {
          registerTool: (
            tool: Tool,
            options: { signal: AbortSignal },
          ) => void | Promise<void>;
        };
      }
    ).modelContext;
    if (!context) return;
    const controller = new AbortController();
    const read: Tool = {
      name: 'read_study_progress',
      description: '读取当前浏览器的热题100进度与每日计划。',
      inputSchema: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      execute: () => ({
        state: stateRef.current,
        plan: stateRef.current ? schedule(stateRef.current) : [],
      }),
    };
    const update: Tool = {
      name: 'update_problem_status',
      description: '记录一道题的学习状态，与网页手动标记保持一致。',
      inputSchema: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          status: { type: 'string', enum: ['todo', 'review', 'mastered'] },
        },
        required: ['id', 'status'],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false },
      execute: async (input) => {
        if (!input || typeof input !== 'object')
          throw new Error('需要题号和状态');
        const { id, status } = input as { id: number; status: Status };
        if (!stateRef.current) throw new Error('请先在网页设置开始日期');
        const next = updateStatus(stateRef.current, id, status);
        commit(next);
        await new Promise((resolve) => setTimeout(resolve, 0));
        return { id, entry: next.entries[id] };
      },
    };
    for (const tool of [read, update]) {
      try {
        Promise.resolve(
          context.registerTool(tool, { signal: controller.signal }),
        ).catch(() => {});
      } catch {}
    }
    return () => controller.abort();
  }, [commit]);
  const exportBackup = () => {
    let raw: string | null = null;
    try {
      raw = stateRef.current
        ? JSON.stringify(stateRef.current, null, 2)
        : localStorage.getItem(STORAGE_KEY);
    } catch {}
    if (!raw) {
      setNotice('还没有可导出的进度。');
      return;
    }
    const url = URL.createObjectURL(
      new Blob([raw], { type: 'application/json' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `拾题进度-${dateKey()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice('进度备份已导出，可以在其他浏览器中导入。');
  };
  const startPlan = () => {
    if (!validDate(startInput)) {
      setNotice('请选择有效的开始日期。');
      return;
    }
    commit(
      stateRef.current
        ? { ...stateRef.current, startDate: startInput }
        : { version: 1, startDate: startInput, entries: {} },
    );
    setSettings(false);
    setNotice('学习计划已保存。');
  };
  const entries = Object.values(state?.entries ?? {}),
    done = entries.filter((e) => e.status !== 'todo').length,
    review = entries.filter((e) => e.status === 'review').length,
    mastered = entries.filter((e) => e.status === 'mastered').length;
  const plan = state ? schedule(state, today) : [],
    active = plan.find((d) => !d.complete),
    finishedDays = plan.filter((d) => d.complete).length;
  const selectedProblems = problems.filter((p) => p.category === category),
    categoryDone = selectedProblems.filter(
      (p) => state?.entries[p.id] && state.entries[p.id].status !== 'todo',
    ).length;
  const nav = (v: string, c?: string) => {
    setView(v);
    if (c) setCategory(c);
  };
  return (
    <SidebarProvider>
      <Navigation
        view={view}
        category={category}
        onNavigate={nav}
        state={state}
        onExport={exportBackup}
        onImport={() => fileInput.current?.click()}
      />
      <SidebarInset>
        <header className="topbar">
          <SidebarTrigger aria-label="展开或收起目录" />
          <span>
            我的学习空间{' '}
            <span className="breadcrumb">
              /{' '}
              {view === 'library'
                ? '分类题库'
                : view === 'review'
                  ? '乱序复习'
                  : '每日计划'}
            </span>
          </span>
          <span className="local-note">
            <span className={`save-dot ${saveWarning ? 'warning' : ''}`} />
            {!loaded
              ? '读取进度中'
              : saveWarning
                ? '保存需要注意'
                : '本地自动保存'}
          </span>
          <button
            className="icon-button"
            aria-label="设置计划开始日期"
            onClick={() => {
              setStartInput(state?.startDate ?? today);
              setSettings(true);
            }}
          >
            <Settings2 size={18} />
          </button>
        </header>
        <main className="workspace">
          <div className="page-heading">
            <div>
              <div className="eyebrow">LEETCODE · 学习工作台</div>
              <h1>
                {view === 'library'
                  ? '每一道题，都进一步'
                  : view === 'review'
                    ? '换个顺序，检验真正掌握'
                    : '把进步，写进每一天'}
                <span className="blue-dot">.</span>
              </h1>
              <p className="intro">
                {view === 'library'
                  ? '从一个知识点开始，系统刷完热题 100。'
                  : view === 'review'
                    ? '不靠分类提示，不靠位置记忆，让每道题重新成为一次挑战。'
                    : '同类集中练习，由易到难，按自己的节奏前进。'}
              </p>
            </div>
            <span className="python-badge">
              <Code2 size={17} />
              Python 3
            </span>
          </div>
          {notice && (
            <output className="notice">
              {notice}
              <button aria-label="关闭提示" onClick={() => setNotice('')}>
                ×
              </button>
            </output>
          )}
          {saveWarning && (
            <div className="warning-box" role="alert">
              {saveWarning}
              <button onClick={exportBackup}>导出记录</button>
            </div>
          )}
          {loaded && !state && (
            <section className="start-banner">
              <div>
                <h2>从今天，开始第一轮</h2>
                <p>
                  选择开始日期，自动生成 {batches.length}{' '}
                  个学习日；进度随时保存。
                </p>
              </div>
              <label>
                开始日期
                <input
                  type="date"
                  value={startInput}
                  min="2000-01-01"
                  max="2199-12-31"
                  onChange={(e) => setStartInput(e.target.value)}
                />
              </label>
              <button className="primary-button" onClick={startPlan}>
                生成我的计划
                <ArrowRight size={16} />
              </button>
            </section>
          )}
          <section className="stats">
            <div>
              <span>已完成</span>
              <strong>
                {done} <small>/ 100</small>
              </strong>
              <Progress value={done} aria-label={`总完成进度 ${done}%`} />
              <p className="progress-caption">
                已掌握 {mastered} · 待复习 {review}
              </p>
            </div>
            <div>
              <span>待复习</span>
              <strong>
                {review} <small>题</small>
              </strong>
              <p>理解之后，再独立写一次</p>
            </div>
            <div>
              <span>每日学习</span>
              <strong>
                60 <small>分钟</small>
              </strong>
              <p>每周 7 天 · 未完成自动顺延</p>
            </div>
          </section>
          <ReviewPanel
            state={state}
            active={view === 'review'}
            onLibrary={() => setView('library')}
          />
          {view === 'library' ? (
            <>
              <div className="library-layout">
                <section>
                  <div className="section-heading">
                    <div>
                      <p className="eyebrow">
                        {String(categories.indexOf(category) + 1).padStart(
                          2,
                          '0',
                        )}{' '}
                        / {englishCategories[categories.indexOf(category)]}
                      </p>
                      <h2>
                        {category}
                        <span className="heading-count">
                          {selectedProblems.length} 题
                        </span>
                      </h2>
                    </div>
                    <span>简单 → 中等 → 困难</span>
                  </div>
                  <div className="category-progress">
                    <Progress
                      value={(categoryDone / selectedProblems.length) * 100}
                      aria-label={`${category}完成进度`}
                    />
                    <span>
                      {categoryDone}/{selectedProblems.length} 已完成
                    </span>
                  </div>
                  <div className="problem-list" key={category}>
                    {selectedProblems.map((p) => (
                      <ProblemCard
                        key={p.id}
                        p={p}
                        state={state}
                        onStatus={changeStatus}
                        disabled={!state}
                      />
                    ))}
                  </div>
                  <div className="legend">
                    <span>
                      <span className="legend-dot" />
                      未开始
                    </span>
                    <span>
                      <RotateCcw size={13} />
                      看题解后通过 → 待复习
                    </span>
                    <span>
                      <CircleCheck size={14} />
                      独立写出并解释 → 已掌握
                    </span>
                  </div>
                  <div className="category-bottom">
                    <span>分类 {categories.indexOf(category) + 1} / 17</span>
                    {categories.indexOf(category) < 16 && (
                      <button
                        className="text-button"
                        onClick={() =>
                          setCategory(
                            categories[categories.indexOf(category) + 1],
                          )
                        }
                      >
                        下一个：{categories[categories.indexOf(category) + 1]}
                        <ArrowRight size={15} />
                      </button>
                    )}
                  </div>
                </section>
                <aside className="daily-card">
                  <span className="daily-icon">
                    <CalendarDays size={21} />
                  </span>
                  <p className="eyebrow">每日计划</p>
                  <h3>
                    {active
                      ? `学习日 ${String(active.index + 1).padStart(2, '0')}`
                      : done === 100
                        ? '第一轮已完成'
                        : '准备好开始了吗'}
                  </h3>
                  <p className="daily-date">
                    {active
                      ? formatDate(active.date)
                      : state
                        ? '继续巩固待复习题目'
                        : '每天留出 60 分钟'}
                  </p>
                  {active && (
                    <>
                      <div className="daily-divider" />
                      <p className="daily-category">
                        {active.items[0].category}
                      </p>
                      {active.items.map((p) => (
                        <div className="daily-item" key={p.id}>
                          <span
                            className={
                              state?.entries[p.id] &&
                              state.entries[p.id].status !== 'todo'
                                ? 'done-tiny'
                                : ''
                            }
                          >
                            {state?.entries[p.id] &&
                            state.entries[p.id].status !== 'todo' ? (
                              <Check size={12} />
                            ) : null}
                          </span>
                          {p.title}
                        </div>
                      ))}
                      <span className="daily-estimate">
                        <Clock3 size={14} />约 {active.minutes} 分钟 ·{' '}
                        {active.items.length} 题
                      </span>
                    </>
                  )}
                  <button
                    className="primary-button"
                    onClick={() => setView('plan')}
                  >
                    查看每日计划
                    <ArrowRight size={16} />
                  </button>
                  <p className="daily-footnote">先尝试，再提示，最后看题解。</p>
                </aside>
              </div>
            </>
          ) : view === 'review' ? null : (
            <section className="plan-section">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">YOUR STUDY ROUTINE</p>
                  <h2>我的刷题日程</h2>
                </div>
                <button
                  className="text-button"
                  onClick={() => {
                    setStartInput(state?.startDate ?? today);
                    setSettings(true);
                  }}
                >
                  <Settings2 size={15} />
                  开始日期
                </button>
              </div>
              <div className="plan-info">
                <span>
                  {state
                    ? `${formatDate(state.startDate)} 开始`
                    : '请先生成学习计划'}{' '}
                  · 已完成 {finishedDays}/{batches.length} 个学习日
                </span>
                <p>
                  简单约 20 分钟，中等约 40 分钟，困难约 60
                  分钟。同一分类内按难度安排；时间是参考，未完成的学习日会自动顺延。
                </p>
              </div>
              <Tabs defaultValue="upcoming">
                <TabsList className="plan-tabs">
                  <TabsTrigger value="upcoming">学习日程</TabsTrigger>
                  <TabsTrigger value="history">
                    已完成 · {finishedDays}
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="upcoming">
                  {plan
                    .filter((d) => !d.complete)
                    .map((d) => (
                      <section
                        className={`plan-day ${d.index === active?.index ? 'current' : ''}`}
                        key={d.index}
                      >
                        <div className="day-heading">
                          <div className="day-number">
                            {String(d.index + 1).padStart(2, '0')}
                          </div>
                          <div>
                            <h3>
                              {d.items[0].category}{' '}
                              {d.index === active?.index && (
                                <span className="current-label">
                                  {d.date === today ? '今日任务' : '下一学习日'}
                                </span>
                              )}
                            </h3>
                            <p>
                              {formatDate(d.date)} · 约 {d.minutes} 分钟
                            </p>
                          </div>
                          <span className="day-count">
                            {
                              d.items.filter(
                                (p) =>
                                  state?.entries[p.id] &&
                                  state.entries[p.id].status !== 'todo',
                              ).length
                            }
                            /{d.items.length} 完成
                          </span>
                        </div>
                        <div className="problem-list">
                          {d.items.map((p) => (
                            <ProblemCard
                              key={p.id}
                              p={p}
                              state={state}
                              onStatus={changeStatus}
                              disabled={!state}
                            />
                          ))}
                        </div>
                      </section>
                    ))}
                  {state && !active && (
                    <div className="empty-state">
                      <CircleCheck size={40} />
                      <h3>100 题，第一轮完成！</h3>
                      <p>
                        还有 {review} 道待复习。回到分类题库，试着独立重写一次。
                      </p>
                      <button
                        className="primary-button"
                        onClick={() => setView('library')}
                      >
                        回到分类题库
                      </button>
                    </div>
                  )}
                </TabsContent>
                <TabsContent value="history">
                  {plan
                    .filter((d) => d.complete)
                    .map((d) => (
                      <section className="plan-day" key={d.index}>
                        <div className="day-heading">
                          <div className="day-number completed-number">
                            <Check size={20} />
                          </div>
                          <div>
                            <h3>
                              学习日 {d.index + 1} · {d.items[0].category}
                            </h3>
                            <p>{formatDate(d.date)} 完成</p>
                          </div>
                        </div>
                        <div className="problem-list">
                          {d.items.map((p) => (
                            <ProblemCard
                              key={p.id}
                              p={p}
                              state={state}
                              onStatus={changeStatus}
                              disabled={!state}
                            />
                          ))}
                        </div>
                      </section>
                    ))}
                  {!finishedDays && (
                    <div className="empty-state">
                      <BookOpen size={32} />
                      <h3>完成记录会留在这里</h3>
                      <p>
                        一个学习日的题目都标为“待复习”或“已掌握”后，便会出现在这里。
                      </p>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </section>
          )}
          <footer className="source">
            题单与难度：
            <a
              href="https://leetcode.cn/studyplan/top-100-liked/"
              target="_blank"
              rel="noreferrer"
            >
              力扣中文站 · 热题 100
              <ArrowUpRight size={12} />
            </a>
            <span>核对于 2026.09.07 · 学习状态由你手动记录</span>
          </footer>
        </main>
      </SidebarInset>
      <input
        type="file"
        accept=".json,application/json"
        ref={fileInput}
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          try {
            if (file.size > 500000)
              throw new Error('文件过大，请选择本站导出的进度备份。');
            setPendingImport(parseBackup(await file.text()));
          } catch (err) {
            setNotice(
              err instanceof Error
                ? err.message
                : '备份读取失败，已有进度未改变。',
            );
          }
        }}
      />
      <Dialog open={settings} onOpenChange={setSettings}>
        <DialogContent className="settings-dialog">
          <DialogHeader>
            <DialogTitle>设置学习计划</DialogTitle>
            <DialogDescription>
              每周 7 天，每天约 60
              分钟。修改开始日期会重新计算未完成日程，已完成记录保留。
            </DialogDescription>
          </DialogHeader>
          <label className="date-label">
            开始日期
            <input
              type="date"
              value={startInput}
              min="2000-01-01"
              max="2199-12-31"
              onChange={(e) => setStartInput(e.target.value)}
            />
          </label>
          <DialogFooter>
            <button className="primary-button" onClick={startPlan}>
              保存计划
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!pendingImport}
        onOpenChange={(open) => {
          if (!open) setPendingImport(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>恢复备份进度</DialogTitle>
            <DialogDescription>
              此备份包含{' '}
              {
                Object.values(pendingImport?.entries ?? {}).filter(
                  (e) => e.status !== 'todo',
                ).length
              }{' '}
              道已完成题目，开始日期为 {pendingImport?.startDate}
              。恢复后会替换当前浏览器的进度。
            </DialogDescription>
          </DialogHeader>
          <button className="text-button" onClick={exportBackup}>
            先导出当前进度
          </button>
          <DialogFooter>
            <button
              className="secondary-button"
              onClick={() => setPendingImport(null)}
            >
              取消
            </button>
            <button
              className="primary-button"
              onClick={() => {
                if (pendingImport) {
                  commit(pendingImport);
                  setStartInput(pendingImport.startDate);
                  setPendingImport(null);
                  setNotice('备份已恢复，分类进度和每日计划已更新。');
                }
              }}
            >
              确认恢复
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}
