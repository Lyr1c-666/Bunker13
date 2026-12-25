import { ExternalLink } from 'lucide-react';
import type { Item } from '../lib/types';
import { POOL_LABELS } from '../lib/labels';
import { Modal } from './Modal';

interface Props {
  item: Item;
  onClose: () => void;
}

export function ItemDetailModal({ item, onClose }: Props) {
  const wikiUrl = `https://www.eftarkov.com/item/${item.id}`;
  return (
    <Modal eyebrow="ITEM FILE" title={item.name} onClose={onClose}>
      <div className="item-detail">
        <div className="item-detail-art">
          <img src={item.icon} alt={item.name} />
        </div>
        <div className="item-detail-side">
          <div className="item-detail-en">{item.nameEn}</div>
          <dl className="fact-grid">
            <div>
              <dt>类别</dt>
              <dd>{POOL_LABELS[item.pool]}</dd>
            </div>
            <div>
              <dt>细分</dt>
              <dd>{item.classLabel}</dd>
            </div>
            {item.armorClass != null ? (
              <div>
                <dt>护甲等级</dt>
                <dd>{item.armorClass} 级</dd>
              </div>
            ) : null}
            <div>
              <dt>重量</dt>
              <dd>{item.weight.toFixed(2)} kg</dd>
            </div>
          </dl>
          <a className="wiki-link" href={wikiUrl} target="_blank" rel="noreferrer">
            <ExternalLink size={15} />
            <span>在 eftarkov 查看中文资料</span>
          </a>
          <div className="item-detail-note">外部链接由用户指定；非官方站点，内容以游戏内为准。</div>
        </div>
      </div>
      <div className="item-detail-desc">
        <div className="eyebrow">DESCRIPTION / 物品简介</div>
        <p>{item.description || '暂无中文简介。'}</p>
      </div>
    </Modal>
  );
}
