import { useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Modal } from "./ui/overlays";
import { Rail } from "./ui/Rail";
import { salePrice } from "./pricing";
export type Product = {
  id: string;
  title: string;
  category: string;
  icon: LucideIcon;
  price: number;
  discount?: number;
};
const gradients = [
  "#7951dc,#412581",
  "#1ba795,#095a66",
  "#f78956,#ba3e61",
  "#608bee,#2245aa",
  "#dc689e,#892981",
  "#aa75da,#4e419f",
  "#1885bf,#274669",
  "#1a9c7d,#24523c",
];
function Price({ product: p }: { product: Product }) {
  return (
    <div className="rr-price">
      {!!p.discount && <del>{p.price.toLocaleString("fa")}</del>}
      <strong>
        {salePrice(p.price, p.discount).toLocaleString("fa")} تومان
      </strong>
    </div>
  );
}
function Visual({ product: p, index }: { product: Product; index: number }) {
  const Icon = p.icon;
  return (
    <div
      className="rr-visual"
      style={{
        background:
          "linear-gradient(130deg," +
          gradients[(index + (p.discount ? 0 : 3)) % gradients.length] +
          ")",
      }}
    >
      <span>
        {p.discount ? p.discount.toLocaleString("fa") + "٪ تخفیف" : "جدید"}
      </span>
      <Icon />
    </div>
  );
}
export function ProductRail({
  items,
  title,
  icon,
}: {
  items: readonly Product[];
  title: string;
  icon: ReactNode;
}) {
  const [selected, open] = useState<Product>();
  return (
    <>
      <Rail
        title={title}
        icon={icon}
        items={items}
        render={(p, i) => (
          <button type="button" onClick={() => open(p)}>
            <Visual product={p} index={i} />
            <small>{p.category}</small>
            <strong>{p.title}</strong>
            <Price product={p} />
          </button>
        )}
      />
      {selected && (
        <Modal title={selected.title} close={() => open(undefined)}>
          <Visual product={selected} index={items.indexOf(selected)} />
          <p className="py-4">
            {selected.category} · {title}
          </p>
          <Price product={selected} />
        </Modal>
      )}
    </>
  );
}
