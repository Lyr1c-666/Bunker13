import type { Item } from '../lib/types';

interface Props {
  item: Item | null | undefined;
  slotLabel: string;
  placeholder?: string;
  variant?: 'main' | 'support';
  spinning?: boolean;
  onClick?: (item: Item) => void;
}

function tagFor(item: Item): string {
  if (item.pool === 'helmet' || item.pool === 'armor' || item.pool === 'plate') {
    return item.armorClass != null ? `护甲 ${item.armorClass} 级` : item.classLabel;
  }
  if (item.pool === 'weapon' || item.pool === 'sidearm') return item.classLabel;
  return `${item.weight.toFixed(1)} kg`;
}

export function ItemTile({ item, slotLabel, placeholder, variant = 'main', spinning = false, onClick }: Props) {
  const empty = !item;
  const clickable = !!item && !!onClick;
  const handleClick = () => {
    if (item && onClick) onClick(item);
  };
  return (
    <button
      type="button"
      className={[
        'item-tile',
        `item-tile-${variant}`,
        empty ? 'is-empty' : '',
        spinning ? 'is-spinning' : '',
        clickable ? 'is-clickable' : '',
      ].filter(Boolean).join(' ')}
      onClick={handleClick}
      disabled={!item}
      title={item ? `${item.name} — 点击查看物品详情` : placeholder || '空'}
      aria-label={item ? `${slotLabel}：${item.name}，点击查看详情` : `${slotLabel}：${placeholder || '空'}`}
    >
      <span className="tile-kicker">
        <span>{slotLabel}</span>
        <span className="tile-led" aria-hidden="true" />
      </span>
      {item ? (
        <span className="tile-art">
          <img src={item.icon} alt={item.name} draggable={false} loading="lazy" />
        </span>
      ) : (
        <span className="tile-art tile-art-empty">
          <span>{placeholder || '—'}</span>
        </span>
      )}
      <span className="tile-info">
        <span className="tile-name">{item ? (item.shortName || item.name) : (placeholder || '—')}</span>
        {item ? <span className="tile-tags">{tagFor(item)}</span> : null}
      </span>
    </button>
  );
}
