import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Dices, Upload, Volume2, VolumeX } from 'lucide-react';
import { CHALLENGES, CHALLENGE_MAP, type Challenge } from './data/challenges';
import { STYLES, STYLE_MAP, type StyleDef } from './data/styles';
import { drawPenalties, type Penalty } from './data/penalties';
import { useSound } from './hooks/useSound';
import { encodeResult, decodeResult, shareUrlFor } from './lib/code';
import { drawLoadout, getStylePools, pick } from './lib/draw';
import { ITEMS } from './lib/items';
import type { DrawResult, Item, Loadout, Route } from './lib/types';
import { ChallengeCard } from './components/ChallengeCard';
import { ImportModal } from './components/ImportModal';
import { ItemDetailModal } from './components/ItemDetailModal';
import { ItemTile } from './components/ItemTile';
import { PosterModal } from './components/PosterModal';

type SlotKey = keyof Loadout;

const MAIN_SLOTS: Array<{ key: SlotKey; label: string }> = [
  { key: 'weapon', label: '主武器' },
  { key: 'helmet', label: '头盔' },
  { key: 'armor', label: '防弹衣' },
  { key: 'rig', label: '胸挂' },
];

const SUPPORT_SLOTS: Array<{ key: SlotKey; label: string }> = [
  { key: 'sidearm', label: '副武器' },
  { key: 'backpack', label: '背包' },
  { key: 'headset', label: '耳机' },
];

const ALL_SLOTS: SlotKey[] = ['weapon', 'helmet', 'armor', 'rig', 'sidearm', 'backpack', 'headset'];

const STOP_DELAYS: Record<SlotKey, number> = {
  weapon: 820,
  helmet: 1000,
  armor: 1180,
  rig: 1360,
  sidearm: 1540,
  backpack: 1720,
  headset: 1900,
};

const REVEAL_DELAY = 2280;

async function writeClipboard(text: string): Promise<void> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
  } catch {
    // fall through to execCommand
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  ta.remove();
  if (!ok) throw new Error('copy failed');
}

function routeLabel(route: Route): string {
  return route === 'plate' ? '插板胸挂路线' : '防弹衣 + 普通胸挂';
}

