import { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { Download } from 'lucide-react';
import { CHALLENGE_MAP } from '../data/challenges';
import { STYLE_MAP } from '../data/styles';
import { encodeResult } from '../lib/code';
import type { DrawResult, Item } from '../lib/types';
import { Modal } from './Modal';

interface Props {
  result: DrawResult;
  onClose: () => void;
  onToast?: (msg: string) => void;
}

function posterTag(item: Item): string {
  if (item.pool === 'helmet' || item.pool === 'armor' || item.pool === 'plate') {
    return item.armorClass != null ? `护甲 ${item.armorClass} 级` : item.classLabel;
  }
  if (item.pool === 'weapon' || item.pool === 'sidearm') return item.classLabel;
  return `${item.weight.toFixed(1)} kg`;
}

async function waitForImages(root: HTMLElement) {
  const imgs = Array.from(root.querySelectorAll('img'));
  await Promise.all(imgs.map(img => {
    if (img.complete) return Promise.resolve();
    return new Promise<void>(resolve => {
      img.addEventListener('load', () => resolve(), { once: true });
      img.addEventListener('error', () => resolve(), { once: true });
    });
  }));
}

export function PosterModal({ result, onClose, onToast }: Props) {
  const posterRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const style = STYLE_MAP.get(result.styleId)!;
  const challenge = CHALLENGE_MAP.get(result.challengeId)!;
  const code = encodeResult(result);
  const items: Array<{ label: string; item: Item | null; empty: string }> = [
    { label: '主武器', item: result.loadout.weapon, empty: '—' },
    { label: '副武器', item: result.loadout.sidearm, empty: '—' },
    { label: '头盔', item: result.loadout.helmet, empty: '未佩戴' },
    { label: '防弹衣', item: result.loadout.armor, empty: '插板胸挂替代' },
    { label: '胸挂', item: result.loadout.rig, empty: '—' },
    { label: '背包', item: result.loadout.backpack, empty: '—' },
    { label: '耳机', item: result.loadout.headset, empty: '无法佩戴' },
  ];

  const save = async () => {
    const node = posterRef.current;
    if (!node) return;
    setBusy(true);
    setError('');
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      await waitForImages(node);
      await new Promise(r => setTimeout(r, 80));
      const canvas = await html2canvas(node, { backgroundColor: '#0b0c0a', scale: 2, useCORS: false, logging: false });
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('生成图片失败');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bunker13-${result.styleId}-${code.replace(/[^A-Za-z0-9]+/g, '-')}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      onToast?.('海报已开始下载');
    } catch (e) {
      setError(e instanceof Error ? e.message : '海报生成失败');
    } finally {
      setBusy(false);
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      onToast?.('配装码已复制');
    } catch {
      onToast?.('复制失败，请手动选中配装码');
    }
  };

  return (
    <Modal eyebrow="SHARE CARD" title="生成分享海报" onClose={onClose} wide>
      <div className="poster-toolbar">
        <div className="poster-toolbar-note">海报包含当前配装、挑战和配装码；发给队友即可复现。</div>
        <div className="poster-toolbar-actions">
          <button type="button" className="btn btn-ghost" onClick={copyCode}>复制配装码</button>
          <button type="button" className="btn btn-primary" onClick={save} disabled={busy}>
            <Download size={16} /> {busy ? '生成中…' : '保存 PNG'}
          </button>
        </div>
      </div>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <div className="poster-scroll">
        <div className="poster" ref={posterRef}>
          <div className="poster-top">
            <div>
              <div className="poster-brand">BUNKER <span>13</span></div>
              <div className="poster-sub">TARKOV LOADOUT ROULETTE / 非官方玩家自制工具</div>
            </div>
            <div className="poster-tag">行动档案 · {style.en}</div>
          </div>
          <div className="poster-rule" />
          <div className="poster-dossier">
            <div>
              <div className="poster-kicker">OPERATION DOSSIER</div>
              <h2>{style.name}</h2>
              <p>{style.brief}</p>
            </div>
            <div className="poster-route">
              {result.route === 'plate' ? '插板胸挂路线' : '防弹衣 + 普通胸挂路线'}
            </div>
          </div>
          <div className="poster-items">
            {items.map(({ label, item, empty }) => (
              <div className="poster-item" key={label}>
                <div className="poster-item-art">
                  {item ? <img src={item.posterIcon || item.icon} alt={item.name} /> : <span>{empty}</span>}
                </div>
                <div className="poster-item-info">
                  <span>{label}</span>
                  <strong>{item ? (item.shortName || item.name) : empty}</strong>
                  {item ? <small>{posterTag(item)}</small> : null}
                </div>
              </div>
            ))}
          </div>
          <div className={`poster-challenge${challenge.hidden ? ' poster-challenge-hidden' : ''}`}>
            <div className="poster-challenge-kicker">
              CHALLENGE CARD · {challenge.category}
              {challenge.hidden ? ' · 隐藏挑战' : ''}
            </div>
            <h3>{challenge.title}</h3>
            <p>{challenge.rule}</p>
          </div>
          <div className="poster-code">
            <span>LOADOUT CODE</span>
            <code>{code}</code>
          </div>
          <div className="poster-foot">
            物品与图标来自 Escape from Tarkov（经 tarkov.dev）；非官方同人工具 · 与 Battlestate Games 无关。
          </div>
        </div>
      </div>
    </Modal>
  );
}
