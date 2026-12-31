import { Icon } from "./icon";

type Props = { value: number; onLess: () => void; onMore: () => void; full: boolean };

export function Quantity({ value, onLess, onMore, full }: Props) {
  return (
    <div className="inline-grid grid-cols-[48px_48px_48px] items-center border border-edge">
      <button type="button" className="tc-icon" aria-label="One fewer" onClick={onLess} disabled={value < 2}>
        <Icon name="minus" />
      </button>
      <span aria-live="polite" className="text-center">
        {value}
      </span>
      <button type="button" className="tc-icon" aria-label="One more" onClick={onMore} disabled={full}>
        <Icon name="plus" />
      </button>
    </div>
  );
}
