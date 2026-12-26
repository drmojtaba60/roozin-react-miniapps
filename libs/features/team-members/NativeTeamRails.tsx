import { useRef, useState } from "react";
import { members, type Member } from "./members";
import { Portrait } from "./Portrait";
import { discountedProducts } from "../discounted-products/products";
import { newProducts } from "../new-products/products";
import { salePrice } from "../../shared/pricing";
import { NativeRail } from "../../shared/ui/NativeRail";

const symbols = {
  Layers: "M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5",
  Palette:
    "M12 3a9 9 0 1 0 0 18c4 0-2-6 3-6h3c6 0 3-12-6-12ZM7 11h.5M10 7h.5M15 8h.5M7 15h.5",
  Notebook: "M5 3h15v18H5zM9 3v18M3 8h4M3 15h4M12 8h5",
  PanelsTopLeft: "M3 4h18v16H3zM3 9h18M10 9v11M6 6.5h.2",
  ChartPie: "M10 3a9 9 0 1 0 11 11H10ZM14 2v8h8a9 9 0 0 0-8-8Z",
  CalendarDays: "M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M8 14h1M14 14h1M8 17h1",
  Shapes: "M7 3l5 8H2ZM14 13h7v7h-7ZM10 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  LayoutGrid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  PenTool:
    "M3 3l13 3 4 8-6 6-8-4ZM3 3l8 8M14 13a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM13 21l8-8",
  Timer: "M20 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM10 2h4M12 10v4l3 2M18 7l2-2",
  BookOpen: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
  Wallet: "M20 7H5a2 2 0 0 1 0-4h13v4M3 5v15h17V7M21 11h-6v5h6ZM17 13.5h.2",
  CloudSun:
    "M5 10a5 5 0 1 1 9 2M9 1v2M2 4l2 2M16 4l2-2M6 20a4 4 0 1 1 1-8 6 6 0 0 1 11 2 3 3 0 1 1 0 6Z",
  Activity: "M2 12h5l3-9 4 18 3-9h5",
  Map: "M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17",
  Lightbulb: "M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4",
};
export type NativeProduct = {
  id: string;
  title: string;
  category: string;
  price: number;
  discount?: number;
  symbol: keyof typeof symbols;
};
type Details =
  { person: Member } | { product: NativeProduct; index: number; title: string };
const gradients = [
  "from-violet-500 to-indigo-900",
  "from-teal-400 to-cyan-900",
  "from-orange-400 to-rose-700",
  "from-blue-400 to-blue-900",
  "from-pink-400 to-fuchsia-900",
  "from-purple-400 to-violet-900",
  "from-cyan-500 to-indigo-900",
  "from-emerald-500 to-teal-900",
];
const card =
  "group !flex !flex-col !items-stretch !justify-start !gap-0 !p-0 w-full h-full !rounded-3xl overflow-hidden border border-(--line) !bg-(--surface) !text-(--ink) shadow-sm motion-safe:transition hover:shadow-md hover:border-(--accent) focus-visible:outline-offset-[-3px]";

function ProductContent({
  product: p,
  index,
}: {
  product: NativeProduct;
  index: number;
}) {
  return (
    <>
      <div
        className={`relative overflow-hidden grid place-items-center h-36 bg-linear-to-br ${gradients[(index + (p.discount ? 0 : 3)) % 8]}`}
      >
        <span className="absolute -bottom-16 -end-10 size-44 rounded-full border-[24px] border-white/10 ring-[20px] ring-white/5" />
        <span className="absolute top-3 start-3 bg-white/95 text-slate-900 rounded-full text-xs font-bold px-3 py-1">
          {p.discount ? p.discount.toLocaleString("fa") + "٪ تخفیف" : "جدید"}
        </span>
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="!size-14 text-white drop-shadow-lg mt-4 motion-safe:transition-transform group-hover:scale-110"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={symbols[p.symbol]} />
        </svg>
      </div>
      <div className="text-start p-4 flex flex-col grow gap-1">
        <span className="text-xs text-(--muted)">{p.category}</span>
        <strong className="text-base mb-2">{p.title}</strong>
        <div className="border-t border-(--line) mt-auto pt-3 flex flex-wrap items-center justify-between gap-2">
          {!!p.discount && (
            <del className="text-xs text-(--muted)">
              {p.price.toLocaleString("fa")}
            </del>
          )}
          <strong className="text-(--accent) ms-auto">
            {salePrice(p.price, p.discount).toLocaleString("fa")} تومان
          </strong>
        </div>
      </div>
    </>
  );
}