export default function App() {
  const [selectedStyle, setSelectedStyle] = useState<string>('random');
  const [result, setResult] = useState<DrawResult | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [challengeVisible, setChallengeVisible] = useState(false);
  const [spinMap, setSpinMap] = useState<Partial<Record<SlotKey, Item | null>>>({});
  const [settlement, setSettlement] = useState<'idle' | 'success' | 'failure'>('idle');
  const [penalties, setPenalties] = useState<Penalty[]>([]);
  const [detailItem, setDetailItem] = useState<Item | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem('b13.sound') !== 'off';
    } catch {
      return true;
    }
  });

  const timersRef = useRef<number[]>([]);
  const intervalRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const spinningRef = useRef(false);

  const { click, lever, tick, reveal, hidden } = useSound(soundOn);

  useEffect(() => {
    try {
      localStorage.setItem('b13.sound', soundOn ? 'on' : 'off');
    } catch {
      // ignore
    }
  }, [soundOn]);

  const clearSpinTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    if (intervalRef.current != null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => () => {
    clearSpinTimers();
    if (toastTimerRef.current != null) window.clearTimeout(toastTimerRef.current);
  }, [clearSpinTimers]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current != null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const spin = useCallback(() => {
    if (spinningRef.current) return;
    clearSpinTimers();
    spinningRef.current = true;

    const final = drawLoadout({ styleId: selectedStyle, rng: Math.random });
    const style = STYLE_MAP.get(final.styleId);
    if (!style) {
      spinningRef.current = false;
      return;
    }
    const pools = getStylePools(style, final.route);
    const poolBySlot: Record<SlotKey, Item[]> = {
      weapon: pools.weapon,
      helmet: pools.helmet,
      armor: pools.armor,
      rig: pools.rig,
      sidearm: pools.sidearm,
      backpack: pools.backpack,
      headset: pools.headset,
    };
    const activeSlots = ALL_SLOTS.filter(k => !(k === 'armor' && final.route === 'plate'));

    setResult(final);
    setSettlement('idle');
    setPenalties([]);
    setChallengeVisible(false);
    setDetailItem(null);
    setPosterOpen(false);

    lever();

    const reduceMotion = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      setSpinMap({});
      setSpinning(false);
      setChallengeVisible(true);
      spinningRef.current = false;
      const challenge = CHALLENGE_MAP.get(final.challengeId);
      if (challenge?.hidden) hidden(); else reveal();
      return;
    }

    const initial: Partial<Record<SlotKey, Item | null>> = {};
    for (const k of activeSlots) initial[k] = pick(poolBySlot[k], Math.random);
    if (final.route === 'plate') initial.armor = null;
    setSpinMap(initial);
    setSpinning(true);

    const stopped = new Set<SlotKey>();
    intervalRef.current = window.setInterval(() => {
      setSpinMap(prev => {
        const next = { ...prev };
        for (const k of activeSlots) {
          if (!stopped.has(k)) next[k] = pick(poolBySlot[k], Math.random);
        }
        return next;
      });
    }, 70);

    for (const k of activeSlots) {
      timersRef.current.push(window.setTimeout(() => {
        stopped.add(k);
        setSpinMap(prev => ({ ...prev, [k]: final.loadout[k] }));
        tick();
      }, STOP_DELAYS[k]));
    }

    timersRef.current.push(window.setTimeout(() => {
      clearSpinTimers();
      setSpinMap({});
      setSpinning(false);
      setChallengeVisible(true);
      spinningRef.current = false;
      const challenge = CHALLENGE_MAP.get(final.challengeId);
      if (challenge?.hidden) hidden(); else reveal();
    }, REVEAL_DELAY));
  }, [clearSpinTimers, hidden, lever, reveal, selectedStyle, tick]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(target.tagName)) return;
      if (document.querySelector('.modal-overlay')) return;
      e.preventDefault();
      spin();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [spin]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('c');
    if (!code) return;
    try {
      const imported = decodeResult(code);
      setResult(imported);
      setSelectedStyle(imported.styleId);
      setChallengeVisible(true);
      setSettlement('idle');
      setPenalties([]);
    } catch {
      showToast('链接里的配装码无法读取');
    }
  }, [showToast]);

  const handleImport = (imported: DrawResult) => {
    clearSpinTimers();
    spinningRef.current = false;
    setSpinning(false);
    setSpinMap({});
    setResult(imported);
    setSelectedStyle(imported.styleId);
    setChallengeVisible(true);
    setSettlement('idle');
    setPenalties([]);
    setImportOpen(false);
    showToast('已读取队友配装');
  };

  const handleFailure = () => {
    if (!result || settlement !== 'idle') return;
    const challenge = CHALLENGE_MAP.get(result.challengeId);
    if (!challenge) return;
    setSettlement('failure');
    setPenalties(drawPenalties(challenge.hidden ? 2 : 1));
    click();
  };

  const handleSuccess = () => {
    if (!result || settlement !== 'idle') return;
    setSettlement('success');
    setPenalties([]);
    click();
  };

  const challenge = result ? CHALLENGE_MAP.get(result.challengeId) : undefined;
  const resultStyle = result ? STYLE_MAP.get(result.styleId) : undefined;
  const code = result ? encodeResult(result) : '';
  const shareUrl = result ? shareUrlFor(code) : null;

  const selectedStyleDef: StyleDef | undefined = selectedStyle === 'random' ? undefined : STYLE_MAP.get(selectedStyle);
  const revealed = !!result && challengeVisible && !spinning;

  const slotItem = (slot: SlotKey): Item | null | undefined => {
    if (!result) return undefined;
    if (spinning) {
      if (slot === 'armor' && result.route === 'plate') return null;
      return spinMap[slot];
    }
    return result.loadout[slot];
  };

  const placeholderFor = (slot: SlotKey): string => {
    if (!result) return slot === 'armor' ? '—' : '待抽取';
    if (slot === 'armor' && result.route === 'plate') return '插板胸挂替代';
    if (slot === 'helmet' && result.loadout.helmet === null) return '未佩戴';
    if (slot === 'headset' && result.loadout.headset === null) return '无法佩戴';
    return '—';
  };

  const copyCode = async () => {
    if (!result || spinning) return;
    try {
      await writeClipboard(code);
      showToast('配装码已复制');
    } catch {
      showToast('复制失败，请手动选中配装码');
    }
  };

  const copyLink = async () => {
    if (!shareUrl) return;
    try {
      await writeClipboard(shareUrl);
      showToast('分享链接已复制');
    } catch {
      showToast('复制失败');
    }
  };

  const hiddenCount = CHALLENGES.filter(c => c.hidden).length;

  return (
    <div className="app">
      <div className="bg-grid" aria-hidden="true" />
      <a className="skip-link" href="#main">跳到主要内容</a>
      <div className="topbar-wrap">
        <header className="topbar">
          <div className="brand">
            <div className="brand-mark"><Dices size={22} strokeWidth={1.8} /></div>
            <div className="brand-text">
              <strong>BUNKER <em>13</em></strong>
              <span>塔科夫军械轮盘</span>
            </div>
          </div>
          <div className="top-actions">
            <button type="button" className="btn btn-ghost" onClick={() => { click(); setImportOpen(true); }} disabled={spinning}>
              <Upload size={15} /> 导入配装码
            </button>
            <button
              type="button"
              className="icon-btn power-switch"
              data-on={soundOn ? 'true' : 'false'}
              onClick={() => { setSoundOn(v => !v); }}
              aria-pressed={soundOn}
              aria-label={soundOn ? '关闭操作音效' : '开启操作音效'}
              title={soundOn ? '操作音效：开' : '操作音效：关'}
            >
              {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
          </div>
        </header>
      </div>

      <main id="main">
        <section className="hero">
          <div className="hero-copy-block">
            <div className="eyebrow">NON-OFFICIAL FAN TOOL / ESCAPE FROM TARKOV</div>
            <h1>抽到什么，<span>就穿什么。</span></h1>
            <p className="hero-copy">真实塔科夫物品池 + 行动档案 + 挑战卡。拉一下摇杆，把下一局交给运气。</p>
            <div className="stat-row">
              <div><em>ITEMS</em><b>{ITEMS.length}</b><span>真实物品</span></div>
              <div><em>DOSSIERS</em><b>{STYLES.length}</b><span>行动档案</span></div>
              <div><em>CHALLENGES</em><b>{CHALLENGES.length}</b><span>挑战卡</span></div>
              <div><em>HIDDEN</em><b>{hiddenCount}</b><span>隐藏挑战</span></div>
            </div>
          </div>
          <div className="hero-hud" aria-hidden="true">
            <span className="hud-corner hud-tl" />
            <span className="hud-corner hud-tr" />
            <span className="hud-corner hud-bl" />
            <span className="hud-corner hud-br" />
            <div className="hud-ring hud-ring-outer" />
            <div className="hud-ring hud-ring-mid" />
            <div className="hud-ring hud-ring-inner" />
            <div className="hud-sweep" />
            <div className="hud-core">
              <small>BUNKER</small>
              <strong>13</strong>
              <span>TRK-ROULETTE</span>
            </div>
            <span className="hud-label hud-label-top">TARGET // EFT</span>
            <span className="hud-label hud-label-bottom">CLASSIFIED · 13</span>
            <span className="hud-mark hud-mark-1" />
            <span className="hud-mark hud-mark-2" />
            <span className="hud-mark hud-mark-3" />
            <span className="hud-mark hud-mark-4" />
          </div>
        </section>

        <section className="dossier-section">
          <div className="section-head">
            <div>
              <div className="eyebrow">01 / OPERATION DOSSIER</div>
              <h2>选择行动档案</h2>
            </div>
            <div className="section-note">档案决定从哪些物品池抽</div>
          </div>

          <div className="dossier-strip" role="listbox" aria-label="行动档案">
            <button
              type="button"
              className={`dossier-pill dossier-pill-random${selectedStyle === 'random' ? ' is-active' : ''}`}
              onClick={() => { click(); setSelectedStyle('random'); }}
              disabled={spinning}
              role="option"
              aria-selected={selectedStyle === 'random'}
            >
              <span className="dossier-index">RND</span>
              <span className="dossier-name">随机档案</span>
              <span className="dossier-en">RANDOM DOSSIER</span>
            </button>
            {STYLES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={`dossier-pill${selectedStyle === s.id ? ' is-active' : ''}`}
                style={{ '--accent': s.accent } as CSSProperties}
                onClick={() => { click(); setSelectedStyle(s.id); }}
                disabled={spinning}
                role="option"
                aria-selected={selectedStyle === s.id}
              >
                <span className="dossier-index">{String(i + 1).padStart(2, '0')}</span>
                <span className="dossier-name">{s.name}</span>
                <span className="dossier-en">{s.en}</span>
              </button>
            ))}
          </div>

          <div className="dossier-info">
            <div className="dossier-info-glyph" style={{ color: selectedStyleDef?.accent || '#e3a94f' }} aria-hidden="true">
              {selectedStyleDef ? selectedStyleDef.name.slice(0, 1) : '?'}
            </div>
            <div className="dossier-info-body">
              <div className="dossier-info-name">
                {selectedStyleDef ? selectedStyleDef.name : '随机档案'}
                {selectedStyleDef ? <span>{selectedStyleDef.en}</span> : <span>ANY DOSSIER</span>}
              </div>
              <p>{selectedStyleDef ? selectedStyleDef.desc : `从全部 ${STYLES.length} 份行动档案里随机抽一份，每个档案的配装规则都不同。`}</p>
              {selectedStyleDef ? (
                <div className="dossier-badges">
                  <span className="badge">
                    {selectedStyleDef.route === 'any'
                      ? '普通胸挂 / 插板胸挂双路线'
                      : `${routeLabel(selectedStyleDef.route)} · 固定路线`}
                  </span>
                  {selectedStyleDef.noHelmetChance ? <span className="badge badge-hot">可能不戴头盔</span> : null}
                </div>
              ) : null}
            </div>
          </div>
        </section>

        <section className="machine-section">
          <div className="section-head">
            <div>
              <div className="eyebrow">02 / LOADOUT ROULETTE</div>
              <h2>黑匣轮盘</h2>
            </div>
            <div className="section-note">所有物品均来自塔科夫真实物品池</div>
          </div>

          <div className="machine">
            <div className={`machine-panel${spinning ? ' is-spinning' : ''}`}>
              <div className="machine-topline">
                <span>BUNKER 13 // ROULETTE</span>
                <span aria-live="polite">{spinning ? 'SPINNING…' : result ? 'LOCKED' : 'READY'}</span>
              </div>
              <div className="reels-main">
                {MAIN_SLOTS.map(({ key, label }) => (
                  <ItemTile
                    key={key}
                    item={slotItem(key)}
                    slotLabel={label}
                    placeholder={placeholderFor(key)}
                    variant="main"
                    spinning={spinning}
                    onClick={result && !spinning ? setDetailItem : undefined}
                  />
                ))}
              </div>
              <div className="reels-support">
                {SUPPORT_SLOTS.map(({ key, label }) => (
                  <ItemTile
                    key={key}
                    item={slotItem(key)}
                    slotLabel={label}
                    placeholder={placeholderFor(key)}
                    variant="support"
                    spinning={spinning}
                    onClick={result && !spinning ? setDetailItem : undefined}
                  />
                ))}
              </div>
              <div className="machine-note">
                <span className="dot" /> 普通胸挂可搭配防弹衣；插板胸挂会替代防弹衣位；耳机与头盔按游戏内兼容性自动匹配。
              </div>
            </div>
            <div className="lever-wrap">
              <button
                type="button"
                className={`lever${spinning ? ' is-pulling' : ''}`}
                onClick={spin}
                disabled={spinning}
                aria-busy={spinning}
                aria-label={spinning ? '抽取中' : '拉下摇杆，抽取配装'}
              >
                <span className="lever-rail">
                  <span className="lever-knob"><Dices size={20} /></span>
                </span>
                <span className="lever-label">{spinning ? '锁定中…' : result ? '再抽一次' : '拉下摇杆'}</span>
                <span className="lever-sub">PULL THE LEVER</span>
              </button>
              <div className="lever-hint">或按空格键</div>
            </div>
          </div>
        </section>

        {result && resultStyle && challenge && revealed ? (
          <section className="result-section">
            <div className="section-head">
              <div>
                <div className="eyebrow">03 / RESULT</div>
                <h2>本次行动</h2>
              </div>
              <div className="section-note">{routeLabel(result.route)}</div>
            </div>

            <div className="result-layout">
              <div className="result-left">
                <ChallengeCard challenge={challenge} visible={revealed} />
                {revealed ? (
                  <div className="settlement">
                    <div className="settlement-copy">
                      <div className="eyebrow">CHALLENGE RESOLUTION</div>
                      <strong>{settlement === 'idle' ? '战局结束后，由队友确认结果' : settlement === 'success' ? '挑战完成' : '挑战失败'}</strong>
                      <p>{challenge.hidden ? '隐藏挑战失败会抽 2 张罚单。' : '挑战失败会抽 1 张罚单。'} 程序不监听游戏，结算靠自觉。</p>
                    </div>
                    {settlement === 'idle' ? (
                      <div className="settlement-actions">
                        <button type="button" className="btn btn-success" onClick={handleSuccess}>挑战完成</button>
                        <button type="button" className="btn btn-danger" onClick={handleFailure}>挑战失败</button>
                      </div>
                    ) : null}
                    {penalties.length > 0 ? (
                      <div className="penalty-list" aria-label="失败罚单">
                        {penalties.map(p => (
                          <div className={`penalty-card${p.scope === 'current' ? ' penalty-current' : ''}`} key={p.id}>
                            <div className="penalty-top">
                              <span>{p.scope === 'current' ? '当局罚单' : '下一局罚单'}</span>
                              <b>STRIKE</b>
                            </div>
                            <h4>{p.title}</h4>
                            <p>{p.rule}</p>
                          </div>
                        ))}
                        <div className="penalty-footnote">罚单只影响自己；不涉及真钱。</div>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <aside className="result-side">
                <div className="result-style-box" style={{ '--accent': resultStyle.accent } as CSSProperties}>
                  <div className="eyebrow">DOSSIER</div>
                  <h3>{resultStyle.name}</h3>
                  <p>{resultStyle.brief}</p>
                  <span className="badge">{resultStyle.en}</span>
                </div>
                <div className="result-actions">
                  <button type="button" className="btn btn-primary" onClick={() => { click(); setPosterOpen(true); }} disabled={!revealed}>
                    生成海报
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={copyCode} disabled={!revealed}>
                    复制配装码
                  </button>
                  {shareUrl ? (
                    <button type="button" className="btn btn-ghost" onClick={copyLink} disabled={!revealed}>
                      复制分享链接
                    </button>
                  ) : null}
                </div>
                <div className="code-box">
                  <div className="eyebrow">LOADOUT CODE</div>
                  <code>{revealed ? code : '••••••••••'}</code>
                  <p>队友可在「导入配装码」里粘贴 {revealed ? '这串码' : '配装码'}，复现同一套配装和挑战。</p>
                </div>
              </aside>
            </div>
          </section>
        ) : null}
      </main>

      <footer className="footer">
        <span>BUNKER 13 / 非官方玩家自制工具</span>
        <span>物品与图标来自 Escape from Tarkov（经 tarkov.dev）· 与 Battlestate Games 无关</span>
      </footer>

      {detailItem ? <ItemDetailModal item={detailItem} onClose={() => setDetailItem(null)} /> : null}
      {importOpen ? <ImportModal onImport={handleImport} onClose={() => setImportOpen(false)} /> : null}
      {posterOpen && result ? <PosterModal result={result} onClose={() => setPosterOpen(false)} onToast={showToast} /> : null}
      {toast ? <div className="toast" role="status">{toast}</div> : null}
    </div>
  );
}