export function NativeProductRail({
  items,
  title,
  onOpen,
}: {
  items: readonly NativeProduct[];
  title: string;
  onOpen: (item: NativeProduct, index: number) => void;
}) {
  return (
    <NativeRail
      title={title}
      items={items}
      render={(item, index) => (
        <button
          className={card}
          type="button"
          aria-haspopup="dialog"
          onClick={() => onOpen(item, index)}
        >
          <ProductContent product={item} index={index} />
        </button>
      )}
    />
  );
}

export function NativeTeamMembers({
  items = members,
  onOpen,
}: {
  items?: readonly Member[];
  onOpen: (person: Member) => void;
}) {
  return (
    <NativeRail
      compact
      title="اعضای تیم"
      items={items}
      render={(person) => (
        <button
          type="button"
          className={card}
          onClick={() => onOpen(person)}
          aria-haspopup="dialog"
        >
          <span
            className="block h-16 w-full"
            style={{
              background: `linear-gradient(125deg,${person.bg},${person.shirt}55)`,
            }}
          />
          <Portrait
            person={person}
            className="!size-20 rounded-full mx-auto -mt-11 ring-4 ring-(--surface) shadow-md motion-safe:transition-transform group-hover:scale-105"
          />
          <strong className="mt-4 px-2">{person.name}</strong>
          <span className="text-xs text-(--muted) mt-1 px-2 mb-5">
            {person.role}
          </span>
        </button>
      )}
    />
  );
}

export function NativeTeamRails() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [detail, setDetail] = useState<Details>();
  function open(value: Details) {
    setDetail(value);
    dialog.current?.showModal();
  }
  return (
    <div className="grid gap-7 my-7">
      <NativeTeamMembers onOpen={(person) => open({ person })} />
      <NativeProductRail
        title="محصولات تخفیف‌خورده"
        items={discountedProducts}
        onOpen={(product, index) =>
          open({ product, index, title: "محصولات تخفیف‌خورده" })
        }
      />
      <NativeProductRail
        title="محصولات جدید"
        items={newProducts}
        onOpen={(product, index) =>
          open({ product, index, title: "محصولات جدید" })
        }
      />
      <dialog
        ref={dialog}
        aria-labelledby="team-details"
        className="!m-auto !w-[min(92vw,420px)] !p-5 !bg-(--surface) !text-(--ink) backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm"
        onClose={() => setDetail(undefined)}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 id="team-details">
            {detail &&
              ("person" in detail ? detail.person.name : detail.product.title)}
          </h2>
          <button
            type="button"
            aria-label="بستن"
            onClick={() => dialog.current?.close()}
          >
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M5 5l14 14M5 19 19 5" />
            </svg>
          </button>
        </div>
        {detail &&
          ("person" in detail ? (
            <div className="grid justify-items-center text-center gap-3 pb-3">
              <Portrait
                person={detail.person}
                className="!size-28 rounded-full"
              />
              <strong>{detail.person.role}</strong>
              <p>{detail.person.bio}</p>
            </div>
          ) : (
            <>
              <div className="rounded-2xl overflow-hidden border border-(--line)">
                <ProductContent product={detail.product} index={detail.index} />
              </div>
              <p className="mt-3">{detail.title}</p>
            </>
          ))}
      </dialog>
    </div>
  );
}
